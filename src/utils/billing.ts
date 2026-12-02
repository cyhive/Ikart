import { CatalogItem, Invoice, InvoiceLineItem, TaxMode } from '../types/optical';

export interface InvoiceTotals {
  grossItemsTotal: number;
  itemDiscountsTotal: number;
  afterItemDiscountTotal: number;
  billDiscountAmount: number;
  taxableValue: number;
  totalTaxAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  grandTotal: number;
  advancePaid: number;
  balanceDue: number;
  paymentStatus: 'Paid' | 'Partial' | 'Unpaid';
}

export function computeLineNetBeforeBillDiscount(item: InvoiceLineItem): number {
  const gross = item.quantity * item.unitPrice;
  const disc = gross * (Math.min(100, Math.max(0, item.discountPercent)) / 100);
  return Math.max(0, gross - disc);
}

export function calculateInvoiceTotals(
  items: InvoiceLineItem[],
  discountType: 'percent' | 'flat',
  discountValue: number,
  taxMode: TaxMode,
  advancePaid: number
): InvoiceTotals {
  let grossItemsTotal = 0;
  let itemDiscountsTotal = 0;
  let afterItemDiscountTotal = 0;

  for (const item of items) {
    const gross = item.quantity * item.unitPrice;
    const itemDisc = gross * (Math.min(100, Math.max(0, item.discountPercent)) / 100);
    grossItemsTotal += gross;
    itemDiscountsTotal += itemDisc;
    afterItemDiscountTotal += Math.max(0, gross - itemDisc);
  }

  let billDiscountAmount = 0;
  if (afterItemDiscountTotal > 0 && discountValue > 0) {
    if (discountType === 'percent') {
      billDiscountAmount = afterItemDiscountTotal * (Math.min(100, discountValue) / 100);
    } else {
      billDiscountAmount = Math.min(afterItemDiscountTotal, discountValue);
    }
  }

  const ratioAfterBillDiscount =
    afterItemDiscountTotal > 0
      ? (afterItemDiscountTotal - billDiscountAmount) / afterItemDiscountTotal
      : 0;

  let taxableValue = 0;
  let totalTaxAmount = 0;

  for (const item of items) {
    const lineNet = computeLineNetBeforeBillDiscount(item) * ratioAfterBillDiscount;
    const rate = Math.max(0, item.taxRate) / 100;
    if (taxMode === 'inclusive') {
      const base = lineNet / (1 + rate);
      taxableValue += base;
      totalTaxAmount += lineNet - base;
    } else {
      taxableValue += lineNet;
      totalTaxAmount += lineNet * rate;
    }
  }

  const grandTotal =
    taxMode === 'inclusive'
      ? Math.max(0, afterItemDiscountTotal - billDiscountAmount)
      : Math.max(0, taxableValue + totalTaxAmount);

  const roundedGrandTotal = Math.round(grandTotal * 100) / 100;
  const clampedAdvance = Math.min(roundedGrandTotal, Math.max(0, advancePaid));
  const balanceDue = Math.max(0, Math.round((roundedGrandTotal - clampedAdvance) * 100) / 100);

  let paymentStatus: 'Paid' | 'Partial' | 'Unpaid' = 'Unpaid';
  if (roundedGrandTotal > 0 && balanceDue <= 0.01) {
    paymentStatus = 'Paid';
  } else if (clampedAdvance > 0) {
    paymentStatus = 'Partial';
  } else if (roundedGrandTotal === 0 && items.length > 0) {
    paymentStatus = 'Paid';
  }

  return {
    grossItemsTotal: round2(grossItemsTotal),
    itemDiscountsTotal: round2(itemDiscountsTotal),
    afterItemDiscountTotal: round2(afterItemDiscountTotal),
    billDiscountAmount: round2(billDiscountAmount),
    taxableValue: round2(taxableValue),
    totalTaxAmount: round2(totalTaxAmount),
    cgstAmount: round2(totalTaxAmount / 2),
    sgstAmount: round2(totalTaxAmount / 2),
    grandTotal: roundedGrandTotal,
    advancePaid: round2(clampedAdvance),
    balanceDue,
    paymentStatus,
  };
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function formatCurrency(amount: number, symbol: string): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
}

export function formatShortDate(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportInvoicesCsv(invoices: Invoice[]) {
  const headers = [
    'Invoice Number',
    'Date',
    'Delivery Date',
    'Customer Name',
    'Customer Phone',
    'Items Count',
    'Grand Total',
    'Advance Paid',
    'Balance Due',
    'Payment Status',
    'Payment Method',
    'Lab Status',
  ];
  const rows = invoices.map((inv) => {
    const t = calculateInvoiceTotals(
      inv.items,
      inv.discountType,
      inv.discountValue,
      inv.taxMode,
      inv.advancePaid
    );
    return [
      inv.invoiceNumber,
      formatShortDate(inv.createdAt),
      formatShortDate(inv.deliveryDate),
      inv.customerName,
      inv.customerPhone,
      inv.items.reduce((acc, i) => acc + i.quantity, 0),
      t.grandTotal.toFixed(2),
      t.advancePaid.toFixed(2),
      t.balanceDue.toFixed(2),
      t.paymentStatus,
      inv.paymentMethod,
      inv.labStatus,
    ];
  });
  downloadCsv(`ikart-invoices-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}

export function exportInventoryCsv(items: CatalogItem[]) {
  const headers = [
    'SKU',
    'Item Name',
    'Brand',
    'Category',
    'Material / Type',
    'Color / Coating',
    'Size / Spec',
    'Unit Price',
    'GST %',
    'Stock',
  ];
  const rows = items.map((item) => [
    item.sku,
    item.name,
    item.brand,
    item.category,
    item.materialOrType,
    item.colorOrCoating,
    item.size,
    item.price.toFixed(2),
    item.taxRate,
    item.stock,
  ]);
  downloadCsv(`ikart-inventory-${new Date().toISOString().slice(0, 10)}.csv`, headers, rows);
}
