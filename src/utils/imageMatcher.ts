import type { MatchedProduct, ProductRow } from '../types';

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

export async function matchProductsWithImages(
  products: ProductRow[],
  imageFiles: File[]
): Promise<MatchedProduct[]> {
  const imageMap = new Map<string, File>();
  for (const file of imageFiles) {
    const key = normalizeKey(fileNameWithoutExt(file.name));
    imageMap.set(key, file);
  }

  const results: MatchedProduct[] = await Promise.all(
    products.map(async (row) => {
      const key = normalizeKey(row.series);
      const imageFile = imageMap.get(key);
      let imageDataUrl: string | null = null;

      if (imageFile) {
        try {
          imageDataUrl = await fileToDataUrl(imageFile);
        } catch {
          imageDataUrl = null;
        }
      }

      return {
        row,
        imageDataUrl,
        imageMatched: !!imageFile,
        excelMatched: true,
      };
    })
  );

  // Also include images that have no matching Excel row
  for (const [key, file] of imageMap.entries()) {
    const alreadyMatched = results.some(
      (r) => normalizeKey(r.row.series) === key
    );
    if (!alreadyMatched) {
      let imageDataUrl: string | null = null;
      try {
        imageDataUrl = await fileToDataUrl(file);
      } catch {
        imageDataUrl = null;
      }
      results.push({
        row: {
          series: fileNameWithoutExt(file.name),
          description: '',
          binding: '',
          interiorType: '',
          technicalSpecs: '',
          price: '',
        },
        imageDataUrl,
        imageMatched: true,
        excelMatched: false,
      });
    }
  }

  return results;
}
