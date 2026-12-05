import * as XLSX from 'xlsx';
import type { ProductRow } from '../types';

const HEADER_MAP: Record<string, keyof ProductRow> = {
  'ΣΕΙΡΑ': 'series',
  'ΠΕΡΙΓΡΑΦΗ': 'description',
  'ΒΙΒΛΙΟΔΕΣΙΑ': 'binding',
  'ΤΥΠΟΣ ΕΣΩΤΕΡΙΚΟΥ': 'interiorType',
  'ΤΕΧΝΙΚΑ ΧΑΡΑΚΤΗΡΙΣΤΙΚΑ': 'technicalSpecs',
  'ΛΑΣΤΙΧΟ': 'elastic',
  'ΣΕΛΙΔΟΔΕΙΚΤΗΣ': 'bookmark',
  'ΕΙΔΟΣ ΕΚΤΥΠΩΣΗΣ ΕΞΩΦΥΛΛΟΥ': 'coverPrintType',
  'ΔΥΝΑΤΟΤΗΤΑ ΕΚΤΥΠΩΣΗΣ ΕΞΩΦΥΛΛΟΥ': 'coverPrintCapability',
  'ΤΙΜΗ': 'price',
  'ΠΟΣΟΤΗΤΑ': 'quantity',
};

function normalizeHeader(h: string): string {
  return h
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');
}

export function parseExcel(file: File): Promise<ProductRow[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target!.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: '' });

        if (rows.length === 0) {
          reject(new Error('Το αρχείο Excel είναι κενό.'));
          return;
        }

        const firstRow = rows[0];
        const rawHeaders = Object.keys(firstRow);
        const headerMapping: Record<string, keyof ProductRow> = {};

        for (const raw of rawHeaders) {
          const normalized = normalizeHeader(raw);
          for (const [key, field] of Object.entries(HEADER_MAP)) {
            if (normalized === normalizeHeader(key)) {
              headerMapping[raw] = field;
              break;
            }
          }
        }

        const requiredFields: (keyof ProductRow)[] = ['series', 'description', 'price'];
        const mappedFields = Object.values(headerMapping);
        const missing = requiredFields.filter((f) => !mappedFields.includes(f));
        if (missing.length > 0) {
          reject(
            new Error(
              `Λείπουν υποχρεωτικές στήλες: ${missing.join(', ')}. Βρέθηκαν: ${rawHeaders.join(', ')}`
            )
          );
          return;
        }

        const products: ProductRow[] = rows
          .filter((row) => {
            const seriesKey = Object.keys(headerMapping).find((k) => headerMapping[k] === 'series');
            return seriesKey && String(row[seriesKey]).trim() !== '';
          })
          .map((row) => {
            const product: Partial<ProductRow> = {
              series: '',
              description: '',
              binding: '',
              interiorType: '',
              technicalSpecs: '',
              elastic: '',
              bookmark: '',
              coverPrintType: '',
              coverPrintCapability: '',
              price: '',
            };
            for (const [rawHeader, field] of Object.entries(headerMapping)) {
              product[field] = String(row[rawHeader] ?? '').trim();
            }
            return product as ProductRow;
          });

        resolve(products);
      } catch (err) {
        reject(new Error(`Σφάλμα ανάγνωσης Excel: ${(err as Error).message}`));
      }
    };
    reader.onerror = () => reject(new Error('Αδυναμία ανάγνωσης αρχείου.'));
    reader.readAsArrayBuffer(file);
  });
}
