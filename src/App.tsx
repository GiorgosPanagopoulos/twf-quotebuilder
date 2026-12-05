import { useState, useRef, useMemo, useEffect } from 'react';
import twfLogo from './assets/twf-logo.png';
import flexbookLogo from './assets/flexbook-logo.png';
import { FileUpload } from './components/FileUpload';
import { RecipientForm } from './components/RecipientForm';
import { ExtraChargesForm } from './components/ExtraChargesForm';
import { MatchSummary } from './components/MatchSummary';
import { PreviewPanel } from './components/PreviewPanel';
import { Butterfly } from './components/Butterfly';
import { parseExcel } from './utils/excelParser';
import { matchProductsWithImages } from './utils/imageMatcher';
import { generatePDF } from './utils/pdfGenerator';
import { cleanValue, hasValue } from './utils/validation';
import type { ExtraCharge, MatchedProduct, ProductRow, ProductSelection, RecipientInfo } from './types';
import './index.css';

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function nextQuoteNumber() {
  const n = parseInt(localStorage.getItem('twf_quote_counter') || '0', 10) + 1;
  localStorage.setItem('twf_quote_counter', String(n));
  return String(n).padStart(4, '0');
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

  useEffect(() => {
    if (extraCharges.length === 0) localStorage.removeItem(EXTRA_CHARGES_KEY);
    else localStorage.setItem(EXTRA_CHARGES_KEY, JSON.stringify(extraCharges));
  }, [extraCharges]);

  const excelRowsRef = useRef<ProductRow[]>([]);

  const [recipient, setRecipient] = useState<RecipientInfo>({
    company: '',
    contact: '',
    quoteNumber: nextQuoteNumber(),
    date: todayISO(),
    deliveryDeadline: '',
    assignmentDeadline: '',
  });

  async function processFiles(images: File[], excelRows: ProductRow[]) {
    setLoading(true);
    setError(null);
    try {
      const matched = await matchProductsWithImages(excelRows, images);
      setProducts(matched);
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
              quantity: sel.quantity ?? cleanValue(p.row.quantity),
              price: sel.price ?? cleanValue(p.row.price),
            },
          };
        }),
    [products, selections]
  );

  async function handleExport() {
    if (!canExport) return;
    setExporting(true);
    try {
      await generatePDF(selectedProducts, recipient, extraCharges);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const hasSelection = selectedProducts.length > 0;
  const incompleteCount = selectedProducts.filter(
    (p) => !hasValue(p.row.quantity) || !hasValue(p.row.price)
  ).length;
  const canExport = hasSelection && incompleteCount === 0;

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      <header className="bg-white border-b border-[#1a2744] px-6 py-3 shadow-sm">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img src={twfLogo} alt="The Writing Fields" className="h-10 w-auto" />
            <div className="flex items-center gap-2 border-l border-[#1a2744]/20 pl-4">
              <Butterfly size={30} />
              <p className="text-[#1a2744] text-xs font-medium tracking-wide m-0">
                QuoteBuilder - Πρόταση Συνεργασίας
              </p>
            </div>
          </div>
          <img src={flexbookLogo} alt="Flexbook" className="h-10 w-auto" />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Step 1: Files */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">1</span>
            <h2 className="text-[#1a2744] font-bold text-lg m-0">Φόρτωση Αρχείων</h2>
          </div>
          <p className="text-gray-400 text-xs mb-4 ml-8">
            Επιλέξτε εικόνες προϊόντων και το αρχείο Excel τιμοκαταλόγου.
          </p>
          <FileUpload
            onImagesChange={handleImagesChange}
            onExcelChange={handleExcelChange}
            imageFiles={imageFiles}
            excelFile={excelFile}
          />
        </section>

        {loading && (
          <div className="text-center text-[#1a2744] font-medium py-4">
            Επεξεργασία αρχείων...
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            <strong>Σφάλμα:</strong> {error}
          </div>
        )}

        {/* Step 2: Match Summary */}
        {products.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">2</span>
              <h2 className="text-[#1a2744] font-bold text-lg m-0">Αντιστοίχιση</h2>
            </div>
            <MatchSummary
              products={products}
              selections={selections}
              onSelectionChange={updateSelection}
              onSelectMany={selectMany}
            />
          </section>
        )}

        {/* Step 3: Recipient Form */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">3</span>
            <h2 className="text-[#1a2744] font-bold text-lg m-0">Στοιχεία Πρότασης</h2>
          </div>
          <RecipientForm info={recipient} onChange={setRecipient} />
          <div className="mt-4">
            <ExtraChargesForm charges={extraCharges} onChange={setExtraCharges} />
          </div>
        </section>

        {/* Step 4: Preview */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">4</span>
            <h2 className="text-[#1a2744] font-bold text-lg m-0">Προεπισκόπηση</h2>
          </div>
          {hasSelection ? (
            <PreviewPanel products={selectedProducts} recipient={recipient} />
          ) : (
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-10 flex flex-col items-center gap-4 text-center">
              <Butterfly size={110} />
              <p className="text-[#1a2744] font-semibold m-0">Δεν έχουν επιλεγεί προϊόντα</p>
              <p className="text-gray-400 text-sm m-0">
                {products.length > 0
                  ? 'Τσεκάρετε προϊόντα στον πίνακα αντιστοίχισης για να εμφανιστεί η προεπισκόπηση.'
                  : 'Φορτώστε εικόνες και Excel για να ξεκινήσετε.'}
              </p>
            </div>
          )}
        </section>

        {/* Export */}
        <div className="flex items-center justify-end gap-4 pb-8">
          <div className="text-right text-sm font-medium">
            <div className={hasSelection ? 'text-[#1a2744]' : 'text-gray-400'}>
              {hasSelection
                ? `${selectedProducts.length} ${selectedProducts.length === 1 ? 'επιλεγμένο προϊόν' : 'επιλεγμένα προϊόντα'}`
                : 'Δεν έχουν επιλεγεί προϊόντα'}
            </div>
            {incompleteCount > 0 && (
              <div className="text-red-600 text-xs">
                {incompleteCount === 1
                  ? '1 προϊόν χωρίς ποσότητα ή τιμή'
                  : `${incompleteCount} προϊόντα χωρίς ποσότητα ή τιμή`}
              </div>
            )}
          </div>
          <button
            onClick={handleExport}
            disabled={!canExport || exporting}
            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-sm transition-all shadow-md ${
              canExport && !exporting
                ? 'bg-[#1a2744] hover:bg-[#253563] text-white cursor-pointer hover:shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {exporting ? 'Εξαγωγή...' : 'Εξαγωγή Πρότασης (PDF)'}
          </button>
        </div>
      </main>
    </div>
  );
}
