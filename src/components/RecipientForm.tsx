import type { RecipientInfo } from '../types';
import { Field } from './Field';
import { DEFAULT_SIGNER } from '../utils/twfStaticText';

interface Props {
  info: RecipientInfo;
  onChange: (info: RecipientInfo) => void;
}

/** Recipient fields. The quote number lives in the header, the dates in «Όροι». */
export function RecipientForm({ info, onChange }: Props) {
  const set = (key: keyof RecipientInfo, value: string) => onChange({ ...info, [key]: value });

  return (
    <div className="grid grid-cols-2 gap-4">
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
      <Field label="Ημερομηνία" type="date" value={info.date} onChange={(v) => set('date', v)} />
      <Field
        label="Υπογράφει (TWF)"
        value={info.signer}
        onChange={(v) => set('signer', v)}
        placeholder={DEFAULT_SIGNER}
      />
    </div>
  );
}
