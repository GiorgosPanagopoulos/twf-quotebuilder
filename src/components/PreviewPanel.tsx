import type { MatchedProduct, RecipientInfo } from '../types';
import { formatDate } from '../utils/formatDate';

interface Props {
  products: MatchedProduct[];
  recipient: RecipientInfo;
}

export function PreviewPanel({ products, recipient }: Props) {
  const matched = products.filter((p) => p.excelMatched);
  if (matched.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-navy font-bold text-lg mb-5">Προεπισκόπηση Πρότασης</h2>

      {/* Mini header preview */}
      <div className="border border-navy rounded-xl p-4 mb-5 bg-[#f8f9fc]">
        <div className="flex justify-between items-start mb-2">
          <span className="font-bold text-navy text-base">The Writing Fields</span>
          <div className="text-right text-xs text-gray-600">
            <div>Αθήνα, {formatDate(recipient.date) || '—'}</div>
            <div>Αριθ. Προσφ.: {recipient.quoteNumber || '—'}</div>
          </div>
        </div>
        <div className="text-xs text-gray-600 mb-1">
          <strong>Προς:</strong> {recipient.company || '—'}
        </div>
        <div className="text-xs text-gray-600">
          <strong>Υπ' όψη:</strong> {recipient.contact || '—'}
        </div>
      </div>

      {/* Product cards */}
      <div className="space-y-4 max-h-150 overflow-y-auto pr-1">
        {matched.map((p, i) => (
          <div
            key={i}
            className="flex gap-4 border border-gray-200 rounded-xl p-4 bg-white hover:shadow-md transition-shadow"
          >
            {/* Thumbnail */}
            <div className="shrink-0 w-24 h-24 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-100 overflow-hidden">
              {p.imageDataUrl ? (
                <img
                  src={p.imageDataUrl}
                  alt={p.row.series}
                  className="object-contain w-full h-full"
                />
              ) : (
                <div className="text-2xl text-gray-300">📷</div>
              )}
            </div>
            {p.insideImageDataUrl && (
              <div className="shrink-0 w-24 h-24 flex items-center justify-center bg-gray-50 rounded-lg border border-gray-100 overflow-hidden">
                <img
                  src={p.insideImageDataUrl}
                  alt={`${p.row.series} (εσωτερικό)`}
                  className="object-contain w-full h-full"
                />
              </div>
            )}

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold bg-navy text-white rounded-full w-5 h-5 flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <span className="font-bold text-navy text-sm truncate">{p.row.series}</span>
              </div>
              <p className="text-xs text-gray-600 mb-1 line-clamp-2">{p.row.description}</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-xs">
                {p.row.binding && (
                  <span className="text-gray-500">
                    <strong>Βιβλιοδεσία:</strong> {p.row.binding}
                  </span>
                )}
                {p.row.interiorType && (
                  <span className="text-gray-500">
                    <strong>Εσωτερικό:</strong> {p.row.interiorType}
                  </span>
                )}
                {p.row.price && (
                  <span className="text-navy font-semibold">
                    Τιμή: {p.row.price} €/τεμ
                  </span>
                )}
                {p.row.quantity && (
                  <span className="text-gray-500">
                    Ποσ.: {p.row.quantity} τεμ.
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
