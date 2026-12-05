import { memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { ExtraCharge, MatchedProduct, RecipientInfo } from '../types';
import twfLogo from '../assets/twf-logo.png';
import flexbookLogo from '../assets/flexbook-logo.png';
import { CLOSING, INTRO, PAYMENT, TERMS, deliverySection, signatureLines } from '../utils/twfStaticText';
import { formatDate } from '../utils/formatDate';
import { pdfPrice, pdfQuantity } from '../utils/pdfGenerator';
import { Butterfly } from './Butterfly';

export interface PreviewData {
  products: MatchedProduct[];
  recipient: RecipientInfo;
  extraCharges: ExtraCharge[];
}

/** A4 at 96 dpi. The page is laid out at this size and scaled to the column. */
const PAGE_W = 794;
const MM = PAGE_W / 210;

// Same wording/order as pdfGenerator.ts (the PDF stays the source of truth).
function productBlocks(p: MatchedProduct) {
  const r = p.row;
  const interior = r.interiorType.trim();
  const tech = r.technicalSpecs.trim();
  const v = (s: string | undefined) => (s ?? '').trim() || '—';
  const opt = (label: string, s: string | undefined) => ((s ?? '').trim() ? [`${label}: ${s!.trim()}`] : []);
  return {
    descRest: `${interior ? ' ' + interior : ''}, FSC Mix Credit TUEV-COC-001920${tech ? ' ' + tech : ''}`,
    descBullets: [
      `Βιβλιοδεσία: ${v(r.binding)}`,
      `Σειρά: ${v(`${r.series} ${r.description}`)}`,
      ...opt('Λάστιχο', r.elastic),
      ...opt('Σελιδοδείκτης', r.bookmark),
    ],
    coverBullets: [
      ...opt('Είδος εκτύπωσης εξωφύλλου', r.coverPrintType),
      'Δημιουργικό εξωφύλλου από: Πελάτη',
      'Εκτύπωση εξωφύλλου από: TWF',
      'Παράδοση εικαστικού εξωφύλλου από: Ηλεκτρον. Αρχείο (PDF,ADOBE ILLUST. ή INDESIGN CS2)',
      'Κλισέ πελάτη: Με εταιρικό λογότυπο',
    ],
    coverBold: `Δυνατότητα εκτύπωσης εξωφύλλου: ${v(r.coverPrintCapability)}`,
    qty: `${pdfQuantity(r.quantity) || '—'} τεμ.`,
    price: r.price ? `${pdfPrice(r.price)} €/τεμ` : '—',
    images: [p.imageDataUrl, p.insideImageDataUrl].filter((u): u is string => !!u),
  };
}

function chargeAmount(c: ExtraCharge): string {
  const amount = c.amount.trim().replace(/\s*€$/, '');
  const unit = c.unit.trim();
  if (!amount) return unit || '—';
  return unit ? `${amount} € ${unit}` : `${amount} €`;
}

/** Splits a leading "Label:" so it can be bolded, like the PDF does. */
function Labelled({ text }: { text: string }) {
  const m = /^([^:]{1,40}:)(\s[\s\S]*)$/.exec(text);
  return m ? (
    <>
      <strong>{m[1]}</strong>
      {m[2]}
    </>
  ) : (
    <>{text}</>
  );
}

function Bullets({ items, numbered = false }: { items: ReactNode[]; numbered?: boolean }) {
  const Tag = numbered ? 'ol' : 'ul';
  return (
    <Tag className={`m-0 pl-5 ${numbered ? 'list-decimal' : 'list-disc'}`}>
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </Tag>
  );
}

function A4Page({ products, recipient, extraCharges }: PreviewData) {
  const delivery = deliverySection(
    formatDate(recipient.deliveryDeadline) || '—',
    formatDate(recipient.assignmentDeadline) || '—'
  );
  const charges = extraCharges.filter((c) => c.description.trim() || c.amount.trim());
  const sectionTitle = 'mt-5 mb-1.5 text-[13.3px] font-bold';

  return (
    <div
      className="bg-white text-navy"
      style={{ width: PAGE_W, padding: `${15 * MM}px ${15 * MM}px ${20 * MM}px`, fontSize: 12.6, lineHeight: 1.45 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <img src={twfLogo} alt="" style={{ height: 17 * MM }} />
        <img src={flexbookLogo} alt="" style={{ height: 17 * MM }} />
      </div>
      <div className="mt-2.5 border-b-2 border-navy" />
      <div className="mt-4 flex justify-between text-[13.3px]">
        <div>
          <div>
            <strong>Προς:</strong> {recipient.company}
          </div>
          <div>
            <strong>Υπ' όψη:</strong> {recipient.contact}
          </div>
        </div>
        <div className="text-right">
          <div>Αθήνα, {formatDate(recipient.date)}</div>
          <div>Αριθ. Προσφ.: {recipient.quoteNumber}</div>
        </div>
      </div>
      <h1 className="mt-6 mb-4 text-center text-[17.3px] font-bold">ΠΡΟΤΑΣΗ ΣΥΝΕΡΓΑΣΙΑΣ</h1>
      <p className="m-0">{INTRO[0]}</p>
      <p className="mt-3 mb-3">{INTRO[1]}</p>

      {/* Products */}
      <table className="w-full border-collapse text-[11.3px]" style={{ lineHeight: 1.35 }}>
        <thead>
          <tr className="bg-navy text-left text-[12.6px] text-white">
            <th className="w-[45px] px-2 py-1.5">ΑΑ</th>
            <th className="px-2 py-1.5">Περιγραφή Είδους</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p, i) => {
            const b = productBlocks(p);
            return (
              <tr key={p.key} className="align-top">
                <td className="border border-[#a0a0a0] px-2 py-2.5 text-center font-bold">{i + 1}</td>
                <td className="border border-[#a0a0a0] px-3 py-2.5">
                  <div>
                    <strong>Περιγραφή Είδους: Σημειωματάριο</strong>
                    {b.descRest}
                  </div>
                  <Bullets items={b.descBullets} />
                  {b.images.length > 0 && (
                    <div className="my-3 flex justify-center gap-[23px]">
                      {b.images.map((src, k) => (
                        <img key={k} src={src} alt="" style={{ height: 45 * MM, maxWidth: '48%', objectFit: 'contain' }} />
                      ))}
                    </div>
                  )}
                  <div className="mt-3 font-bold">Τεχνικά χαρακτηριστικά εξωφύλλου:</div>
                  <Bullets items={[...b.coverBullets, <strong key="b">{b.coverBold}</strong>]} />
                  <div className="mt-3 grid grid-cols-2">
                    <div>
                      <div className="font-bold">Επιθυμητή ποσότητα</div>
                      <div>{b.qty}</div>
                    </div>
                    <div>
                      <div className="font-bold">Τιμή/τεμ. (Ο ΦΠΑ δεν περιλαμβάνεται)</div>
                      <div>{b.price}</div>
                    </div>
                  </div>
                  <div className="mt-3 font-bold">Στοιχεία συσκευασίας:</div>
                  <Bullets
                    items={[
                      'Κούτα Συσκευασίας: Χωρίς στοιχεία',
                      'Μεταφορά προϊόντων: Παραλαβή του πελάτη από την έδρα μας',
                    ]}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* Extra charges */}
      {charges.length > 0 && (
        <>
          <div className={sectionTitle}>Επιπλέον χρεώσεις:</div>
          <table className="w-full border-collapse text-[11.3px]">
            <thead>
              <tr className="bg-navy text-left text-[12.6px] text-white">
                <th className="w-[62%] px-2 py-1.5">Περιγραφή</th>
                <th className="px-2 py-1.5">Τιμή (Ο ΦΠΑ δεν περιλαμβάνεται)</th>
              </tr>
            </thead>
            <tbody>
              {charges.map((c) => (
                <tr key={c.id} className="align-top">
                  <td className="border border-[#a0a0a0] px-2 py-1.5">
                    {c.description.trim() || '—'}
                    {c.quantity.trim() && <div>Ποσότητα: {c.quantity.trim()}</div>}
                  </td>
                  <td className="border border-[#a0a0a0] px-2 py-1.5">{chargeAmount(c)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {/* Static sections (verbatim) */}
      <div className={sectionTitle}>{delivery.title}</div>
      <p className="m-0">
        <Labelled text={delivery.lead} />
      </p>
      <Bullets items={delivery.bullets} />
      <p className="mt-2 mb-0">
        <Labelled text={delivery.attention} />
      </p>
      <Bullets items={delivery.numbered} numbered />
      <div className="mt-2">
        {delivery.notes.map((n, i) => (
          <p key={i} className="m-0">
            {i === 0 ? <Labelled text={n} /> : n}
          </p>
        ))}
      </div>

      <div className={sectionTitle}>{PAYMENT.title}</div>
      <p className="m-0">{PAYMENT.text}</p>
      <p className="m-0">
        <Labelled text={PAYMENT.vat} />
      </p>

      <div className={sectionTitle}>{TERMS.title}</div>
      <p className="m-0">{TERMS.text}</p>

      <p className="mt-5 mb-0">{CLOSING}</p>
      <div className="mt-6 text-right text-[13.3px]">
        <div className="font-bold">{signatureLines(recipient.signer)[0]}</div>
        <div>{signatureLines(recipient.signer)[1]}</div>
      </div>

      <div className="mt-8 border-t border-[#b4b4b4] pt-1.5 text-center text-[10px] text-[#6b7280]">
        ΚΕΝΤΡΙΚΑ ΓΡΑΦΕΙΑ: Ορφέως 220, 12241 Αθήνα | T +30 210 3461779 | F +30 210 3420870 | info@twf.gr | www.twf.gr
      </div>
    </div>
  );
}

/**
 * Live A4 preview, scaled to the column width. Memoised: it re-renders only
 * when its (debounced) data changes, never for export/animation state.
 */
export const PreviewPanel = memo(function PreviewPanel({ data, loaded }: { data: PreviewData; loaded: boolean }) {
  const outerRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  const [pageH, setPageH] = useState(PAGE_W * 1.414);
  const hasProducts = data.products.length > 0;

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const page = pageRef.current;
    if (!outer || !page) return;
    const ro = new ResizeObserver(() => {
      setScale(Math.min(1, outer.clientWidth / PAGE_W));
      setPageH(page.offsetHeight);
    });
    ro.observe(outer);
    ro.observe(page);
    return () => ro.disconnect();
  }, [hasProducts]);

  if (!hasProducts) {
    return (
      <div className="relative flex flex-col items-center gap-4 overflow-hidden rounded-card border border-border bg-surface px-8 py-16 text-center">
        <div aria-hidden="true" className="gate-grid" />
        <div className="gate-butterfly relative grid place-items-center">
          <Butterfly size={110} />
        </div>
        <p className="m-0 font-semibold text-text">Δεν έχουν επιλεγεί προϊόντα</p>
        <p className="m-0 text-sm text-text-muted">
          {loaded
            ? 'Τσεκάρετε προϊόντα στον πίνακα αντιστοίχισης για να εμφανιστεί η προεπισκόπηση.'
            : 'Φορτώστε εικόνες και Excel για να ξεκινήσετε.'}
        </p>
      </div>
    );
  }

  return (
    <div ref={outerRef} className="w-full">
      <div style={{ height: pageH * scale }} className="relative">
        <div
          ref={pageRef}
          data-testid="a4-preview"
          className="absolute top-0 left-0 origin-top-left shadow-[0_6px_24px_rgba(0,0,0,0.35)]"
          style={{ transform: `scale(${scale})`, width: PAGE_W }}
        >
          <A4Page {...data} />
        </div>
      </div>
    </div>
  );
});
