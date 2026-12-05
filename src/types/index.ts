export interface ProductRow {
  series: string; // Σειρά
  description: string; // Περιγραφή
  binding: string; // Βιβλιοδεσία
  interiorType: string; // Τύπος Εσωτερικού
  technicalSpecs: string; // Τεχνικά Χαρακτηριστικά
  elastic: string; // Λάστιχο
  bookmark: string; // Σελιδοδείκτης
  coverPrintType: string; // Είδος εκτύπωσης εξωφύλλου
  coverPrintCapability: string; // Δυνατότητα εκτύπωσης εξωφύλλου
  price: string; // Τιμή
  quantity?: string; // Ποσότητα
}

/** Optional extra charge line shown in the PDF after the products table. */
export interface ExtraCharge {
  id: string;
  description: string;
  amount: string; // €
  quantity: string; // optional
  unit: string; // e.g. "ανά τεμάχιο", "εφάπαξ"
}

export interface MatchedProduct {
  /** Stable id: normalized series + occurrence index (survives re-matching). */
  key: string;
  row: ProductRow;
  /** Closed cover image: <SERIES>.jpg */
  imageDataUrl: string | null;
  /** Open interior image: <SERIES>-inside.jpg */
  insideImageDataUrl: string | null;
  imageMatched: boolean;
  excelMatched: boolean;
}

/** Per-product user choices in the match table. Undefined override = use default. */
export interface ProductSelection {
  selected: boolean;
  quantity?: string;
  price?: string;
}

export interface RecipientInfo {
  company: string;
  contact: string;
  quoteNumber: string;
  date: string;
  deliveryDeadline: string;
  assignmentDeadline: string;
  /** Person signing the quote for TWF. */
  signer: string;
}
