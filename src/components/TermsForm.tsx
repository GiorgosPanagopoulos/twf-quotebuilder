import type { RecipientInfo } from '../types';
import { Field } from './Field';

interface Props {
  info: RecipientInfo;
  onChange: (info: RecipientInfo) => void;
}

export function TermsForm({ info, onChange }: Props) {
  const set = (key: keyof RecipientInfo, value: string) => onChange({ ...info, [key]: value });

  return (
    <div className="grid grid-cols-2 gap-4">
      <Field
        label="Δεσμευτική ημ/νία παράδοσης"
        type="date"
        value={info.deliveryDeadline}
        onChange={(v) => set('deliveryDeadline', v)}
      />
      <Field
        label="Deadline ανάθεσης / προκαταβολής / αρχείων"
        type="date"
        value={info.assignmentDeadline}
        onChange={(v) => set('assignmentDeadline', v)}
      />
    </div>
  );
}
