import type { MatchedProduct, ProductRow } from '../types';

const INSIDE_SUFFIX = /-INSIDE$/;

function normalizeKey(s: string): string {
  return s.trim().toUpperCase();
}

function fileNameWithoutExt(filename: string): string {
  return filename.replace(/\.[^/.]+$/, '');
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target!.result as string);
    reader.onerror = () => reject(new Error('Cannot read image file'));
    reader.readAsDataURL(file);
  });
}

async function safeDataUrl(file: File | undefined): Promise<string | null> {
  if (!file) return null;
  try {
    return await fileToDataUrl(file);
  } catch {
    return null;
  }
}

/**
 * Two images per series:
 *   "<SERIES>.jpg"        → closed cover
 *   "<SERIES>-inside.jpg" → open interior
 */
export async function matchProductsWithImages(
  products: ProductRow[],
  imageFiles: File[]
): Promise<MatchedProduct[]> {
  const coverMap = new Map<string, File>();
  const insideMap = new Map<string, File>();
  const displayName = new Map<string, string>();

  for (const file of imageFiles) {
    const base = fileNameWithoutExt(file.name).trim();
    const upper = normalizeKey(base);
    if (INSIDE_SUFFIX.test(upper)) {
      const key = upper.replace(INSIDE_SUFFIX, '');
      insideMap.set(key, file);
      if (!displayName.has(key)) displayName.set(key, base.slice(0, base.length - '-inside'.length));
    } else {
      coverMap.set(upper, file);
      displayName.set(upper, base);
    }
  }

  const seen = new Map<string, number>();
  const rowKeys = products.map((row) => {
    const k = normalizeKey(row.series);
    const n = seen.get(k) ?? 0;
    seen.set(k, n + 1);
    return `${k}#${n}`;
  });

  const results: MatchedProduct[] = await Promise.all(
    products.map(async (row, i) => {
      const key = normalizeKey(row.series);
      const coverFile = coverMap.get(key);
      const [imageDataUrl, insideImageDataUrl] = await Promise.all([
        safeDataUrl(coverFile),
        safeDataUrl(insideMap.get(key)),
      ]);
      return {
        key: rowKeys[i],
        row,
        imageDataUrl,
        insideImageDataUrl,
        imageMatched: !!coverFile,
        excelMatched: true,
      };
    })
  );

  // Also include images that have no matching Excel row
  const rowSeries = new Set(products.map((r) => normalizeKey(r.series)));
  const orphanKeys = new Set([...coverMap.keys(), ...insideMap.keys()]);
  for (const key of orphanKeys) {
    if (rowSeries.has(key)) continue;
    const [imageDataUrl, insideImageDataUrl] = await Promise.all([
      safeDataUrl(coverMap.get(key)),
      safeDataUrl(insideMap.get(key)),
    ]);
    results.push({
      key: `IMG:${key}`,
      row: {
        series: displayName.get(key) ?? key,
        description: '',
        binding: '',
        interiorType: '',
        technicalSpecs: '',
        elastic: '',
        bookmark: '',
        coverPrintType: '',
        coverPrintCapability: '',
        price: '',
      },
      imageDataUrl,
      insideImageDataUrl,
      imageMatched: true,
      excelMatched: false,
    });
  }

  return results;
}
