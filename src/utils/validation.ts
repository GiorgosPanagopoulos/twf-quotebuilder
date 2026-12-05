/**
 * A quantity/price counts as filled when it is non-blank and not a zero value
 * ("0", "0,00", "0.0"). Free text such as "κατόπιν συνεννόησης" counts as filled.
 */
export function hasValue(v: string | undefined): boolean {
  const t = (v ?? '').trim();
  if (!t) return false;
  return !/^[0.,\s]+$/.test(t);
}

/** Returns the value, or '' when it is blank or zero. */
export function cleanValue(v: string | undefined): string {
  return hasValue(v) ? (v ?? '').trim() : '';
}
