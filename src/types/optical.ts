export type ProductCategory =
  | 'Frames'
  | 'Prescription Lenses'
  | 'Sunglasses'
  | 'Contact Lenses'
  | 'Accessories';

export type LensType =
  | 'Single Vision'
  | 'Progressive'
  | 'Bifocal'
  | 'Zero Power / Blue Cut'
  | 'Reading';

export type LabStatus =
  | 'Order Placed'
  | 'In Lab'
  | 'Ready for Pickup'
  | 'Delivered';

export type PaymentMethod = 'UPI / QR' | 'Card' | 'Cash' | 'Split';

export type TaxMode = 'inclusive' | 'exclusive';

export interface EyeRx {
  sph: string;
  cyl: string;
  axis: string;
  add: string;
}

export interface Prescription {
  id: string;
  date: string;
  optometrist: string;
  lensType: LensType;
  pdTotal: string;
  pdRight?: string;
  pdLeft?: string;
  od: EyeRx;
  os: EyeRx;
  notes?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  age?: string;
  address?: string;
  prescriptions: Prescription[];
  createdAt: string;
}

export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: ProductCategory;
  materialOrType: string;
  colorOrCoating: string;
  size: string;
  price: number;
  taxRate: number;
  stock: number;
  imageUrl?: string;
}

export interface InvoiceLineItem {
  id: string;
  catalogItemId?: string;
  sku: string;
  name: string;
  category: ProductCategory;
  details: string;
  quantity: number;
  unitPrice: number;
  discountPercent: number;
  taxRate: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  createdAt: string;
  deliveryDate: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  prescription?: Prescription;
  items: InvoiceLineItem[];
  discountType: 'percent' | 'flat';
  discountValue: number;
  taxMode: TaxMode;
  advancePaid: number;
  paymentMethod: PaymentMethod;
  labStatus: LabStatus;
  notes: string;
}

export interface StoreSettings {
  businessName: string;
  tagline: string;
  gstin: string;
  phone: string;
  email: string;
  address: string;
  currencySymbol: string;
  invoicePrefix: string;
  nextInvoiceSeq: number;
  defaultTaxMode: TaxMode;
  terms: string;
}

export type AppView =
  | 'pos'
  | 'overview'
  | 'invoices'
  | 'inventory'
  | 'customers'
  | 'settings';
