import { useState, useRef, useMemo, useEffect } from 'react';
import { AppHeader } from './components/AppHeader';
import { Section } from './components/Section';
import { FileUpload } from './components/FileUpload';
import { RecipientForm } from './components/RecipientForm';
import { TermsForm } from './components/TermsForm';
import { ExtraChargesForm } from './components/ExtraChargesForm';
import { ProductCards, type ProductCardsHandle } from './components/ProductCards';
import { PreviewPanel, type PreviewData } from './components/PreviewPanel';
import { Toast, type ToastHandle } from './components/Toast';
import { FlightLayer, type FlightHandle } from './components/FlightLayer';
import { prefersReducedMotion, useDebouncedValue } from './components/hooks';
import { formatEUR, lineTotal, rawNumber } from './components/numberFormat';
import { parseExcel } from './utils/excelParser';
import { matchProductsWithImages } from './utils/imageMatcher';
import { generatePDF } from './utils/pdfGenerator';
import { formatDate } from './utils/formatDate';
import { DEFAULT_SIGNER } from './utils/twfStaticText';
import { cleanValue, hasValue } from './utils/validation';
import type { ExtraCharge, MatchedProduct, ProductRow, ProductSelection, RecipientInfo } from './types';
import './index.css';

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

const QUOTE_COUNTER_KEY = 'twf_quote_counter';
const SIGNER_KEY = 'twf_signer';

function loadSigner() {
  try {
    return localStorage.getItem(SIGNER_KEY) ?? DEFAULT_SIGNER;
  } catch {
    return DEFAULT_SIGNER;
  }
}

function lastQuoteNumber() {
  const n = parseInt(localStorage.getItem(QUOTE_COUNTER_KEY) || '0', 10);
  return Number.isFinite(n) ? n : 0;
}

/** Next free number, without reserving it (page loads no longer burn numbers). */
function peekQuoteNumber() {
  return String(lastQuoteNumber() + 1).padStart(4, '0');
}

/** Called after a successful export: records the used number for the next session. */
function commitQuoteNumber(used: string) {
  const n = parseInt(used, 10);
  if (/^\d+$/.test(used.trim()) && n > lastQuoteNumber()) {
    localStorage.setItem(QUOTE_COUNTER_KEY, String(n));
  }
}

const EXTRA_CHARGES_KEY = 'twf_extra_charges';

function loadExtraCharges(): ExtraCharge[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(EXTRA_CHARGES_KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object')
      .map((c) => ({
        id: typeof c.id === 'string' ? c.id : crypto.randomUUID(),
        description: String(c.description ?? ''),
        amount: String(c.amount ?? ''),
        quantity: String(c.quantity ?? ''),
        unit: String(c.unit ?? ''),
      }));
  } catch {
    return [];
  }
}

type SectionId = 'files' | 'recipient' | 'products' | 'terms' | 'charges';

const PREVIEW_DEBOUNCE_MS = 300;

export default function App() {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [products, setProducts] = useState<MatchedProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  // Keyed by MatchedProduct.key, so choices survive re-uploading files.
  const [selections, setSelections] = useState<Record<string, ProductSelection>>({});
  const [extraCharges, setExtraCharges] = useState<ExtraCharge[]>(loadExtraCharges);
  const [open, setOpen] = useState<Record<SectionId, boolean>>({
    files: true,
    recipient: true,
    products: true,
    terms: false,
    charges: false,
  });

  const cardsRef = useRef<ProductCardsHandle>(null);
  const toastRef = useRef<ToastHandle>(null);
  const flightRef = useRef<FlightHandle>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const headerButterflyRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (extraCharges.length === 0) localStorage.removeItem(EXTRA_CHARGES_KEY);
    else localStorage.setItem(EXTRA_CHARGES_KEY, JSON.stringify(extraCharges));
  }, [extraCharges]);

  const excelRowsRef = useRef<ProductRow[]>([]);

  const [recipient, setRecipient] = useState<RecipientInfo>(() => ({
    company: '',
    contact: '',
    quoteNumber: peekQuoteNumber(),
    date: todayISO(),
    deliveryDeadline: '',
    assignmentDeadline: '',
    signer: loadSigner(),
  }));

  // Remember the signer per browser, so each employee sets their name once.
  useEffect(() => {
    try {
      localStorage.setItem(SIGNER_KEY, recipient.signer);
    } catch {
      // storage blocked: keep it for this session only
    }
  }, [recipient.signer]);

  const toggle = (id: SectionId) => setOpen((o) => ({ ...o, [id]: !o[id] }));

  async function processFiles(images: File[], excelRows: ProductRow[]) {
    setLoading(true);
    setError(null);
    try {
      const matched = await matchProductsWithImages(excelRows, images);
      setProducts(matched);
      // Collapse «Αρχεία» once both files are in, and move on to the products.
      if (excelRows.length > 0 && images.length > 0) {
        setOpen((o) => ({ ...o, files: false, products: true }));
      }
    } catch (e) {
      setError((e as Error).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleImagesChange(files: File[]) {
    setImageFiles(files);
    await processFiles(files, excelRowsRef.current);
  }

  async function handleExcelChange(file: File | null) {
    setExcelFile(file);
    if (!file) {
      excelRowsRef.current = [];
      await processFiles(imageFiles, []);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await parseExcel(file);
      excelRowsRef.current = rows;
      await processFiles(imageFiles, rows);
    } catch (e) {
      setError((e as Error).message);
      excelRowsRef.current = [];
      setProducts([]);
      setLoading(false);
    }
  }

  function updateSelection(key: string, patch: Partial<ProductSelection>) {
    setSelections((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? { selected: false }), ...patch },
    }));
  }

  function selectMany(keys: string[], selected: boolean) {
    setSelections((prev) => {
      const next = { ...prev };
      for (const k of keys) next[k] = { ...(next[k] ?? { selected: false }), selected };
      return next;
    });
  }

  // Checked products in table order, with quantity/price overrides applied.
  // This is exactly what the PDF generator receives: numbers are passed raw
  // ("1500", "5.3"), independent of the el-GR display format of the inputs.
  const selectedProducts = useMemo<MatchedProduct[]>(
    () =>
      products
        .filter((p) => p.excelMatched && selections[p.key]?.selected)
        .map((p) => {
          const sel = selections[p.key];
          return {
            ...p,
            row: {
              ...p.row,
              quantity: rawNumber(sel.quantity, cleanValue(p.row.quantity)),
              price: rawNumber(sel.price, cleanValue(p.row.price)),
            },
          };
        }),
    [products, selections]
  );

  const grandTotal = useMemo(() => {
    let sum = 0;
    for (const p of products) {
      const sel = selections[p.key];
      if (!p.excelMatched || !sel?.selected) continue;
      const t = lineTotal(
        { override: sel.quantity, excel: cleanValue(p.row.quantity) },
        { override: sel.price, excel: cleanValue(p.row.price) }
      );
      if (t !== null) sum += t;
    }
    return sum;
  }, [products, selections]);

  const hasSelection = selectedProducts.length > 0;
  const invalidProducts = selectedProducts.filter((p) => !hasValue(p.row.quantity) || !hasValue(p.row.price));

  // Live preview input, debounced. The memoised preview only re-renders when this changes.
  const previewInput = useMemo<PreviewData>(
    () => ({ products: selectedProducts, recipient, extraCharges }),
    [selectedProducts, recipient, extraCharges]
  );
  const previewData = useDebouncedValue(previewInput, PREVIEW_DEBOUNCE_MS);

  async function celebrate() {
    const btn = exportBtnRef.current;
    const target = headerButterflyRef.current;
    if (!prefersReducedMotion() && btn && target && flightRef.current) {
      await flightRef.current.fly(btn.getBoundingClientRect(), target.getBoundingClientRect());
      target.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }],
        { duration: 450, easing: 'ease-out' }
      );
    }
    toastRef.current?.show('Η προσφορά εξήχθη', 'success');
  }

  async function handleExport() {
    if (exporting) return;

    if (!hasSelection) {
      const loaded = products.some((p) => p.excelMatched);
      setOpen((o) => (loaded ? { ...o, products: true } : { ...o, files: true }));
      toastRef.current?.show(
        loaded ? 'Επιλέξτε τουλάχιστον ένα προϊόν.' : 'Φορτώστε πρώτα το Excel και τις εικόνες.',
        'error'
      );
      return;
    }

    const firstInvalid = invalidProducts[0];
    if (firstInvalid) {
      setOpen((o) => ({ ...o, products: true }));
      cardsRef.current?.reveal(firstInvalid.key);
      toastRef.current?.show('Συμπληρώστε ποσότητα και τιμή στα επιλεγμένα προϊόντα.', 'error');
      return;
    }

    setExporting(true);
    let ok = false;
    try {
      await generatePDF(selectedProducts, recipient, extraCharges);
      ok = true;
      // Keep the number on screen so a corrected re-export reuses it.
      commitQuoteNumber(recipient.quoteNumber);
    } catch (e) {
      setError((e as Error).message);
      toastRef.current?.show('Η εξαγωγή απέτυχε.', 'error');
    } finally {
      setExporting(false);
    }
    if (ok) await celebrate();
  }

  const excelRowCount = products.filter((p) => p.excelMatched).length;
  const cardCount = products.filter((p) => p.excelMatched && p.imageMatched).length;
  const orphanImages = products.filter((p) => !p.excelMatched).length;
  const filledCharges = extraCharges.filter((c) => c.description.trim() || c.amount.trim()).length;

  const filesSummary = loading
    ? 'Επεξεργασία…'
    : excelFile || imageFiles.length > 0
      ? `${excelRowCount} σειρές, ${imageFiles.length} εικόνες`
      : 'Δεν έχουν φορτωθεί αρχεία';

  return (
    <div className="gate-bg flex min-h-screen min-w-0 flex-col min-[1100px]:h-screen">
      <AppHeader
        quoteNumber={recipient.quoteNumber}
        onQuoteNumberChange={(v) => setRecipient((r) => ({ ...r, quoteNumber: v }))}
        butterflyRef={headerButterflyRef}
      />

      <main className="flex-1 min-[1100px]:grid min-[1100px]:min-h-0 min-[1100px]:grid-cols-[55fr_45fr]">
        {/* Left: form */}
        <div className="space-y-4 p-6 min-[1100px]:overflow-y-auto">
          {error && (
            <div role="alert" className="rounded-card border border-danger/60 bg-danger/10 px-4 py-3 text-sm text-text">
              <strong className="text-danger">Σφάλμα:</strong> {error}
            </div>
          )}

          <Section id="files" index={1} title="Αρχεία" open={open.files} onToggle={() => toggle('files')} summary={filesSummary}>
            <FileUpload
              onImagesChange={handleImagesChange}
              onExcelChange={handleExcelChange}
              imageFiles={imageFiles}
              excelFile={excelFile}
            />
            {orphanImages > 0 && (
              <p className="mt-3 mb-0 text-xs text-text-muted">
                {orphanImages} {orphanImages === 1 ? 'εικόνα δεν αντιστοιχεί' : 'εικόνες δεν αντιστοιχούν'} σε σειρά του Excel.
              </p>
            )}
          </Section>

          <Section
            id="recipient"
            index={2}
            title="Παραλήπτης"
            open={open.recipient}
            onToggle={() => toggle('recipient')}
            summary={recipient.company || undefined}
          >
            <RecipientForm info={recipient} onChange={setRecipient} />
          </Section>

          <Section
            id="products"
            index={3}
            title="Προϊόντα"
            open={open.products}
            onToggle={() => toggle('products')}
            badge={selectedProducts.length}
            summary={excelRowCount > 0 ? `${cardCount} με εικόνα` : undefined}
          >
            <ProductCards
              ref={cardsRef}
              products={products}
              selections={selections}
              onSelectionChange={updateSelection}
              onSelectMany={selectMany}
            />
          </Section>

          <Section
            id="terms"
            index={4}
            title="Όροι"
            open={open.terms}
            onToggle={() => toggle('terms')}
            summary={recipient.deliveryDeadline ? `Παράδοση ${formatDate(recipient.deliveryDeadline)}` : undefined}
          >
            <TermsForm info={recipient} onChange={setRecipient} />
          </Section>

          <Section
            id="charges"
            index={5}
            title="Extra χρεώσεις"
            open={open.charges}
            onToggle={() => toggle('charges')}
            badge={filledCharges}
          >
            <ExtraChargesForm charges={extraCharges} onChange={setExtraCharges} />
          </Section>
        </div>

        {/* Right: live A4 preview */}
        <aside
          aria-label="Προεπισκόπηση"
          className="border-t border-border p-6 min-[1100px]:overflow-y-auto min-[1100px]:border-t-0 min-[1100px]:border-l"
        >
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="m-0 text-sm font-semibold text-text">Προεπισκόπηση A4</h2>
            <span className="text-xs text-text-muted">Ενημερώνεται αυτόματα</span>
          </div>
          <PreviewPanel data={previewData} loaded={excelRowCount > 0} />
        </aside>
      </main>

      <footer className="sticky bottom-0 z-40 shrink-0 border-t border-border bg-surface">
        <div className="flex h-16 items-center gap-6 px-6">
          <div className="flex flex-col">
            <span className="text-xs text-text-muted">Σύνολο προ ΦΠΑ</span>
            <span data-testid="grand-total" className="tabular text-xl font-semibold text-accent-2">
              {formatEUR(grandTotal)}
            </span>
          </div>
          <span className="tabular text-sm text-text-muted">
            {selectedProducts.length} {selectedProducts.length === 1 ? 'επιλεγμένο' : 'επιλεγμένα'}
          </span>
          {invalidProducts.length > 0 && (
            <span className="text-sm text-danger">
              {invalidProducts.length} χωρίς ποσότητα ή τιμή
            </span>
          )}
          <button
            ref={exportBtnRef}
            type="button"
            onClick={handleExport}
            aria-busy={exporting}
            className="btn-primary ml-auto cursor-pointer rounded-control px-6 py-2.5 text-sm font-semibold text-bg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            {exporting ? 'Εξαγωγή…' : 'Εξαγωγή PDF'}
          </button>
        </div>
      </footer>

      <Toast ref={toastRef} />
      <FlightLayer ref={flightRef} />
    </div>
  );
}
