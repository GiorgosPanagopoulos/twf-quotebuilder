import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { MatchedProduct, RecipientInfo } from '../types';
import twfLogoUrl from '../assets/twf-logo.png';
import notoSansRegularUrl from '../assets/fonts/NotoSans-Regular.ttf?url';
import notoSansBoldUrl from '../assets/fonts/NotoSans-Bold.ttf?url';

// Returns the full data URL (images) or just the base64 payload (fonts).
async function fetchBase64(url: string, stripPrefix: boolean): Promise<string> {
  const res = await fetch(url);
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

const FONT = 'NotoSans';
const NAVY = '#1a2744';
const GRAY = '#6b7280';
const LIGHT_GRAY = '#f9f9f9';
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_L = 15;
const MARGIN_R = 15;
const MARGIN_T = 15;
const MARGIN_B = 20;
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;

function addFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  const y = PAGE_H - MARGIN_B + 5;
  doc.setDrawColor(180, 180, 180);
  doc.setLineWidth(0.3);
  doc.line(MARGIN_L, y - 2, PAGE_W - MARGIN_R, y - 2);

  doc.setFontSize(7.5);
  doc.setTextColor(GRAY);
  doc.setFont(FONT, 'normal');

  const center =
    'ΚΕΝΤΡΙΚΑ ΓΡΑΦΕΙΑ: Ορφέως 220, 12241 Αθήνα | T +30 210 3461779 | F +30 210 3420870 | info@twf.gr | www.twf.gr';
  doc.text(center, PAGE_W / 2, y + 3, { align: 'center' });
  doc.text(`Σελίδα ${pageNum} από ${totalPages}`, PAGE_W - MARGIN_R, y + 3, { align: 'right' });
}

function getImageFormat(dataUrl: string): string {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  if (dataUrl.startsWith('data:image/webp')) return 'WEBP';
  return 'JPEG';
}

export async function generatePDF(
  products: MatchedProduct[],
  recipient: RecipientInfo
): Promise<void> {
  const matchedProducts = products.filter((p) => p.excelMatched);
  if (matchedProducts.length === 0) return;

  // ── Load assets in parallel ────────────────────────────────────────────────
  const [logoBase64, fontRegular, fontBold] = await Promise.all([
    fetchBase64(twfLogoUrl, false),
    fetchBase64(notoSansRegularUrl, true),
    fetchBase64(notoSansBoldUrl, true),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── Register Unicode fonts ─────────────────────────────────────────────────
  doc.addFileToVFS('NotoSans-Regular.ttf', fontRegular);
  doc.addFont('NotoSans-Regular.ttf', FONT, 'normal');
  doc.addFileToVFS('NotoSans-Bold.ttf', fontBold);
  doc.addFont('NotoSans-Bold.ttf', FONT, 'bold');
  doc.setFont(FONT, 'normal');

  // ── Page 1 Header ──────────────────────────────────────────────────────────
  let y = MARGIN_T;

  // Logo top-left: 281×122px → scale to 40mm wide
  const LOGO_W = 40;
  const LOGO_H = LOGO_W * (122 / 281); // ≈ 17.4mm
  doc.addImage(logoBase64, 'PNG', MARGIN_L, y, LOGO_W, LOGO_H);

  // Date + quote number right, vertically centred with logo
  doc.setFont(FONT, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(NAVY);
  doc.text(`Αθήνα, ${recipient.date}`, PAGE_W - MARGIN_R, y + 5, { align: 'right' });
  doc.text(`Αριθ. Προσφ.: ${recipient.quoteNumber}`, PAGE_W - MARGIN_R, y + 11, { align: 'right' });

  y += LOGO_H + 3;
  doc.setDrawColor(NAVY);
  doc.setLineWidth(0.5);
  doc.line(MARGIN_L, y, PAGE_W - MARGIN_R, y);
  y += 5;

  // To / Attention
  doc.setFontSize(10);
  doc.setFont(FONT, 'bold');
  doc.text('Προς:', MARGIN_L, y);
  doc.setFont(FONT, 'normal');
  doc.text(recipient.company, MARGIN_L + 14, y);
  y += 5.5;
  doc.setFont(FONT, 'bold');
  doc.text("Υπ' όψη:", MARGIN_L, y);
  doc.setFont(FONT, 'normal');
  doc.text(recipient.contact, MARGIN_L + 17, y);
  y += 9;

  // Title
  doc.setFont(FONT, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(NAVY);
  doc.text('ΠΡΟΤΑΣΗ ΣΥΝΕΡΓΑΣΙΑΣ', PAGE_W / 2, y, { align: 'center' });
  y += 8;

  // Intro paragraph
  doc.setFont(FONT, 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(NAVY);
  const intro1 =
    'Ευχαριστούμε για το ενδιαφέρον που δείξατε για τα προϊόντα μας. Η εταιρεία μας, με 60 χρόνια παρουσίας στην Ελληνική';
  const intro2 =
    'Αγορά και μια επιτυχημένη πορεία ανάπτυξης σε 35 χώρες στο εξωτερικό, έχει το know how που εγγυάται ότι θα πάρετε με';
  const intro3 = 'ποιότητα αυτό που έχετε επιλέξει.';
  doc.text(intro1, MARGIN_L, y);
  y += 5;
  doc.text(intro2, MARGIN_L, y);
  y += 5;
  doc.text(intro3, MARGIN_L, y);
  y += 6;
  doc.text('Ακολουθεί η οικονομική πρόταση:', MARGIN_L, y);
  y += 7;

  // ── Products Table ─────────────────────────────────────────────────────────
  const tableBody: unknown[][] = [];
  const imgCellMap = new Map<number, string>();

  for (let i = 0; i < matchedProducts.length; i++) {
    const p = matchedProducts[i];
    const qty = recipient.quantity || p.row.quantity || '—';

    const descBlock = [
      `Περιγραφή Είδους: ${p.row.description} FSC Mix Credit TUEV-COC-001920`,
      `• Βιβλιοδεσία: ${p.row.binding || '—'}`,
      `• Σειρά: ${p.row.series}${p.row.description ? ' ' + p.row.description : ''}`,
      '• Λάστιχο: Ναι',
      '• Σελιδοδείκτης: Ναι',
      '',
      'Τεχνικά χαρακτηριστικά εξωφύλλου:',
      '• Είδος εκτύπωσης εξωφύλλου: Πάτημα κλισέ',
      '• Δημιουργικό εξωφύλλου από: Πελάτη',
      '• Εκτύπωση εξωφύλλου από: TWF',
      '• Παράδοση εικαστικού εξωφύλλου από: Ηλεκτρον. Αρχείο (PDF, ADOBE ILLUST. ή INDESIGN CS2)',
      '• Κλισέ πελάτη: Με εταιρικό λογότυπο',
      `• Δυνατότητα εκτύπωσης εξωφύλλου: ${p.row.technicalSpecs || '—'}`,
      '',
      'Επιθυμητή ποσότητα                              Τιμή/τεμ. (Ο ΦΠΑ δεν περιλαμβάνεται)',
      `${qty} τεμ.                                                    ${p.row.price} €/τεμ`,
      '',
      'Στοιχεία συσκευασίας:',
      '• Κούτα Συσκευασίας: Χωρίς στοιχεία',
      '• Μεταφορά προϊόντων: Παραλαβή του πελάτη από την έδρα μας',
    ].join('\n');

    if (p.imageDataUrl) imgCellMap.set(i, p.imageDataUrl);

    tableBody.push([
      { content: `${i + 1}`, styles: { fontStyle: 'bold', halign: 'center' } },
      descBlock,
    ]);
  }

  autoTable(doc, {
    startY: y,
    head: [['ΑΑ', 'Περιγραφή Είδους']],
    body: tableBody as Parameters<typeof autoTable>[1]['body'],
    margin: { left: MARGIN_L, right: MARGIN_R, bottom: MARGIN_B },
    columnStyles: {
      0: { cellWidth: CONTENT_W * 0.08, font: FONT, fontStyle: 'bold', halign: 'center', valign: 'top', minCellHeight: 35 },
      1: { cellWidth: CONTENT_W * 0.92, font: FONT, fontSize: 8.5, valign: 'top' },
    },
    headStyles: {
      fillColor: NAVY,
      textColor: '#ffffff',
      font: FONT,
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    bodyStyles: {
      font: FONT,
      fontSize: 8.5,
      textColor: NAVY,
      lineColor: [200, 200, 200],
      lineWidth: 0.2,
      minCellHeight: 10,
    },
    alternateRowStyles: {
      fillColor: LIGHT_GRAY,
    },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 0 && data.row.index < matchedProducts.length) {
        const imgDataUrl = imgCellMap.get(data.row.index);
        if (imgDataUrl) {
          const cellX = data.cell.x + 1;
          const cellY = data.cell.y + 2;
          const maxH = Math.min(data.cell.height - 4, 28);
          const maxW = data.cell.width - 2;
          const img = new Image();
          img.src = imgDataUrl;
          const ratio = img.naturalWidth > 0 ? img.naturalWidth / img.naturalHeight : 1;
          let drawW = maxW;
          let drawH = drawW / ratio;
          if (drawH > maxH) { drawH = maxH; drawW = drawH * ratio; }
          try {
            doc.addImage(imgDataUrl, getImageFormat(imgDataUrl), cellX, cellY, drawW, drawH);
          } catch { /* skip on error */ }
        }
      }
    },
  });

  const finalY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  let afterY = finalY;

  // ── After-table static sections ───────────────────────────────────────────
  const sectionTitle = (title: string) => {
    doc.setFont(FONT, 'bold');
    doc.setFontSize(10);
    doc.setTextColor(NAVY);
    doc.text(title, MARGIN_L, afterY);
    afterY += 5.5;
  };

  const sectionLine = (line: string, indent = 0) => {
    doc.setFont(FONT, 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(NAVY);
    doc.text(line, MARGIN_L + indent, afterY);
    afterY += 5;
  };

  const checkPageBreak = (needed = 30) => {
    if (afterY + needed > PAGE_H - MARGIN_B) {
      doc.addPage();
      afterY = MARGIN_T + 5;
    }
  };

  // 1. Χρόνος παράδοσης
  checkPageBreak(40);
  sectionTitle('1. Χρόνος παράδοσης:');
  sectionLine(`Δεσμευτική ημερομηνία παράδοσης: ${recipient.deliveryDeadline || '—'}`, 3);
  sectionLine(`Deadline ανάθεσης / προκαταβολής / αρχείων: ${recipient.assignmentDeadline || '—'}`, 3);
  sectionLine('Χρόνος παραγωγής: 4-5 εργάσιμες εβδομάδες από την ανάθεση.', 3);
  afterY += 3;

  // 2. Τρόπος Πληρωμής
  checkPageBreak(35);
  sectionTitle('2. Τρόπος Πληρωμής:');
  sectionLine('• 50% προκαταβολή κατά την ανάθεση.', 3);
  sectionLine('• 50% κατά την παράδοση.', 3);
  afterY += 3;

  // 3. Συνοπτικοί όροι
  checkPageBreak(60);
  sectionTitle('3. Συνοπτικοί όροι συμφωνίας:');
  for (const t of [
    '• Η παρούσα προσφορά ισχύει για 30 ημέρες από την ημερομηνία αποστολής της.',
    '• Οι τιμές αναφέρονται σε τεμάχιο και δεν συμπεριλαμβάνουν ΦΠΑ.',
    '• Το δημιουργικό του εξωφύλλου αποστέλλεται από τον πελάτη σε ηλεκτρονικό αρχείο',
    '  (PDF, Adobe Illustrator ή InDesign CS2).',
    '• Τα προϊόντα παραλαμβάνονται από τις εγκαταστάσεις μας.',
    '• Η TWF διατηρεί το δικαίωμα αναθεώρησης τιμών σε περίπτωση σημαντικής μεταβολής',
    '  κόστους πρώτων υλών.',
  ]) {
    sectionLine(t, 3);
  }
  afterY += 5;

  // 4. Closing
  checkPageBreak(20);
  doc.setFont(FONT, 'normal');
  doc.setFontSize(10);
  doc.setTextColor(NAVY);
  doc.text('Παραμένουμε στην διάθεσή σας για οποιαδήποτε διευκρίνιση.', MARGIN_L, afterY);
  afterY += 12;

  // 5. Signature
  checkPageBreak(20);
  doc.setFont(FONT, 'bold');
  doc.setFontSize(10);
  doc.text('Για την The Writing Fields', PAGE_W - MARGIN_R, afterY, { align: 'right' });
  afterY += 6;
  doc.setFont(FONT, 'normal');
  doc.text('Γεωργαντοπούλου Δέσποινα', PAGE_W - MARGIN_R, afterY, { align: 'right' });

  // ── Footers on every page ──────────────────────────────────────────────────
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    addFooter(doc, p, totalPages);
  }

  // ── Save ──────────────────────────────────────────────────────────────────
  const dateSlug = recipient.date.replace(/\//g, '-').replace(/\./g, '-');
  doc.save(`TWF_Prosfora_${recipient.quoteNumber}_${dateSlug}.pdf`);
}
