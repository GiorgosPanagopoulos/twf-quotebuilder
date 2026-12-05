import { useRef, useState } from 'react';

interface Props {
  onImagesChange: (files: File[]) => void;
  onExcelChange: (file: File | null) => void;
  imageFiles: File[];
  excelFile: File | null;
}

function DropZone({
  label,
  hint,
  status,
  accept,
  multiple,
  onFiles,
  testId,
}: {
  label: string;
  hint: string;
  status: string | null;
  accept: string;
  multiple?: boolean;
  onFiles: (files: FileList | null) => void;
  testId: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        onFiles(e.dataTransfer.files);
      }}
      className={`flex cursor-pointer flex-col gap-1 rounded-card border border-dashed px-4 py-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        drag ? 'border-accent bg-accent/10' : 'border-border bg-surface-2 hover:border-accent'
      }`}
    >
      <span className="text-sm font-semibold text-text">{label}</span>
      <span className="text-xs text-text-muted">{hint}</span>
      {status && <span className="mt-1 truncate text-xs font-medium text-success">✓ {status}</span>}
      <input
        ref={inputRef}
        data-testid={testId}
        type="file"
        multiple={multiple}
        accept={accept}
        className="hidden"
        onChange={(e) => {
          onFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

export function FileUpload({ onImagesChange, onExcelChange, imageFiles, excelFile }: Props) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <DropZone
        testId="images-input"
        label="Εικόνες (JPEG)"
        hint="<ΣΕΙΡΑ>.jpg και <ΣΕΙΡΑ>-inside.jpg · drag & drop ή κλικ"
        status={imageFiles.length > 0 ? `${imageFiles.length} εικόνες` : null}
        accept="image/*"
        multiple
        onFiles={(files) => {
          if (!files) return;
          onImagesChange(Array.from(files).filter((f) => f.type.startsWith('image/')));
        }}
      />
      <DropZone
        testId="excel-input"
        label="Τιμοκατάλογος Excel"
        hint=".xlsx · drag & drop ή κλικ"
        status={excelFile ? excelFile.name : null}
        accept=".xlsx,.xls"
        onFiles={(files) => {
          const f = files?.[0];
          if (f && /\.(xlsx|xls)$/i.test(f.name)) onExcelChange(f);
        }}
      />
    </div>
  );
}
