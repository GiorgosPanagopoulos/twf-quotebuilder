import type { ExtraCharge } from '../types';

interface Props {
  charges: ExtraCharge[];
  onChange: (charges: ExtraCharge[]) => void;
}

const inputCls =
  'border border-gray-200 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-navy bg-white w-full';

function newCharge(): ExtraCharge {
  return { id: crypto.randomUUID(), description: '', amount: '', quantity: '', unit: '' };
}

export function ExtraChargesForm({ charges, onChange }: Props) {
  function update(id: string, patch: Partial<ExtraCharge>) {
    onChange(charges.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <div className="flex items-center justify-between gap-4 mb-1">
        <h2 className="text-navy font-bold text-lg m-0">Επιπλέον χρεώσεις</h2>
        <span className="text-xs text-gray-400">Προαιρετικό</span>
      </div>
      <p className="text-gray-400 text-xs mb-4">
        Εμφανίζονται στο PDF μετά τον πίνακα προϊόντων. Αποθηκεύονται αυτόματα σε αυτόν τον browser.
      </p>

      {charges.length > 0 && (
        <div className="space-y-2 mb-4">
          <div className="hidden sm:grid grid-cols-[1fr_7rem_7rem_9rem_2.5rem] gap-2 text-xs font-semibold text-navy uppercase tracking-wide">
            <span>Περιγραφή</span>
            <span>Ποσό €</span>
            <span>Ποσότητα</span>
            <span>Μονάδα</span>
            <span />
          </div>
          {charges.map((c) => (
            <div key={c.id} className="grid grid-cols-1 sm:grid-cols-[1fr_7rem_7rem_9rem_2.5rem] gap-2 items-center">
              <input
                aria-label="Περιγραφή χρέωσης"
                value={c.description}
                onChange={(e) => update(c.id, { description: e.target.value })}
                placeholder="π.χ. Κατασκευή κλισέ"
                className={inputCls}
              />
              <input
                aria-label="Ποσό σε €"
                inputMode="decimal"
                value={c.amount}
                onChange={(e) => update(c.id, { amount: e.target.value })}
                placeholder="0,00"
                className={`${inputCls} text-right`}
              />
              <input
                aria-label="Ποσότητα (προαιρετικό)"
                inputMode="numeric"
                value={c.quantity}
                onChange={(e) => update(c.id, { quantity: e.target.value })}
                placeholder="Προαιρετικό"
                className={`${inputCls} text-right`}
              />
              <input
                aria-label="Μονάδα"
                value={c.unit}
                onChange={(e) => update(c.id, { unit: e.target.value })}
                placeholder="π.χ. εφάπαξ"
                className={inputCls}
              />
              <button
                type="button"
                onClick={() => onChange(charges.filter((x) => x.id !== c.id))}
                aria-label="Διαγραφή γραμμής"
                title="Διαγραφή γραμμής"
                className="h-9 w-9 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => onChange([...charges, newCharge()])}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1a2744] hover:bg-[#253563] text-white cursor-pointer"
        >
          + Προσθήκη χρέωσης
        </button>
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={charges.length === 0}
          className="px-4 py-2 text-xs font-semibold rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
        >
          Καθαρισμός
        </button>
      </div>
    </div>
  );
}
