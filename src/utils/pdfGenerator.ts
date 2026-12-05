import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CellHookData } from 'jspdf-autotable';
import type { ExtraCharge, MatchedProduct, RecipientInfo } from '../types';
import { CLOSING, INTRO, PAYMENT, TERMS, deliverySection, signatureLines } from './twfStaticText';
import { formatDate } from './formatDate';
import twfLogoUrl from '../assets/twf-logo.png';
import notoSansRegularUrl from '../assets/fonts/NotoSans-Regular.ttf?url';
import notoSansBoldUrl from '../assets/fonts/NotoSans-Bold.ttf?url';

// Optional asset: resolves to {} (no build error) until the file is added.
const flexbookLogoModules = import.meta.glob('../assets/flexbook-logo.png', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const flexbookLogoUrl: string | undefined = Object.values(flexbookLogoModules)[0];

// ── Asset loading (browser) ──────────────────────────────────────────────────

/** Returns the full data URL (images) or just the base64 payload (fonts). */
async function fetchBase64(url: string, stripPrefix: boolean): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      resolve(stripPrefix ? dataUrl.split(',')[1] : dataUrl);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export interface PdfAssets {
  /** Base64 TTF payloads (no data: prefix). */
  fontRegular: string;
  fontBold: string;
  /** Data URLs. */
  twfLogo: string;
  flexbookLogo: string | null;
}

async function loadPdfAssets(): Promise<PdfAssets> {
  const [fontRegular, fontBold, twfLogo, flexbookLogo] = await Promise.all([
    fetchBase64(notoSansRegularUrl, true),
    fetchBase64(notoSansBoldUrl, true),
    fetchBase64(twfLogoUrl, false),
    flexbookLogoUrl ? fetchBase64(flexbookLogoUrl, false).catch(() => null) : Promise.resolve(null),
  ]);
  return { fontRegular, fontBold, twfLogo, flexbookLogo };
}

// ── Layout constants ─────────────────────────────────────────────────────────

const FONT = 'NotoSans';
const NAVY = '#1a2744';
const GRAY = '#6b7280';
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_L = 15;
const MARGIN_R = 15;
const MARGIN_T = 15;
const MARGIN_B = 20;
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;

const AA_COL_W = 12;
const DESC_COL_W = CONTENT_W - AA_COL_W;
const CELL_PAD = 3;

const BODY_FS = 8.5;
const IMG_H = 45;
const IMG_GAP = 6;
const SECTION_GAP = 3;
const PT_TO_MM = 25.4 / 72;

function registerFonts(doc: jsPDF, assets: PdfAssets) {
  doc.addFileToVFS('NotoSans-Regular.ttf', assets.fontRegular);
  doc.addFont('NotoSans-Regular.ttf', FONT, 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', assets.fontBold);
  doc.addFont('NotoSans-Bold.ttf', FONT, 'bold');
  doc.setFont(FONT, 'normal');
}

function imageFormat(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'JPEG';
}

function imageAspect(doc: jsPDF, dataUrl: string): number | null {
  try {
    const { width, height } = doc.getImageProperties(dataUrl);
    return width > 0 && height > 0 ? width / height : null;
  } catch {
    return null;
  }
}

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const y = PAGE_H - MARGIN_B + 5;
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_L, y - 2, PAGE_W - MARGIN_R, y - 2);

  doc.setFontSize(7.5);
  doc.setTextColor(GRAY);
  doc.setFont(FONT, 'normal');
  doc.text(
    'ΚΕΝΤΡΙΚΑ ΓΡΑΦΕΙΑ: Ορφέως 220, 12241 Αθήνα | T +30 210 3461779 | F +30 210 3420870 | info@twf.gr | www.twf.gr',
    PAGE_W / 2,
    y + 3,
    { align: 'center' }
  );
  doc.text(`Σελίδα ${pageNum} από ${totalPages}`, PAGE_W - MARGIN_R, y + 7.5, { align: 'right' });
}

// ── Header ───────────────────────────────────────────────────────────────────

function drawHeader(doc: jsPDF, assets: PdfAssets, recipient: RecipientInfo): number {
  let y = MARGIN_T;

  // TWF logo top-left (281×122px)
  const LOGO_H = 17;
  const twfAspect = imageAspect(doc, assets.twfLogo);
  if (twfAspect) {
    doc.addImage(assets.twfLogo, imageFormat(assets.twfLogo), MARGIN_L, y, LOGO_H * twfAspect, LOGO_H);
  } else {
    console.warn('TWF logo is not a readable image; skipping it in the PDF header.');
  }

  // Flexbook logo top-right, same height, width capped
  if (assets.flexbookLogo) {
    const aspect = imageAspect(doc, assets.flexbookLogo);
    if (!aspect) console.warn('Flexbook logo is not a readable image; skipping it in the PDF header.');
    if (aspect) {
      let h = LOGO_H;
      let w = h * aspect;
      const maxW = 60;
      if (w > maxW) {
        w = maxW;
        h = w / aspect;
      }
      doc.addImage(
        assets.flexbookLogo,
        imageFormat(assets.flexbookLogo),
        PAGE_W - MARGIN_R - w,
        y + (LOGO_H - h) / 2,
        w,
        h
      );
    }
  }

  y += LOGO_H + 3;
  doc.setDrawColor(NAVY);
  doc.setLineWidth(0.5);
  doc.line(MARGIN_L, y, PAGE_W - MARGIN_R, y);
  y += 6;

  // Left: Προς / Υπ' όψη — Right: date / Αριθ. Προσφ.
  doc.setFontSize(10);
  doc.setTextColor(NAVY);
  const labelled = (label: string, value: string, yy: number) => {
    doc.setFont(FONT, 'bold');
    doc.text(label, MARGIN_L, yy);
    const lw = doc.getTextWidth(label + ' ');
    doc.setFont(FONT, 'normal');
    doc.text(value || '', MARGIN_L + lw, yy);
  };
  labelled('Προς:', recipient.company, y);
  doc.setFont(FONT, 'normal');
  doc.text(`Αθήνα, ${formatDate(recipient.date)}`, PAGE_W - MARGIN_R, y, { align: 'right' });
  y += 5.5;
  labelled("Υπ' όψη:", recipient.contact, y);
  doc.setFont(FONT, 'normal');
  doc.text(`Αριθ. Προσφ.: ${recipient.quoteNumber}`, PAGE_W - MARGIN_R, y, { align: 'right' });
  y += 10;

  // Title
  doc.setFont(FONT, 'bold');
  doc.setFontSize(13);
  doc.text('ΠΡΟΤΑΣΗ ΣΥΝΕΡΓΑΣΙΑΣ', PAGE_W / 2, y, { align: 'center' });
  y += 8;

  // Intro (static text, verbatim)
  doc.setFont(FONT, 'normal');
  doc.setFontSize(9.5);
  const introLines = doc.splitTextToSize(INTRO[0], CONTENT_W) as string[];
  doc.text(introLines, MARGIN_L, y);
  y += introLines.length * 5 + 1;
  doc.text(INTRO[1], MARGIN_L, y);
  return y + 6;
}

// ── Rich text: wrapping lines that mix bold and normal runs ──────────────────

interface Run {
  text: string;
  bold?: boolean;
}

function trimTrailing(line: Run[]) {
  while (line.length > 0) {
    const last = line[line.length - 1];
    last.text = last.text.replace(/\s+$/, '');
    if (last.text) return;
    line.pop();
  }
}

/** Word-wraps runs to `width` (mm) using the current font size. */
function wrapRuns(doc: jsPDF, runs: Run[], width: number): Run[][] {
  const lines: Run[][] = [];
  let line: Run[] = [];
  let lineW = 0;
  const push = (text: string, bold: boolean) => {
    const last = line[line.length - 1];
    if (last && !!last.bold === bold) last.text += text;
    else line.push({ text, bold });
  };
  for (const run of runs) {
    const bold = !!run.bold;
    doc.setFont(FONT, bold ? 'bold' : 'normal');
    for (const piece of run.text.split(/(\s+)/)) {
      if (!piece) continue;
      if (/^\s+$/.test(piece)) {
        if (line.length === 0) continue;
        push(' ', bold);
        lineW += doc.getTextWidth(' ');
        continue;
      }
      const pw = doc.getTextWidth(piece);
      if (lineW + pw > width && line.length > 0) {
        trimTrailing(line);
        lines.push(line);
        line = [];
        lineW = 0;
      }
      push(piece, bold);
      lineW += pw;
    }
  }
  trimTrailing(line);
  if (line.length > 0) lines.push(line);
  return lines;
}

function drawRunLine(doc: jsPDF, line: Run[], x: number, baseline: number) {
  let cx = x;
  for (const r of line) {
    doc.setFont(FONT, r.bold ? 'bold' : 'normal');
    doc.text(r.text, cx, baseline);
    cx += doc.getTextWidth(r.text);
  }
}

const plain = (text: string): Run[] => [{ text }];

/** Bolds a leading label such as "Προσοχή:" without altering the text. */
function boldLabel(text: string): Run[] {
  const m = /^([^:]{1,40}:)(\s[\s\S]*)$/.exec(text);
  return m ? [{ text: m[1], bold: true }, { text: m[2] }] : plain(text);
}

const labelValue = (label: string, value: string, boldLabelText = false): Run[] => [
  { text: `${label}: `, bold: boldLabelText },
  { text: value.trim() || '—' },
];

/** Optional spec lines are left out entirely when the Excel cell is empty. */
const optionalLabelValue = (label: string, value: string | undefined): Run[][] =>
  value?.trim() ? [labelValue(label, value)] : [];

// ── Number format (matches the TWF reference: "200 τεμ." / "5.30 €/τεμ") ────────
// Values arrive as raw numbers in string form ("1500", "5.3"). Quantity prints as
// plain digits (no thousands separator), price with a dot and 2 decimals.
// Anything non-numeric (free text) is printed as given.
const RAW_NUMBER = /^\d+(\.\d+)?$/;

export function pdfQuantity(raw: string | undefined): string {
  const s = (raw ?? '').trim();
  return RAW_NUMBER.test(s) ? String(Number(s)) : s;
}

export function pdfPrice(raw: string | undefined): string {
  const s = (raw ?? '').trim();
  return RAW_NUMBER.test(s) ? Number(s).toFixed(2) : s;
}

// ── Product cell (measure + draw with one code path) ─────────────────────────

interface ProductContent {
  descRuns: Run[];
  descBullets: Run[][];
  coverBullets: Run[][];
  qty: string;
  price: string;
  packBullets: Run[][];
  images: string[];
}

function productContent(p: MatchedProduct): ProductContent {
  const r = p.row;
  const images = [p.imageDataUrl, p.insideImageDataUrl].filter((u): u is string => !!u);
  const interior = r.interiorType.trim();
  const tech = r.technicalSpecs.trim();
  return {
    descRuns: [
      { text: 'Περιγραφή Είδους: ', bold: true },
      { text: 'Σημειωματάριο', bold: true },
      { text: `${interior ? ' ' + interior : ''}, FSC Mix Credit TUEV-COC-001920${tech ? ' ' + tech : ''}` },
    ],
    descBullets: [
      labelValue('Βιβλιοδεσία', r.binding),
      labelValue('Σειρά', `${r.series} ${r.description}`),
      ...optionalLabelValue('Λάστιχο', r.elastic),
      ...optionalLabelValue('Σελιδοδείκτης', r.bookmark),
    ],
    coverBullets: [
      ...optionalLabelValue('Είδος εκτύπωσης εξωφύλλου', r.coverPrintType),
      plain('Δημιουργικό εξωφύλλου από: Πελάτη'),
      plain('Εκτύπωση εξωφύλλου από: TWF'),
      plain('Παράδοση εικαστικού εξωφύλλου από: Ηλεκτρον. Αρχείο (PDF,ADOBE ILLUST. ή INDESIGN CS2)'),
      plain('Κλισέ πελάτη: Με εταιρικό λογότυπο'),
      // Only this line is bold (label and value).
      [{ text: `Δυνατότητα εκτύπωσης εξωφύλλου: ${r.coverPrintCapability.trim() || '—'}`, bold: true }],
    ],
    qty: `${pdfQuantity(r.quantity) || '—'} τεμ.`,
    price: r.price ? `${pdfPrice(r.price)} €/τεμ` : '—',
    packBullets: [
      plain('Κούτα Συσκευασίας: Χωρίς στοιχεία'),
      plain('Μεταφορά προϊόντων: Παραλαβή του πελάτη από την έδρα μας'),
    ],
    images,
  };
}

/**
 * Lays out one product's description cell. When `draw` is false it only
 * measures. Returns the total height (including padding) in mm.
 */
function layoutProductCell(
  doc: jsPDF,
  c: ProductContent,
  x0: number,
  y0: number,
  width: number,
  draw: boolean
): number {
  const x = x0 + CELL_PAD;
  const w = width - CELL_PAD * 2;
  const lh = BODY_FS * doc.getLineHeightFactor() * PT_TO_MM;
  let y = y0 + CELL_PAD;

  doc.setFontSize(BODY_FS);
  doc.setTextColor(NAVY);

  const para = (runs: Run[], indent = 0) => {
    for (const line of wrapRuns(doc, runs, w - indent)) {
      if (draw) drawRunLine(doc, line, x + indent, y + lh * 0.8);
      y += lh;
    }
  };

  const heading = (text: string) => para([{ text, bold: true }]);

  const bullets = (items: Run[][]) => {
    const indent = 3.5;
    for (const item of items) {
      if (draw) {
        doc.setFont(FONT, 'normal');
        doc.text('•', x + 0.5, y + lh * 0.8);
      }
      para(item, indent);
    }
  };

  // 1. Περιγραφή Είδους
  para(c.descRuns);
  bullets(c.descBullets);

  // 2. Images side by side, centered
  if (c.images.length > 0) {
    y += SECTION_GAP;
    const dims = c.images.map((img) => {
      const aspect = imageAspect(doc, img) ?? 1;
      return { img, w: IMG_H * aspect, h: IMG_H };
    });
    const gaps = IMG_GAP * (dims.length - 1);
    const total = dims.reduce((s, d) => s + d.w, 0) + gaps;
    const scale = total > w ? (w - gaps) / (total - gaps) : 1;
    const drawH = IMG_H * scale;
    if (draw) {
      let ix = x + (w - (total - gaps) * scale - gaps) / 2;
      for (const d of dims) {
        const dw = d.w * scale;
        try {
          doc.addImage(d.img, imageFormat(d.img), ix, y, dw, drawH);
        } catch {
          /* skip unreadable image */
        }
        ix += dw + IMG_GAP;
      }
    }
    y += drawH;
  }

  // 3. Τεχνικά χαρακτηριστικά εξωφύλλου
  y += SECTION_GAP;
  heading('Τεχνικά χαρακτηριστικά εξωφύλλου:');
  bullets(c.coverBullets);

  // 4. Ποσότητα / Τιμή (two columns)
  y += SECTION_GAP;
  const col2 = x + w / 2;
  doc.setFont(FONT, 'bold');
  if (draw) {
    doc.text('Επιθυμητή ποσότητα', x, y + lh * 0.8);
    doc.text('Τιμή/τεμ. (Ο ΦΠΑ δεν περιλαμβάνεται)', col2, y + lh * 0.8);
  }
  y += lh;
  doc.setFont(FONT, 'normal');
  if (draw) {
    doc.text(c.qty, x, y + lh * 0.8);
    doc.text(c.price, col2, y + lh * 0.8);
  }
  y += lh;

  // 5. Στοιχεία συσκευασίας
  y += SECTION_GAP;
  heading('Στοιχεία συσκευασίας:');
  bullets(c.packBullets);

  return y + CELL_PAD - y0;
}

// ── Document assembly ────────────────────────────────────────────────────────

const FLOW_FS = 9.5;
const FLOW_LH = 4.4;
const FLOW_GAP = 3;
const LIST_INDENT = 6;

function formatChargeAmount(c: ExtraCharge): string {
  const amount = c.amount.trim().replace(/\s*€$/, '');
  const unit = c.unit.trim();
  if (!amount) return unit || '—';
  return unit ? `${amount} € ${unit}` : `${amount} €`;
}

export function buildQuotePDF(
  assets: PdfAssets,
  products: MatchedProduct[],
  recipient: RecipientInfo,
  extraCharges: ExtraCharge[] = []
): jsPDF {
  const matched = products.filter((p) => p.excelMatched);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  registerFonts(doc, assets);

  const startY = drawHeader(doc, assets, recipient);

  // Pre-measure each product so autoTable reserves the exact row height.
  const contents = matched.map((p) => productContent(p));
  const heights = contents.map((c) => layoutProductCell(doc, c, 0, 0, DESC_COL_W, false));

  const tableBase = {
    margin: { left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_B, top: MARGIN_T },
    rowPageBreak: 'avoid' as const,
    theme: 'grid' as const,
    styles: { font: FONT, textColor: NAVY },
    headStyles: { fillColor: NAVY, textColor: '#ffffff', fontStyle: 'bold' as const, fontSize: 9.5 },
    bodyStyles: {
      fontSize: BODY_FS,
      lineColor: [160, 160, 160] as [number, number, number],
      lineWidth: 0.2,
      fillColor: '#ffffff',
      valign: 'top' as const,
    },
  };

  autoTable(doc, {
    ...tableBase,
    startY,
    head: [['ΑΑ', 'Περιγραφή Είδους']],
    body: contents.map((_, i) => [
      { content: `${i + 1}` },
      { content: '', styles: { minCellHeight: heights[i] } },
    ]),
    columnStyles: {
      0: { cellWidth: AA_COL_W, fontStyle: 'bold', halign: 'center' },
      1: { cellWidth: DESC_COL_W },
    },
    didDrawCell: (data: CellHookData) => {
      if (data.section !== 'body' || data.column.index !== 1) return;
      const c = contents[data.row.index];
      if (c) layoutProductCell(doc, c, data.cell.x, data.cell.y, data.cell.width, true);
    },
  });

  const tableEnd = () => (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  let y = tableEnd() + 8;

  // ── Flow helpers (y is the next baseline) ─────────────────────────────────
  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - MARGIN_B) {
      doc.addPage();
      y = MARGIN_T + 5;
    }
  };
  const setFlowFont = () => {
    doc.setFontSize(FLOW_FS);
    doc.setTextColor(NAVY);
  };
  const sectionTitle = (title: string) => {
    ensureSpace(FLOW_LH * 4); // keep the title with its first lines
    doc.setFont(FONT, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(NAVY);
    doc.text(title, MARGIN_L, y);
    y += 5.5;
  };
  const para = (runs: Run[], indent = 0, marker?: string) => {
    setFlowFont();
    const lines = wrapRuns(doc, runs, CONTENT_W - indent);
    lines.forEach((line, i) => {
      ensureSpace(1);
      if (i === 0 && marker) {
        doc.setFont(FONT, 'normal');
        doc.text(marker, MARGIN_L + indent - LIST_INDENT + 1.5, y);
      }
      drawRunLine(doc, line, MARGIN_L + indent, y);
      y += FLOW_LH;
    });
  };

  // ── Επιπλέον χρεώσεις (only when there is at least one non-empty line) ─────
  const charges = extraCharges.filter((c) => c.description.trim() || c.amount.trim());
  if (charges.length > 0) {
    sectionTitle('Επιπλέον χρεώσεις:');
    autoTable(doc, {
      ...tableBase,
      startY: y - 2,
      head: [['Περιγραφή', 'Τιμή (Ο ΦΠΑ δεν περιλαμβάνεται)']],
      body: charges.map((c) => {
        const qty = c.quantity.trim();
        const desc = c.description.trim() || '—';
        return [qty ? `${desc}\nΠοσότητα: ${qty}` : desc, formatChargeAmount(c)];
      }),
      columnStyles: {
        0: { cellWidth: CONTENT_W * 0.62 },
        1: { cellWidth: CONTENT_W * 0.38 },
      },
    });
    y = tableEnd() + 8;
  }

  // ── Χρόνος παράδοσης ───────────────────────────────────────────────────────
  const delivery = deliverySection(
    formatDate(recipient.deliveryDeadline) || '—',
    formatDate(recipient.assignmentDeadline) || '—'
  );
  sectionTitle(delivery.title);
  para(boldLabel(delivery.lead));
  for (const b of delivery.bullets) para(plain(b), LIST_INDENT, '•');
  y += FLOW_GAP;
  para(boldLabel(delivery.attention));
  delivery.numbered.forEach((n, i) => para(plain(n), LIST_INDENT, `${i + 1}.`));
  y += FLOW_GAP;
  delivery.notes.forEach((n, i) => para(i === 0 ? boldLabel(n) : plain(n)));
  y += FLOW_GAP + 2;

  // ── Τρόπος Πληρωμής (+ γραμμή ΦΠΑ) ─────────────────────────────────────────
  sectionTitle(PAYMENT.title);
  para(plain(PAYMENT.text));
  para(boldLabel(PAYMENT.vat));
  y += FLOW_GAP + 2;

  // ── Συνοπτικοί όροι συμφωνίας ──────────────────────────────────────────────
  sectionTitle(TERMS.title);
  para(plain(TERMS.text));
  y += FLOW_GAP + 2;

  // ── Κλείσιμο & υπογραφή ────────────────────────────────────────────────────
  const signature = signatureLines(recipient.signer);
  ensureSpace(FLOW_LH + 8 + 6 * signature.length);
  para(plain(CLOSING));
  y += 8;
  doc.setFontSize(10);
  signature.forEach((line, i) => {
    doc.setFont(FONT, i === 0 ? 'bold' : 'normal');
    doc.text(line, PAGE_W - MARGIN_R, y, { align: 'right' });
    y += 6;
  });

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    addFooter(doc, p, totalPages);
  }
  return doc;
}

export async function generatePDF(
  products: MatchedProduct[],
  recipient: RecipientInfo,
  extraCharges: ExtraCharge[] = []
): Promise<void> {
  if (!products.some((p) => p.excelMatched)) return;
  const assets = await loadPdfAssets();
  const doc = buildQuotePDF(assets, products, recipient, extraCharges);
  const dateSlug = formatDate(recipient.date).replace(/[/.]/g, '-');
  doc.save(`TWF_Prosfora_${recipient.quoteNumber}_${dateSlug}.pdf`);
}
