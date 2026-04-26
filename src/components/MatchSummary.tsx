import type { MatchedProduct } from '../types';

interface Props {
  products: MatchedProduct[];
}

export function MatchSummary({ products }: Props) {
  if (products.length === 0) return null;

  const matched = products.filter((p) => p.imageMatched && p.excelMatched).length;
  const imgOnly = products.filter((p) => p.imageMatched && !p.excelMatched).length;
  const xlsOnly = products.filter((p) => !p.imageMatched && p.excelMatched).length;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-navy font-bold text-lg mb-1">Αποτελέσματα Αντιστοίχισης</h2>
      <div className="flex gap-4 mb-4 text-sm">
        <span className="text-green-600 font-medium">✓ {matched} πλήρη</span>
        {imgOnly > 0 && <span className="text-amber-500 font-medium">⚠ {imgOnly} μόνο εικόνα</span>}
        {xlsOnly > 0 && <span className="text-blue-500 font-medium">📄 {xlsOnly} μόνο Excel</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="bg-navy text-white">
              <th className="px-3 py-2 text-left font-semibold rounded-tl-lg">Σειρά</th>
              <th className="px-3 py-2 text-center font-semibold">Εικόνα</th>
              <th className="px-3 py-2 text-center font-semibold">Excel</th>
              <th className="px-3 py-2 text-left font-semibold rounded-tr-lg">Περιγραφή</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p, i) => (
              <tr
                key={i}
                className={`border-b border-gray-100 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
              >
                <td className="px-3 py-2 font-medium text-navy">{p.row.series || '—'}</td>
                <td className="px-3 py-2 text-center">
                  {p.imageMatched ? (
                    <span className="text-green-500 font-bold">✓</span>
                  ) : (
                    <span className="text-red-400">✗</span>
                  )}
                </td>
                <td className="px-3 py-2 text-center">
                  {p.excelMatched ? (
                    <span className="text-green-500 font-bold">✓</span>
                  ) : (
                    <span className="text-red-400">✗</span>
                  )}
                </td>
                <td className="px-3 py-2 text-gray-600 truncate max-w-xs">
                  {p.row.description || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
