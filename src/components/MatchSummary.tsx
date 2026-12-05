import { useEffect, useRef, useState } from 'react';
import type { MatchedProduct, ProductSelection } from '../types';
import { cleanValue, hasValue } from '../utils/validation';

interface Props {
  products: MatchedProduct[];
  selections: Record<string, ProductSelection>;
  onSelectionChange: (key: string, patch: Partial<ProductSelection>) => void;
  onSelectMany: (keys: string[], selected: boolean) => void;
}

const inputBase = 'w-20 px-2 py-1 text-sm border rounded-md text-right focus:outline-none focus:ring-2';
const inputOk = `${inputBase} border-gray-300 focus:ring-[#1a2744]/30 focus:border-[#1a2744]`;
const inputMissing = `${inputBase} border-red-500 bg-red-50 focus:ring-red-300 focus:border-red-500`;

export function MatchSummary({
  products,
  selections,
  onSelectionChange,
  onSelectMany,
}: Props) {
  const [query, setQuery] = useState('');
  const headerBoxRef = useRef<HTMLInputElement>(null);

  const q = query.trim().toUpperCase();
  const visible = q ? products.filter((p) => p.row.series.toUpperCase().includes(q)) : products;
  const visibleSelectable = visible.filter((p) => p.excelMatched).map((p) => p.key);
  const visibleSelected = visibleSelectable.filter((k) => selections[k]?.selected).length;
  const allVisibleSelected = visibleSelectable.length > 0 && visibleSelected === visibleSelectable.length;
  const someVisibleSelected = visibleSelected > 0 && !allVisibleSelected;

  useEffect(() => {
    if (headerBoxRef.current) headerBoxRef.current.indeterminate = someVisibleSelected;
  }, [someVisibleSelected]);

  if (products.length === 0) return null;

  const matched = products.filter((p) => p.imageMatched && p.excelMatched).length;
  const imgOnly = products.filter((p) => p.imageMatched && !p.excelMatched).length;
  const xlsOnly = products.filter((p) => !p.imageMatched && p.excelMatched).length;
  const totalSelected = products.filter((p) => p.excelMatched && selections[p.key]?.selected).length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-navy font-bold text-lg mb-1">Αποτελέσματα Αντιστοίχισης</h2>
      <div className="flex flex-wrap gap-4 mb-4 text-sm">
        <span className="text-green-600 font-medium">✓ {matched} πλήρη</span>
        {imgOnly > 0 && <span className="text-amber-500 font-medium">⚠ {imgOnly} μόνο εικόνα</span>}
        {xlsOnly > 0 && <span className="text-blue-500 font-medium">📄 {xlsOnly} μόνο Excel</span>}
        <span className="text-[#1a2744] font-semibold ml-auto">Επιλεγμένα: {totalSelected}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-3">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Αναζήτηση σειράς..."
          className="flex-1 min-w-48 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1a2744]/30 focus:border-[#1a2744]"
        />
        <button
          type="button"
          onClick={() => onSelectMany(visibleSelectable, true)}
          disabled={visibleSelectable.length === 0 || allVisibleSelected}
          className="px-3 py-2 text-xs font-semibold rounded-lg border border-[#1a2744] text-[#1a2744] hover:bg-[#1a2744] hover:text-white disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          Επιλογή όλων{q ? ' (φιλτρ.)' : ''}
        </button>
        <button
          type="button"
          onClick={() => onSelectMany(visibleSelectable, false)}
          disabled={visibleSelected === 0}
          className="px-3 py-2 text-xs font-semibold rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          Καμία{q ? ' (φιλτρ.)' : ''}
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-navy text-white">
              <th className="px-3 py-2 w-10 rounded-tl-lg">
                <input
                  ref={headerBoxRef}
                  type="checkbox"
                  aria-label="Επιλογή όλων / καμίας"
                  checked={allVisibleSelected}
                  disabled={visibleSelectable.length === 0}
                  onChange={() => onSelectMany(visibleSelectable, !allVisibleSelected)}
                  className="w-4 h-4 accent-white cursor-pointer"
                />
              </th>
              <th className="px-3 py-2 text-left font-semibold">Σειρά</th>
              <th className="px-3 py-2 text-center font-semibold">Εικόνα</th>
              <th className="px-3 py-2 text-center font-semibold">Excel</th>
              <th className="px-3 py-2 text-left font-semibold">Περιγραφή</th>
              <th className="px-3 py-2 text-right font-semibold">Ποσότητα</th>
              <th className="px-3 py-2 text-right font-semibold rounded-tr-lg">Τιμή €/τεμ</th>
            </tr>
          </thead>
          <tbody>
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-6 text-center text-gray-400">
                  Δεν βρέθηκαν σειρές για «{query}».
                </td>
              </tr>
            )}
            {visible.map((p, i) => {
              const sel = selections[p.key];
              const checked = p.excelMatched && !!sel?.selected;
              const qty = sel?.quantity ?? cleanValue(p.row.quantity);
              const price = sel?.price ?? cleanValue(p.row.price);
              const qtyMissing = !hasValue(qty);
              const priceMissing = !hasValue(price);
              return (
                <tr
                  key={p.key}
                  className={`border-b border-gray-100 ${
                    checked ? 'bg-[#1a2744]/5' : i % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                  }`}
                >
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`Επιλογή ${p.row.series}`}
                      checked={checked}
                      disabled={!p.excelMatched}
                      title={p.excelMatched ? undefined : 'Δεν υπάρχει γραμμή Excel για αυτή την εικόνα'}
                      onChange={(e) => onSelectionChange(p.key, { selected: e.target.checked })}
                      className="w-4 h-4 accent-[#1a2744] cursor-pointer disabled:cursor-not-allowed"
                    />
                  </td>
                  <td className="px-3 py-2 font-medium text-navy">{p.row.series || '—'}</td>
                  <td className="px-3 py-2 text-center">
                    {p.imageMatched ? (
                      <span className="text-green-500 font-bold">✓</span>
                    ) : (
                      <span className="text-red-400">✗</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {p.excelMatched ? (
                      <span className="text-green-500 font-bold">✓</span>
                    ) : (
                      <span className="text-red-400">✗</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-gray-600 truncate max-w-xs">
                    {p.row.description || '—'}
                  </td>
                  <td className="px-3 py-1 text-right">
                    {checked ? (
                      <input
                        type="text"
                        inputMode="numeric"
                        aria-label={`Ποσότητα ${p.row.series}`}
                        value={qty}
                        aria-invalid={qtyMissing}
                        title={qtyMissing ? 'Απαιτείται ποσότητα' : undefined}
                        onChange={(e) => onSelectionChange(p.key, { quantity: e.target.value })}
                        className={qtyMissing ? inputMissing : inputOk}
                      />
                    ) : (
                      <span className="text-gray-400">{qty || '—'}</span>
                    )}
                  </td>
                  <td className="px-3 py-1 text-right">
                    {checked ? (
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Τιμή ${p.row.series}`}
                        value={price}
                        aria-invalid={priceMissing}
                        title={priceMissing ? 'Απαιτείται τιμή' : undefined}
                        onChange={(e) => onSelectionChange(p.key, { price: e.target.value })}
                        className={priceMissing ? inputMissing : inputOk}
                      />
                    ) : (
                      <span className="text-gray-400">{price || '—'}</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
