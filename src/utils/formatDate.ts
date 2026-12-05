/**
 * Formats a date as dd/mm/yyyy. Accepts ISO "yyyy-mm-dd" (from <input type="date">)
 * and returns anything else unchanged, so free-text dates are never mangled.
 */
export function formatDate(value: string | undefined): string {
  const v = (value ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v;
}
