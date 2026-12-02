import React, { useState } from 'react';
import { CheckCircle2, Printer, X } from 'lucide-react';
import { Invoice, StoreSettings } from '../types/optical';
import {
  calculateInvoiceTotals,
  computeLineNetBeforeBillDiscount,
  formatCurrency,
  formatShortDate,
} from '../utils/billing';

interface InvoicePrintModalProps {
  invoice: Invoice;
  settings: StoreSettings;
  onClose: () => void;
  onCollectBalance?: (invoiceId: string, amount: number) => void;
}

export const InvoicePrintModal: React.FC<InvoicePrintModalProps> = ({
  invoice,
  settings,
  onClose,
  onCollectBalance,
}) => {
  const [sheetMode, setSheetMode] = useState<'invoice' | 'lab'>('invoice');
  const totals = calculateInvoiceTotals(
    invoice.items,
    invoice.discountType,
    invoice.discountValue,
    invoice.taxMode,
    invoice.advancePaid
  );

  const sym = settings.currencySymbol;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/55 p-4 md:p-8">
      <div className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Toolbar (hidden on print) */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSheetMode('invoice')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                sheetMode === 'invoice'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tax Invoice
            </button>
            <button
              type="button"
              onClick={() => setSheetMode('lab')}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                sheetMode === 'lab'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Lab Fitting Slip
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            {totals.balanceDue > 0 && onCollectBalance && (
              <button
                type="button"
                onClick={() => onCollectBalance(invoice.id, totals.balanceDue)}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-600 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Balance Paid ({formatCurrency(totals.balanceDue, sym)})
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-800 px-4 py-2 text-xs font-medium text-white hover:bg-sky-900 transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div id="ikart-print-sheet" className="p-7 md:p-10 text-slate-900">
          {sheetMode === 'invoice' ? (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    {settings.businessName}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">{settings.tagline}</p>
                  <p className="mt-2 text-xs text-slate-600 max-w-sm leading-relaxed">
                    {settings.address}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Phone: {settings.phone} · {settings.email}
                  </p>
                  {settings.gstin && (
                    <p className="mt-1 font-mono text-xs text-slate-700">
                      GSTIN: {settings.gstin}
                    </p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Tax Invoice
                  </p>
                  <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900">
                    {invoice.invoiceNumber}
                  </p>
                  <div className="mt-2 space-y-1 text-xs text-slate-600 tabular-nums">
                    <p>Issued: {formatShortDate(invoice.createdAt)}</p>
                    <p>Est. Delivery: {formatShortDate(invoice.deliveryDate)}</p>
                    <p>
                      Payment: <span className="font-medium text-slate-800">{totals.paymentStatus}</span> ({invoice.paymentMethod})
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4 text-xs">
                <div>
                  <p className="font-medium text-slate-500">Billed To</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {invoice.customerName}
                  </p>
                  <p className="mt-0.5 font-mono tabular-nums text-slate-600">
                    {invoice.customerPhone}
                    {invoice.customerEmail ? ` · ${invoice.customerEmail}` : ''}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-slate-500">Order &amp; Lab Status</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {invoice.labStatus}
                  </p>
                </div>
              </div>

              {/* Optical Prescription Block if present */}
              {invoice.prescription && (
                <div>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Optical Prescription ({invoice.prescription.lensType})
                    </span>
                    <span className="text-slate-600 tabular-nums">
                      PD: {invoice.prescription.pdTotal || '—'} mm · Optometrist:{' '}
                      {invoice.prescription.optometrist || 'In-house'}
                    </span>
                  </div>
                  <table className="w-full border border-slate-200 text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <th className="px-3 py-1.5 font-medium">Eye</th>
                        <th className="px-3 py-1.5 font-medium">SPH</th>
                        <th className="px-3 py-1.5 font-medium">CYL</th>
                        <th className="px-3 py-1.5 font-medium">AXIS</th>
                        <th className="px-3 py-1.5 font-medium">ADD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      <tr>
                        <td className="px-3 py-1.5 font-sans font-semibold text-slate-800">
                          OD (Right)
                        </td>
                        <td className="px-3 py-1.5">{invoice.prescription.od.sph || '0.00'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.od.cyl || '0.00'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.od.axis || '—'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.od.add || '—'}</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-1.5 font-sans font-semibold text-slate-800">
                          OS (Left)
                        </td>
                        <td className="px-3 py-1.5">{invoice.prescription.os.sph || '0.00'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.os.cyl || '0.00'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.os.axis || '—'}</td>
                        <td className="px-3 py-1.5">{invoice.prescription.os.add || '—'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* Line Items Table */}
              <div>
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 text-slate-600">
                      <th className="py-2 pr-3 font-semibold">Item &amp; Specification</th>
                      <th className="px-2 py-2 text-right font-semibold">Qty</th>
                      <th className="px-2 py-2 text-right font-semibold">Rate</th>
                      <th className="px-2 py-2 text-right font-semibold">Disc</th>
                      <th className="px-2 py-2 text-right font-semibold">GST</th>
                      <th className="py-2 pl-2 text-right font-semibold">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {invoice.items.map((item) => {
                      const net = computeLineNetBeforeBillDiscount(item);
                      return (
                        <tr key={item.id}>
                          <td className="py-2.5 pr-3">
                            <p className="font-medium text-slate-900">{item.name}</p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-mono">{item.sku}</span> · {item.category}
                              {item.details ? ` · ${item.details}` : ''}
                            </p>
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                            {item.quantity}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                            {formatCurrency(item.unitPrice, sym)}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-600">
                            {item.discountPercent > 0 ? `${item.discountPercent}%` : '—'}
                          </td>
                          <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-600">
                            {item.taxRate}%
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono font-medium tabular-nums text-slate-900">
                            {formatCurrency(net, sym)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Totals Summary */}
              <div className="flex flex-wrap justify-between gap-6 border-t border-slate-200 pt-4">
                <div className="max-w-sm space-y-2 text-xs text-slate-600">
                  {invoice.notes && (
                    <div>
                      <p className="font-semibold text-slate-700">Order Notes</p>
                      <p className="mt-0.5">{invoice.notes}</p>
                    </div>
                  )}
                  <div>
                    <p className="font-semibold text-slate-700">Terms &amp; Warranty</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                      {settings.terms}
                    </p>
                  </div>
                </div>

                <div className="w-full max-w-xs space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between text-slate-600">
                    <span>Taxable Value ({invoice.taxMode === 'inclusive' ? 'Incl.' : 'Excl.'} Tax)</span>
                    <span className="font-mono">{formatCurrency(totals.taxableValue, sym)}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST + SGST</span>
                    <span className="font-mono">
                      {formatCurrency(totals.cgstAmount, sym)} + {formatCurrency(totals.sgstAmount, sym)}
                    </span>
                  </div>
                  {totals.billDiscountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700">
                      <span>Bill Discount</span>
                      <span className="font-mono">-{formatCurrency(totals.billDiscountAmount, sym)}</span>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                    <span>Grand Total</span>
                    <span className="font-mono">{formatCurrency(totals.grandTotal, sym)}</span>
                  </div>
                  <div className="flex justify-between text-slate-700">
                    <span>Advance / Paid</span>
                    <span className="font-mono">{formatCurrency(totals.advancePaid, sym)}</span>
                  </div>
                  <div
                    className={`flex justify-between border-t border-slate-200 pt-1.5 text-sm font-semibold ${
                      totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    <span>Balance Due</span>
                    <span className="font-mono">{formatCurrency(totals.balanceDue, sym)}</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Lab Fitting Job Card */
            <div className="space-y-6">
              <div className="flex items-start justify-between border-b border-slate-300 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Optical Lab Work Order
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                    {settings.businessName} — Edging &amp; Fitting Slip
                  </h2>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <p className="text-lg font-bold text-slate-900">{invoice.invoiceNumber}</p>
                  <p className="text-xs text-slate-600">
                    Due: {formatShortDate(invoice.deliveryDate)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-4 text-xs">
                <div>
                  <p className="text-slate-500">Patient</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {invoice.customerName}
                  </p>
                  <p className="font-mono text-slate-600">{invoice.customerPhone}</p>
                </div>
                <div>
                  <p className="text-slate-500">Order Status</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {invoice.labStatus}
                  </p>
                </div>
              </div>

              {invoice.prescription ? (
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-900">
                      Lens Design: {invoice.prescription.lensType}
                    </span>
                    <span className="font-mono font-semibold text-slate-900">
                      PD: {invoice.prescription.pdTotal || '—'} mm
                    </span>
                  </div>
                  <table className="w-full border border-slate-300 text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-300 bg-slate-100 text-xs font-semibold text-slate-700">
                        <th className="px-3 py-2">Eye</th>
                        <th className="px-3 py-2">SPH</th>
                        <th className="px-3 py-2">CYL</th>
                        <th className="px-3 py-2">AXIS</th>
                        <th className="px-3 py-2">ADD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
                      <tr>
                        <td className="px-3 py-2.5 font-sans font-bold">OD (R)</td>
                        <td className="px-3 py-2.5">{invoice.prescription.od.sph || '0.00'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.od.cyl || '0.00'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.od.axis || '—'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.od.add || '—'}</td>
                      </tr>
                      <tr>
                        <td className="px-3 py-2.5 font-sans font-bold">OS (L)</td>
                        <td className="px-3 py-2.5">{invoice.prescription.os.sph || '0.00'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.os.cyl || '0.00'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.os.axis || '—'}</td>
                        <td className="px-3 py-2.5">{invoice.prescription.os.add || '—'}</td>
                      </tr>
                    </tbody>
                  </table>
                  {invoice.prescription.notes && (
                    <p className="text-xs text-slate-700">
                      Optometrist Notes: {invoice.prescription.notes}
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                  No prescription attached to this order (non-Rx eyewear / accessories).
                </p>
              )}

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-800">
                  Frame &amp; Lens Components
                </p>
                <ul className="divide-y divide-slate-200 border-y border-slate-200 text-xs">
                  {invoice.items.map((item) => (
                    <li key={item.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <span className="font-semibold text-slate-900">{item.name}</span>
                        <span className="ml-2 font-mono text-slate-500">[{item.sku}]</span>
                        {item.details && (
                          <p className="text-[11px] text-slate-600">{item.details}</p>
                        )}
                      </div>
                      <span className="font-mono font-semibold tabular-nums">
                        Qty: {item.quantity}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {invoice.notes && (
                <div className="border-t border-slate-200 pt-3 text-xs text-slate-700">
                  <span className="font-semibold">Lab Instructions: </span>
                  {invoice.notes}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
