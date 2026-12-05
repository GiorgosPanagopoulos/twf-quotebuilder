/**
 * Number helpers for the UI layer. Values are kept as strings in state (the
 * PDF prints them verbatim); these helpers only parse/format for display and
 * for computing line totals.
 */

const qtyFmt = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 2 });
const priceFmt = new Intl.NumberFormat('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eurFmt = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' });

/**
 * Parses user input that may use a comma or a dot as the decimal separator.
 *   "7,85" → 7.85   "7.85" → 7.85   "1.500" → 1500   "1.234,50" → 1234.5
 * A dot followed by groups of exactly three digits is read as a thousands
 * separator (el-GR style). Returns null for non-numeric text.
 */
export function parseLocaleNumber(raw: string | undefined): number | null {
  let s = (raw ?? '').trim().replace(/[\s\u00a0€]/g, '');
  if (!s) return null;
  const lastComma = s.lastIndexOf(',');
  const lastDot = s.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    const dec = lastComma > lastDot ? ',' : '.';
    const thousands = dec === ',' ? '.' : ',';
    s = s.split(thousands).join('').replace(dec, '.');
  } else if (lastComma >= 0) {
    s = /^\d{1,3}(,\d{3}){2,}$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (lastDot >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  return Number(s);
}

/** Excel cells arrive as String(number), so the dot is always decimal there. */
export function parseExcelNumber(raw: string | undefined): number | null {
  const s = (raw ?? '').trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s);
  return parseLocaleNumber(s);
}

export const formatQty = (n: number) => qtyFmt.format(n);
export const formatPrice = (n: number) => priceFmt.format(n);
export const formatEUR = (n: number) => eurFmt.format(n);

/** Line total (qty × price) for display; null when either value is not numeric. */
export function lineTotal(
  qty: { override?: string; excel: string },
  price: { override?: string; excel: string }
): number | null {
  const q = qty.override !== undefined ? parseLocaleNumber(qty.override) : parseExcelNumber(qty.excel);
  const p = price.override !== undefined ? parseLocaleNumber(price.override) : parseExcelNumber(price.excel);
  return q === null || p === null ? null : q * p;
}

/**
 * Value handed to the PDF: the raw number as a plain string ("1500", "5.3"),
 * whatever display format the input uses. A user override is parsed as el-GR,
 * an Excel value as String(number). Non-numeric text is passed through as is.
 */
export function rawNumber(override: string | undefined, excel: string): string {
  const src = override ?? excel;
  const n = override !== undefined ? parseLocaleNumber(override) : parseExcelNumber(excel);
  return n === null ? src.trim() : String(n);
}
