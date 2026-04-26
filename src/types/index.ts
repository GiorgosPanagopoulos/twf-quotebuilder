export interface ProductRow {
  series: string;
  description: string;
  binding: string;
  interiorType: string;
  technicalSpecs: string;
  price: string;
  quantity?: string;
}

export interface MatchedProduct {
  row: ProductRow;
  imageDataUrl: string | null;
  imageMatched: boolean;
  excelMatched: boolean;
}

export interface RecipientInfo {
  company: string;
  contact: string;
  quoteNumber: string;
  date: string;
  quantity: string;
  deliveryDeadline: string;
  assignmentDeadline: string;
}
