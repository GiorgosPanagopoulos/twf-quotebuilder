import type { RecipientInfo } from '../types';

interface Props {
  info: RecipientInfo;
  onChange: (info: RecipientInfo) => void;
}

function Field({
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-navy uppercase tracking-wide">{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-navy bg-white"
      />
    </div>
  );
}

export function RecipientForm({ info, onChange }: Props) {
  function set(key: keyof RecipientInfo, value: string) {
    onChange({ ...info, [key]: value });
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-navy font-bold text-lg mb-5">Στοιχεία Παραλήπτη</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Field
          label="Προς (εταιρεία)"
          value={info.company}
          onChange={(v) => set('company', v)}
          placeholder="Επωνυμία εταιρείας"
        />
        <Field
          label="Υπ' όψη"
          value={info.contact}
          onChange={(v) => set('contact', v)}
          placeholder="Ονοματεπώνυμο"
        />
        <Field
          label="Αριθ. Προσφοράς"
          value={info.quoteNumber}
          onChange={(v) => set('quoteNumber', v)}
          placeholder="π.χ. 2024-001"
        />
        <Field
          label="Ημερομηνία"
          type="date"
          value={info.date}
          onChange={(v) => set('date', v)}
        />
        <Field
          label="Επιθυμητή ποσότητα (τεμ.)"
          value={info.quantity}
          onChange={(v) => set('quantity', v)}
          placeholder="π.χ. 500"
        />
        <Field
          label="Δεσμευτική ημ/νία παράδοσης"
          type="date"
          value={info.deliveryDeadline}
          onChange={(v) => set('deliveryDeadline', v)}
        />
        <div className="sm:col-span-2 lg:col-span-3">
          <Field
            label="Deadline ανάθεσης / προκαταβολής / αρχείων"
            type="date"
            value={info.assignmentDeadline}
            onChange={(v) => set('assignmentDeadline', v)}
          />
        </div>
      </div>
    </div>
  );
}
