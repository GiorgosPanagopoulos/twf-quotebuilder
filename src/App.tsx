import { useState, useRef } from 'react';
import twfLogo from './assets/twf-logo.png';
import { FileUpload } from './components/FileUpload';
import { RecipientForm } from './components/RecipientForm';
import { MatchSummary } from './components/MatchSummary';
import { PreviewPanel } from './components/PreviewPanel';
import { parseExcel } from './utils/excelParser';
import { matchProductsWithImages } from './utils/imageMatcher';
import { generatePDF } from './utils/pdfGenerator';
import type { MatchedProduct, ProductRow, RecipientInfo } from './types';
import './index.css';

function todayISO() {
  return new Date().toISOString().split('T')[0];
}

function nextQuoteNumber() {
  const n = parseInt(localStorage.getItem('twf_quote_counter') || '0', 10) + 1;
  localStorage.setItem('twf_quote_counter', String(n));
  return String(n).padStart(4, '0');
}

export default function App() {
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [products, setProducts] = useState<MatchedProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const excelRowsRef = useRef<ProductRow[]>([]);

  const [recipient, setRecipient] = useState<RecipientInfo>({
    company: '',
    contact: '',
    quoteNumber: nextQuoteNumber(),
    date: todayISO(),
    quantity: '',
    deliveryDeadline: '',
    assignmentDeadline: '',
  });

  async function processFiles(images: File[], excelRows: ProductRow[]) {
    setLoading(true);
    setError(null);
    try {
      const matched = await matchProductsWithImages(excelRows, images);
      setProducts(matched);
    } catch (e) {
      setError((e as Error).message);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }

  async function handleImagesChange(files: File[]) {
    setImageFiles(files);
    await processFiles(files, excelRowsRef.current);
  }

  async function handleExcelChange(file: File | null) {
    setExcelFile(file);
    if (!file) {
      excelRowsRef.current = [];
      await processFiles(imageFiles, []);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await parseExcel(file);
      excelRowsRef.current = rows;
      await processFiles(imageFiles, rows);
    } catch (e) {
      setError((e as Error).message);
      excelRowsRef.current = [];
      setProducts([]);
      setLoading(false);
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      await generatePDF(products, recipient);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }

  const canExport = products.filter((p) => p.excelMatched).length > 0;

  return (
    <div className="min-h-screen bg-[#f5f6fa]">
      <header className="bg-[#1a2744] text-white px-6 py-3 shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center gap-4">
          <img src={twfLogo} alt="The Writing Fields" className="h-10 w-auto" />
          <p className="text-[#a8b8d8] text-xs font-medium tracking-wide m-0 border-l border-[#2d3f6b] pl-4">
            QuoteBuilder — Πρόταση Συνεργασίας
          </p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Step 1: Files */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">1</span>
            <h2 className="text-[#1a2744] font-bold text-lg m-0">Φόρτωση Αρχείων</h2>
          </div>
          <p className="text-gray-400 text-xs mb-4 ml-8">
            Επιλέξτε εικόνες προϊόντων και το αρχείο Excel τιμοκαταλόγου.
          </p>
          <FileUpload
            onImagesChange={handleImagesChange}
            onExcelChange={handleExcelChange}
            imageFiles={imageFiles}
            excelFile={excelFile}
          />
        </section>

        {loading && (
          <div className="text-center text-[#1a2744] font-medium py-4">
            Επεξεργασία αρχείων...
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            <strong>Σφάλμα:</strong> {error}
          </div>
        )}

        {/* Step 2: Match Summary */}
        {products.length > 0 && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">2</span>
              <h2 className="text-[#1a2744] font-bold text-lg m-0">Αντιστοίχιση</h2>
            </div>
            <MatchSummary products={products} />
          </section>
        )}

        {/* Step 3: Recipient Form */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">3</span>
            <h2 className="text-[#1a2744] font-bold text-lg m-0">Στοιχεία Πρότασης</h2>
          </div>
          <RecipientForm info={recipient} onChange={setRecipient} />
        </section>

        {/* Step 4: Preview */}
        {canExport && (
          <section>
            <div className="flex items-center gap-2 mb-3">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#1a2744] text-white text-xs font-bold shrink-0">4</span>
              <h2 className="text-[#1a2744] font-bold text-lg m-0">Προεπισκόπηση</h2>
            </div>
            <PreviewPanel products={products} recipient={recipient} />
          </section>
        )}

        {/* Export */}
        <div className="flex justify-end pb-8">
          <button
            onClick={handleExport}
            disabled={!canExport || exporting}
            className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold text-sm transition-all shadow-md ${
              canExport && !exporting
                ? 'bg-[#1a2744] hover:bg-[#253563] text-white cursor-pointer hover:shadow-lg'
                : 'bg-gray-200 text-gray-400 cursor-not-allowed'
            }`}
          >
            {exporting ? 'Εξαγωγή...' : 'Εξαγωγή Πρότασης (PDF)'}
          </button>
        </div>
      </main>
    </div>
  );
}
