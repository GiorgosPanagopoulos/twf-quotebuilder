/**
 * Number helpers for the UI layer. Values are kept as strings in state (the
 * PDF prints them verbatim); these helpers only parse/format for display and
 * for computing line totals.
 */

const qtyFmt = new Intl.NumberFormat('el-GR', { maximumFractionDigits: 2 });
const priceFmt = new Intl.NumberFormat('el-GR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const eurFmt = new Intl.NumberFormat('el-GR', { style: 'currency', currency: 'EUR' });

const DIGITS = /^\d+$/;
/** "1.500", "12.345.678": groups of exactly three digits after the first. */
const DOT_THOUSANDS = /^[1-9]\d{0,2}(\.\d{3})+$/;

/**
 * Parses a typed number (el-GR input). The rules keep a dot unambiguous:
 *   - A comma is always the decimal separator: "5,30" → 5.3.
 *   - Dots followed by groups of exactly 3 digits are thousands separators:
 *     "1.500" → 1500, "12.345.678" → 12345678.
 *   - Any other single dot is a decimal separator: "5.3", "5.30", "0.5".
 *   - With both separators, the last one is the decimal separator and the other
 *     must group thousands: "1.500,50" → 1500.5, "1,500.50" → 1500.5.
 * Returns null for anything else (free text, "1,2,3", "1.50.0").
 */
export function parseLocaleNumber(raw: string | undefined): number | null {
  const s = (raw ?? '').trim().replace(/[\s\u00a0€]/g, '');
  if (!s) return null;
  const comma = s.lastIndexOf(',');
  const dot = s.lastIndexOf('.');

  let int = s;
  let frac = '';
  if (comma >= 0 && dot >= 0) {
    const dec = comma > dot ? ',' : '.';
    const group = dec === ',' ? '.' : ',';
    [int, frac] = splitDecimal(s, dec) ?? ['', ''];
    const grouped = new RegExp(`^[1-9]\\d{0,2}(\\${group}\\d{3})+$`);
    if (!grouped.test(int)) return null;
    int = int.split(group).join('');
  } else if (comma >= 0) {
    [int, frac] = splitDecimal(s, ',') ?? ['', ''];
  } else if (dot >= 0) {
    if (DOT_THOUSANDS.test(s)) int = s.replace(/\./g, '');
    else [int, frac] = splitDecimal(s, '.') ?? ['', ''];
  }
  if (!DIGITS.test(int) || (frac !== '' && !DIGITS.test(frac))) return null;
  return Number(frac ? `${int}.${frac}` : int);
}

/** Splits on a single decimal separator; null when it is repeated or has no digits after it. */
function splitDecimal(s: string, sep: string): [string, string] | null {
  const parts = s.split(sep);
  if (parts.length !== 2 || parts[1] === '') return null;
  return [parts[0], parts[1]];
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
