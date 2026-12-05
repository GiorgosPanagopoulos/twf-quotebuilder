import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import type { MatchedProduct, ProductSelection } from '../types';
import { cleanValue, hasValue } from '../utils/validation';
import { formatEUR, formatPrice, formatQty, lineTotal, parseExcelNumber, parseLocaleNumber } from './numberFormat';

export interface ProductCardsHandle {
  /** Makes the card visible (clearing filters if needed), scrolls to it, flashes it and focuses the first missing field. */
  reveal: (key: string) => void;
}

interface Props {
  products: MatchedProduct[];
  selections: Record<string, ProductSelection>;
  onSelectionChange: (key: string, patch: Partial<ProductSelection>) => void;
  onSelectMany: (keys: string[], selected: boolean) => void;
  ref?: Ref<ProductCardsHandle>;
}

const numInputBase =
  'tabular w-full rounded-control border bg-surface-2 px-2.5 py-1.5 text-right text-sm text-text ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent';

/** Shows Excel defaults in el-GR format; user overrides are shown as typed and reformatted on blur. */
function displayValue(override: string | undefined, excel: string, kind: 'qty' | 'price'): string {
  if (override !== undefined) return override;
  const clean = cleanValue(excel);
  const n = parseExcelNumber(clean);
  if (n === null) return clean;
  return kind === 'qty' ? formatQty(n) : formatPrice(n);
}

function NumField({
  label,
  kind,
  value,
  invalid,
  inputRef,
  onChange,
  onEnter,
}: {
  label: string;
  kind: 'qty' | 'price';
  value: string;
  invalid: boolean;
  inputRef: (el: HTMLInputElement | null) => void;
  onChange: (raw: string) => void;
  onEnter: () => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-medium text-text-muted">{label}</span>
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        value={value}
        aria-invalid={invalid}
        onChange={(e) => onChange(e.target.value)}
        onBlur={(e) => {
          const n = parseLocaleNumber(e.target.value);
          if (n === null) return;
          const formatted = kind === 'qty' ? formatQty(n) : formatPrice(n);
          if (formatted !== e.target.value) onChange(formatted);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            onEnter();
          }
        }}
        className={`${numInputBase} ${invalid ? 'border-danger' : 'border-border focus-visible:border-accent'}`}
      />
    </label>
  );
}

export function ProductCards({ products, selections, onSelectionChange, onSelectMany, ref }: Props) {
  const [query, setQuery] = useState('');
  const [showWithoutImage, setShowWithoutImage] = useState(false);
  const [pendingReveal, setPendingReveal] = useState<{ key: string; n: number } | null>(null);

  const cardRefs = useRef(new Map<string, HTMLElement>());
  const qtyRefs = useRef(new Map<string, HTMLInputElement>());
  const priceRefs = useRef(new Map<string, HTMLInputElement>());

  const excelProducts = products.filter((p) => p.excelMatched);
  const withImage = excelProducts.filter((p) => p.imageMatched);
  const withoutImageCount = excelProducts.length - withImage.length;
  const pool = showWithoutImage ? excelProducts : withImage;
  const q = query.trim().toUpperCase();
  const visible = q ? pool.filter((p) => p.row.series.toUpperCase().includes(q)) : pool;
  const visibleKeys = visible.map((p) => p.key);
  const allVisibleSelected = visible.length > 0 && visible.every((p) => selections[p.key]?.selected);

  useImperativeHandle(ref, () => ({
    reveal: (key: string) => {
      const p = products.find((x) => x.key === key);
      if (!p) return;
      if (!p.imageMatched) setShowWithoutImage(true);
      if (q && !p.row.series.toUpperCase().includes(q)) setQuery('');
      setPendingReveal((prev) => ({ key, n: (prev?.n ?? 0) + 1 }));
    },
  }));

  // Runs after the card is guaranteed to be rendered.
  useEffect(() => {
    if (!pendingReveal) return;
    const { key } = pendingReveal;
    const card = cardRefs.current.get(key);
    if (!card) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('card-attention');
    void card.offsetWidth; // restart the CSS animation
    card.classList.add('card-attention');
    const sel = selections[key];
    const p = products.find((x) => x.key === key);
    const qtyMissing = !hasValue(sel?.quantity ?? cleanValue(p?.row.quantity));
    const target = qtyMissing ? qtyRefs.current.get(key) : priceRefs.current.get(key);
    target?.focus({ preventScroll: true });
    setPendingReveal(null);
  }, [pendingReveal, selections, products]);

  const focusNextCard = (key: string) => {
    const i = visibleKeys.indexOf(key);
    const next = visibleKeys[i + 1];
    if (next) qtyRefs.current.get(next)?.focus();
  };

  if (excelProducts.length === 0) {
    return <p className="m-0 text-sm text-text-muted">Φορτώστε το Excel και τις εικόνες για να εμφανιστούν τα προϊόντα.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Αναζήτηση σειράς…"
          aria-label="Αναζήτηση σειράς"
          className="min-w-40 flex-1 rounded-control border border-border bg-surface-2 px-3 py-1.5 text-sm text-text placeholder:text-text-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
        <button
          type="button"
          onClick={() => onSelectMany(visibleKeys, !allVisibleSelected)}
          disabled={visible.length === 0}
          className="cursor-pointer rounded-control border border-border px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          {allVisibleSelected ? 'Καμία επιλογή' : 'Επιλογή όλων'}
          {q ? ' (φιλτρ.)' : ''}
        </button>
        {withoutImageCount > 0 && (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              checked={showWithoutImage}
              onChange={(e) => setShowWithoutImage(e.target.checked)}
              className="h-3.5 w-3.5 accent-accent"
            />
            Και σειρές χωρίς εικόνα ({withoutImageCount})
          </label>
        )}
      </div>

      {visible.length === 0 && (
        <p className="m-0 py-4 text-center text-sm text-text-muted">
          {q ? `Δεν βρέθηκαν σειρές για «${query}».` : 'Καμία σειρά του Excel δεν έχει εικόνα.'}
        </p>
      )}

      <ul className="m-0 list-none space-y-2.5 p-0">
        {visible.map((p) => {
          const sel = selections[p.key];
          const selected = !!sel?.selected;
          const qtyValue = displayValue(sel?.quantity, p.row.quantity ?? '', 'qty');
          const priceValue = displayValue(sel?.price, p.row.price, 'price');
          const qtyMissing = !hasValue(sel?.quantity ?? cleanValue(p.row.quantity));
          const priceMissing = !hasValue(sel?.price ?? cleanValue(p.row.price));
          const invalid = selected && (qtyMissing || priceMissing);
          const total = lineTotal(
            { override: sel?.quantity, excel: cleanValue(p.row.quantity) },
            { override: sel?.price, excel: cleanValue(p.row.price) }
          );
          const specs = [p.row.binding, p.row.interiorType, p.row.technicalSpecs, p.row.coverPrintType]
            .map((s) => s.trim())
            .filter(Boolean)
            .join(' · ');
          const border = invalid ? 'border-danger' : selected ? 'border-accent' : 'border-border';

          return (
            <li
              key={p.key}
              data-key={p.key}
              data-invalid={invalid || undefined}
              ref={(el) => {
                if (el) cardRefs.current.set(p.key, el);
                else cardRefs.current.delete(p.key);
              }}
              className={`flex items-center gap-3 rounded-card border bg-surface-2/60 p-3 ${border}`}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={(e) => onSelectionChange(p.key, { selected: e.target.checked })}
                  aria-label={`Συμπερίληψη ${p.row.series}`}
                  className="h-4 w-4 shrink-0 cursor-pointer accent-accent"
                />
                <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-control bg-white">
                  {p.imageDataUrl ? (
                    <img src={p.imageDataUrl} alt="" className="h-full w-full object-contain" />
                  ) : (
                    <span className="text-[10px] text-slate-500">χωρίς εικόνα</span>
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-text">{p.row.series}</span>
                  <span className="block truncate text-xs text-text-muted">
                    {specs || 'Χωρίς προδιαγραφές στο Excel'}
                    {p.insideImageDataUrl ? ' · + εσωτερικό' : ''}
                  </span>
                </span>
              </label>

              <div className="grid w-[17rem] shrink-0 grid-cols-[5rem_6rem_1fr] items-end gap-2">
                <NumField
                  label="Ποσότητα"
                  kind="qty"
                  value={qtyValue}
                  invalid={selected && qtyMissing}
                  inputRef={(el) => {
                    if (el) qtyRefs.current.set(p.key, el);
                    else qtyRefs.current.delete(p.key);
                  }}
                  onChange={(raw) => onSelectionChange(p.key, { quantity: raw })}
                  onEnter={() => focusNextCard(p.key)}
                />
                <NumField
                  label="Τιμή (€)"
                  kind="price"
                  value={priceValue}
                  invalid={selected && priceMissing}
                  inputRef={(el) => {
                    if (el) priceRefs.current.set(p.key, el);
                    else priceRefs.current.delete(p.key);
                  }}
                  onChange={(raw) => onSelectionChange(p.key, { price: raw })}
                  onEnter={() => focusNextCard(p.key)}
                />
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[11px] font-medium text-text-muted">Σύνολο</span>
                  <span className={`tabular py-1.5 text-sm font-semibold ${selected ? 'text-text' : 'text-text-muted'}`}>
                    {total === null ? '—' : formatEUR(total)}
                  </span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
