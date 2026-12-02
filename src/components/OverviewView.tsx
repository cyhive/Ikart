import React, { useMemo } from 'react';
import { ArrowRight, CheckCircle2, PackageCheck, Printer } from 'lucide-react';
import { CatalogItem, Invoice, LabStatus, StoreSettings } from '../types/optical';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatShortDate,
} from '../utils/billing';

interface OverviewViewProps {
  invoices: Invoice[];
  catalog: CatalogItem[];
  settings: StoreSettings;
  onViewInvoice: (invoice: Invoice) => void;
  onUpdateLabStatus: (invoiceId: string, status: LabStatus) => void;
  onCollectBalance: (invoiceId: string, amount: number) => void;
  onNavigate: (view: 'pos' | 'invoices' | 'inventory') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  invoices,
  catalog,
  settings,
  onViewInvoice,
  onUpdateLabStatus,
  onCollectBalance,
  onNavigate,
}) => {
  const sym = settings.currencySymbol;

  const stats = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    let totalRevenue = 0;
    let todayRevenue = 0;
    let totalOutstanding = 0;
    let pendingLabCount = 0;
    let readyPickupCount = 0;

    for (const inv of invoices) {
      const t = calculateInvoiceTotals(
        inv.items,
        inv.discountType,
        inv.discountValue,
        inv.taxMode,
        inv.advancePaid
      );
      totalRevenue += t.grandTotal;
      totalOutstanding += t.balanceDue;
      if (inv.createdAt.slice(0, 10) === todayPrefix) {
        todayRevenue += t.grandTotal;
      }
      if (inv.labStatus === 'In Lab' || inv.labStatus === 'Order Placed') {
        pendingLabCount += 1;
      }
      if (inv.labStatus === 'Ready for Pickup') {
        readyPickupCount += 1;
      }
    }

    const lowStockCount = catalog.filter((c) => c.stock <= 5).length;

    return {
      totalRevenue,
      todayRevenue,
      totalOutstanding,
      pendingLabCount,
      readyPickupCount,
      lowStockCount,
    };
  }, [invoices, catalog]);

  const dailySeries = useMemo(() => {
    const days: { key: string; label: string; amount: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      days.push({ key, label, amount: 0 });
    }
    for (const inv of invoices) {
      const dayKey = inv.createdAt.slice(0, 10);
      const slot = days.find((d) => d.key === dayKey);
      if (slot) {
        const t = calculateInvoiceTotals(
          inv.items,
          inv.discountType,
          inv.discountValue,
          inv.taxMode,
          inv.advancePaid
        );
        slot.amount += t.grandTotal;
      }
    }
    const maxVal = Math.max(1000, ...days.map((d) => d.amount));
    return { days, maxVal };
  }, [invoices]);

  const pickupAndBalanceQueue = useMemo(() => {
    return invoices.filter((inv) => {
      const t = calculateInvoiceTotals(
        inv.items,
        inv.discountType,
        inv.discountValue,
        inv.taxMode,
        inv.advancePaid
      );
      return inv.labStatus !== 'Delivered' || t.balanceDue > 0;
    });
  }, [invoices]);

  const lowStockItems = useMemo(
    () => catalog.filter((c) => c.stock <= 5),
    [catalog]
  );

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Today&apos;s Billing</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {formatCurrency(stats.todayRevenue, sym)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Total ledger: {formatCurrency(stats.totalRevenue, sym)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Balance Receivables</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-amber-700">
            {formatCurrency(stats.totalOutstanding, sym)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Due from partial-advance orders
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Lab &amp; Pickup Queue</p>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {stats.readyPickupCount} Ready · {stats.pendingLabCount} In Lab
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Active prescription fitting orders
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">Low Stock SKUs</p>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums ${
              stats.lowStockCount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {stats.lowStockCount} Items
          </p>
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sky-800 hover:underline"
          >
            Inspect inventory <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Middle Row: 7-Day Revenue Chart + Low Stock Watchlist */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                7-Day Billing Volume
              </h2>
              <p className="text-xs text-slate-500">
                Daily gross invoice total across frames, lenses, and accessories
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pos')}
              className="whitespace-nowrap rounded-lg bg-sky-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-900"
            >
              Create Bill
            </button>
          </div>

          <div className="grid h-48 grid-cols-7 items-end gap-3 pt-4">
            {dailySeries.days.map((day) => {
              const pct = Math.max(6, Math.round((day.amount / dailySeries.maxVal) * 100));
              return (
                <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="font-mono text-[11px] tabular-nums text-slate-500">
                    {day.amount > 0 ? `${sym}${Math.round(day.amount / 100) / 10}k` : '—'}
                  </span>
                  <div className="flex w-full flex-1 items-end justify-center">
                    <div
                      style={{ height: `${day.amount > 0 ? pct : 4}%` }}
                      className={`w-full max-w-[38px] rounded-t-md transition-all ${
                        day.amount > 0 ? 'bg-sky-800' : 'bg-slate-100'
                      }`}
                      title={`${day.key}: ${formatCurrency(day.amount, sym)}`}
                    />
                  </div>
                  <span className="text-xs font-medium text-slate-600">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Restock Attention
              </h2>
              <p className="text-xs text-slate-500">
                Items with 5 or fewer units remaining
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-medium text-sky-800 hover:underline"
            >
              Manage All
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-10 text-center">
              <PackageCheck className="h-6 w-6 text-emerald-600" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                All frames &amp; lenses are adequately stocked
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {lowStockItems.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0 pr-3">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      <span className="font-mono">{item.sku}</span> · {item.category}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-rose-700">
                    {item.stock} left
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Pending Lab & Pickup Queue */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Active Lab &amp; Balance Settlement Queue
            </h2>
            <p className="text-xs text-slate-500">
              Orders awaiting fitting completion, customer pickup, or remaining payment
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('invoices')}
            className="text-xs font-medium text-sky-800 hover:underline"
          >
            View All Invoices
          </button>
        </div>

        {pickupAndBalanceQueue.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            All orders are delivered and fully settled.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-600">
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-3 py-3 font-semibold">Customer</th>
                  <th className="px-3 py-3 font-semibold">Delivery Due</th>
                  <th className="px-3 py-3 font-semibold">Lab Status</th>
                  <th className="px-3 py-3 text-right font-semibold">Grand Total</th>
                  <th className="px-3 py-3 text-right font-semibold">Balance Due</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pickupAndBalanceQueue.map((inv) => {
                  const t = calculateInvoiceTotals(
                    inv.items,
                    inv.discountType,
                    inv.discountValue,
                    inv.taxMode,
                    inv.advancePaid
                  );
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-mono font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-3 py-3">
                        <p className="font-medium text-slate-900">{inv.customerName}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {inv.customerPhone}
                        </p>
                      </td>
                      <td className="px-3 py-3 font-mono tabular-nums text-slate-600">
                        {formatShortDate(inv.deliveryDate)}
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
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900">
                        {formatCurrency(t.grandTotal, sym)}
                      </td>
                      <td
                        className={`px-3 py-3 text-right font-mono font-semibold tabular-nums ${
                          t.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
                        }`}
                      >
                        {t.balanceDue > 0 ? formatCurrency(t.balanceDue, sym) : 'Paid'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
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
                            Print
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
