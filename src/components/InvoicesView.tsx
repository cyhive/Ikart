import React, { useMemo, useState } from 'react';
import { CheckCircle2, Download, Printer, Search, Trash2 } from 'lucide-react';
import { Invoice, LabStatus, StoreSettings } from '../types/optical';
import {
  calculateInvoiceTotals,
  exportInvoicesCsv,
  formatCurrency,
  formatShortDate,
} from '../utils/billing';

interface InvoicesViewProps {
  invoices: Invoice[];
  settings: StoreSettings;
  onViewInvoice: (invoice: Invoice) => void;
  onUpdateLabStatus: (invoiceId: string, status: LabStatus) => void;
  onCollectBalance: (invoiceId: string, amount: number) => void;
  onDeleteInvoice: (invoiceId: string) => void;
}

type StatusFilter = 'All' | 'Paid' | 'Partial' | 'In Lab' | 'Ready for Pickup';

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  invoices,
  settings,
  onViewInvoice,
  onUpdateLabStatus,
  onCollectBalance,
  onDeleteInvoice,
}) => {
  const sym = settings.currencySymbol;
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('All');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredInvoices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      const t = calculateInvoiceTotals(
        inv.items,
        inv.discountType,
        inv.discountValue,
        inv.taxMode,
        inv.advancePaid
      );

      if (filter === 'Paid' && t.paymentStatus !== 'Paid') return false;
      if (filter === 'Partial' && t.balanceDue <= 0) return false;
      if (filter === 'In Lab' && inv.labStatus !== 'In Lab') return false;
      if (filter === 'Ready for Pickup' && inv.labStatus !== 'Ready for Pickup')
        return false;

      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.toLowerCase().includes(q) ||
        inv.items.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [invoices, query, filter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(['All', 'Paid', 'Partial', 'In Lab', 'Ready for Pickup'] as StatusFilter[]).map(
            (tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'Partial' ? 'Balance Due' : tab}
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice #, customer, item..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-700 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => exportInvoicesCsv(filteredInvoices)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filteredInvoices.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm font-medium text-slate-700">
              No invoices match your current filter
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search term or create a new optical bill from Billing POS.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                  <th className="px-5 py-3 font-semibold">Invoice #</th>
                  <th className="px-3 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Items &amp; Rx</th>
                  <th className="px-3 py-3 font-semibold">Lab Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Balance</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredInvoices.map((inv) => {
                  const t = calculateInvoiceTotals(
                    inv.items,
                    inv.discountType,
                    inv.discountValue,
                    inv.taxMode,
                    inv.advancePaid
                  );
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-600">
                        <p>{formatShortDate(inv.createdAt)}</p>
                        <p className="text-[11px] text-slate-400">
                          Due {formatShortDate(inv.deliveryDate)}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-900">{inv.customerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {inv.customerPhone}
                        </p>
                      </td>
                      <td className="px-3 py-3 max-w-[240px]">
                        <p className="truncate text-slate-800">
                          {inv.items.map((i) => i.name).join(', ')}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {inv.items.reduce((acc, i) => acc + i.quantity, 0)} pcs ·{' '}
                          {inv.prescription
                            ? `${inv.prescription.lensType} Rx`
                            : 'Non-Rx'}
                        </p>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={inv.labStatus}
                          onChange={(e) =>
                            onUpdateLabStatus(inv.id, e.target.value as LabStatus)
                          }
                          className="h-8 rounded border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 focus:border-sky-700 focus:outline-none"
                        >
                          <option value="Order Placed">Order Placed</option>
                          <option value="In Lab">In Lab</option>
                          <option value="Ready for Pickup">Ready for Pickup</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-medium tabular-nums text-slate-900">
                        {formatCurrency(t.grandTotal, sym)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-semibold tabular-nums ${
                          t.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {t.balanceDue > 0
                          ? formatCurrency(t.balanceDue, sym)
                          : `Paid (${inv.paymentMethod})`}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {t.balanceDue > 0 && (
                            <button
                              type="button"
                              onClick={() => onCollectBalance(inv.id, t.balanceDue)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-emerald-600 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              Settle
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onViewInvoice(inv)}
                            className="inline-flex items-center gap-1 whitespace-nowrap rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Printer className="h-3 w-3" />
                            View
                          </button>
                          {confirmDeleteId === inv.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteInvoice(inv.id);
                                setConfirmDeleteId(null);
                              }}
                              className="whitespace-nowrap rounded bg-rose-600 px-2 py-1 text-[11px] font-medium text-white hover:bg-rose-700"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv.id)}
                              aria-label={`Delete ${inv.invoiceNumber}`}
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
