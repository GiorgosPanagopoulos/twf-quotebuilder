import { useId } from 'react';

export const inputCls =
  'w-full rounded-control border border-border bg-surface-2 px-3 py-2 text-sm text-text placeholder:text-text-muted ' +
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:border-accent';

export function Field({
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
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-text-muted">
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </div>
  );
}
