import { useRef, useState } from 'react';

interface Props {
  onImagesChange: (files: File[]) => void;
  onExcelChange: (file: File | null) => void;
  imageFiles: File[];
  excelFile: File | null;
}

export function FileUpload({ onImagesChange, onExcelChange, imageFiles, excelFile }: Props) {
  const imgInputRef = useRef<HTMLInputElement>(null);
  const xlsInputRef = useRef<HTMLInputElement>(null);
  const [imgDrag, setImgDrag] = useState(false);
  const [xlsDrag, setXlsDrag] = useState(false);

  function handleImages(files: FileList | null) {
    if (!files) return;
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    onImagesChange(arr);
  }

  function handleExcel(files: FileList | null) {
    if (!files || files.length === 0) return;
    const f = files[0];
    if (f.name.match(/\.(xlsx|xls)$/i)) {
      onExcelChange(f);
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Image Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          imgDrag ? 'border-navy bg-navy-lighter' : 'border-gray-300 bg-white hover:border-navy'
        }`}
        onClick={() => imgInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setImgDrag(true); }}
        onDragLeave={() => setImgDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setImgDrag(false);
          handleImages(e.dataTransfer.files);
        }}
      >
        <div className="text-4xl mb-2">🖼️</div>
        <p className="font-semibold text-navy text-sm">Εικόνες Προϊόντων (JPEG/PNG)</p>
        <p className="text-gray-400 text-xs mt-1">Drag & drop ή κλικ για επιλογή</p>
        {imageFiles.length > 0 && (
          <p className="mt-2 text-xs font-medium text-green-600">
            ✓ {imageFiles.length} εικόνες επιλέχθηκαν
          </p>
        )}
        <input
          ref={imgInputRef}
          type="file"
          multiple
          accept="image/*"
          className="hidden"
          onChange={(e) => handleImages(e.target.files)}
        />
      </div>

      {/* Excel Drop Zone */}
      <div
        className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${
          xlsDrag ? 'border-navy bg-navy-lighter' : 'border-gray-300 bg-white hover:border-navy'
        }`}
        onClick={() => xlsInputRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setXlsDrag(true); }}
        onDragLeave={() => setXlsDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setXlsDrag(false);
          handleExcel(e.dataTransfer.files);
        }}
      >
        <div className="text-4xl mb-2">📊</div>
        <p className="font-semibold text-navy text-sm">Αρχείο Excel (.xlsx)</p>
        <p className="text-gray-400 text-xs mt-1">Drag & drop ή κλικ για επιλογή</p>
        {excelFile && (
          <p className="mt-2 text-xs font-medium text-green-600">
            ✓ {excelFile.name}
          </p>
        )}
        <input
          ref={xlsInputRef}
          type="file"
          accept=".xlsx,.xls"
          className="hidden"
          onChange={(e) => handleExcel(e.target.files)}
        />
      </div>
    </div>
  );
}
