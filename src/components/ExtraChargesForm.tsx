import type { ExtraCharge } from '../types';
import { inputCls } from './Field';

interface Props {
  charges: ExtraCharge[];
  onChange: (charges: ExtraCharge[]) => void;
}


function newCharge(): ExtraCharge {
  return { id: crypto.randomUUID(), description: '', amount: '', quantity: '', unit: '' };
}

export function ExtraChargesForm({ charges, onChange }: Props) {
  function update(id: string, patch: Partial<ExtraCharge>) {
    onChange(charges.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  return (
    <div>
      <p className="m-0 mb-4 text-xs text-text-muted">
        Εμφανίζονται στο PDF μετά τον πίνακα προϊόντων. Αποθηκεύονται αυτόματα σε αυτόν τον browser.
      </p>

      {charges.length > 0 && (
        <div className="mb-4 space-y-2">
          <div className="grid grid-cols-[1fr_6.5rem_6.5rem_8rem_2.25rem] gap-2 text-xs font-medium text-text-muted">
            <span>Περιγραφή</span>
            <span>Ποσό €</span>
            <span>Ποσότητα</span>
            <span>Μονάδα</span>
            <span />
          </div>
          {charges.map((c) => (
            <div key={c.id} className="grid grid-cols-[1fr_6.5rem_6.5rem_8rem_2.25rem] items-center gap-2">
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
                className={`${inputCls} tabular text-right`}
              />
              <input
                aria-label="Ποσότητα (προαιρετικό)"
                inputMode="numeric"
                value={c.quantity}
                onChange={(e) => update(c.id, { quantity: e.target.value })}
                placeholder="Προαιρ."
                className={`${inputCls} tabular text-right`}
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
                className="h-9 w-9 cursor-pointer rounded-control text-text-muted hover:bg-danger/10 hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
          className="cursor-pointer rounded-control border border-accent px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          + Προσθήκη χρέωσης
        </button>
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={charges.length === 0}
          className="cursor-pointer rounded-control border border-border px-4 py-2 text-sm font-semibold text-text-muted hover:bg-surface-2 disabled:pointer-events-none disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          Καθαρισμός
        </button>
      </div>
    </div>
  );
}
