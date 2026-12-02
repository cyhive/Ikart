import React, { useEffect, useState } from 'react';
import {
  FileText,
  Glasses,
  LayoutDashboard,
  Menu,
  Plus,
  Receipt,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { CustomersView } from './components/CustomersView';
import { InventoryView } from './components/InventoryView';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { InvoicesView } from './components/InvoicesView';
import { OverviewView } from './components/OverviewView';
import { PosBillingView } from './components/PosBillingView';
import { SettingsView } from './components/SettingsView';
import {
  INITIAL_CATALOG,
  INITIAL_CUSTOMERS,
  INITIAL_INVOICES,
  INITIAL_SETTINGS,
} from './data/seedData';
import {
  AppView,
  CatalogItem,
  Customer,
  Invoice,
  LabStatus,
  Prescription,
  StoreSettings,
} from './types/optical';
import { calculateInvoiceTotals } from './utils/billing';

const STORAGE_KEYS = {
  catalog: 'ikart_optical_catalog_v1',
  customers: 'ikart_optical_customers_v1',
  invoices: 'ikart_optical_invoices_v1',
  settings: 'ikart_optical_settings_v1',
};

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const NAV_ITEMS: { id: AppView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'pos', label: 'Billing POS', icon: Receipt },
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'invoices', label: 'Invoices & Lab', icon: FileText },
  { id: 'inventory', label: 'Frames & Lenses', icon: Glasses },
  { id: 'customers', label: 'Customers & Rx', icon: Users },
  { id: 'settings', label: 'Store Settings', icon: Settings },
];

const VIEW_META: Record<AppView, { title: string; subtitle: string }> = {
  pos: {
    title: 'New Optical Bill',
    subtitle: 'Create tax invoices with OD/OS prescriptions, frames, and lab tracking',
  },
  overview: {
    title: 'Store Overview',
    subtitle: 'Daily sales summary, receivables, and active lab pickup queue',
  },
  invoices: {
    title: 'Invoices & Lab Orders',
    subtitle: 'Search past bills, update lens edging statuses, and settle balance dues',
  },
  inventory: {
    title: 'Frames & Lenses Inventory',
    subtitle: 'Manage optical SKUs, lens coatings, GST slabs, and stock levels',
  },
  customers: {
    title: 'Customers & Prescriptions',
    subtitle: 'Patient profiles, lifetime order history, and clinical Rx records',
  },
  settings: {
    title: 'Store Settings',
    subtitle: 'Configure Ikart business details, GSTIN, currency, and invoice numbering',
  },
};

export function App() {
  const [activeView, setActiveView] = useState<AppView>('pos');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [catalog, setCatalog] = useState<CatalogItem[]>(() =>
    loadStored(STORAGE_KEYS.catalog, INITIAL_CATALOG)
  );
  const [customers, setCustomers] = useState<Customer[]>(() =>
    loadStored(STORAGE_KEYS.customers, INITIAL_CUSTOMERS)
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    loadStored(STORAGE_KEYS.invoices, INITIAL_INVOICES)
  );
  const [settings, setSettings] = useState<StoreSettings>(() =>
    loadStored(STORAGE_KEYS.settings, INITIAL_SETTINGS)
  );

  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [preselectedCustomerId, setPreselectedCustomerId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.catalog, JSON.stringify(catalog));
  }, [catalog]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.invoices, JSON.stringify(invoices));
  }, [invoices]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  }, [settings]);

  const handleAddCustomer = (customer: Customer) => {
    setCustomers((prev) => [customer, ...prev]);
  };

  const handleAddPrescription = (customerId: string, rx: Prescription) => {
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === customerId
          ? { ...c, prescriptions: [rx, ...c.prescriptions] }
          : c
      )
    );
  };

  const handleCreateInvoice = (invoice: Invoice) => {
    // Save invoice
    setInvoices((prev) => [invoice, ...prev]);
    // Decrement inventory stock for catalog items
    setCatalog((prev) =>
      prev.map((item) => {
        const billedQty = invoice.items
          .filter((l) => l.catalogItemId === item.id)
          .reduce((acc, l) => acc + l.quantity, 0);
        if (billedQty <= 0) return item;
        return { ...item, stock: Math.max(0, item.stock - billedQty) };
      })
    );
    // Increment next invoice sequence
    setSettings((prev) => ({
      ...prev,
      nextInvoiceSeq: prev.nextInvoiceSeq + 1,
    }));
    // Open print modal right away
    setPreviewInvoice(invoice);
  };

  const handleUpdateLabStatus = (invoiceId: string, labStatus: LabStatus) => {
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === invoiceId ? { ...inv, labStatus } : inv))
    );
    if (previewInvoice?.id === invoiceId) {
      setPreviewInvoice((prev) => (prev ? { ...prev, labStatus } : null));
    }
  };

  const handleCollectBalance = (invoiceId: string, _amount: number) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== invoiceId) return inv;
        const t = calculateInvoiceTotals(
          inv.items,
          inv.discountType,
          inv.discountValue,
          inv.taxMode,
          inv.advancePaid
        );
        return { ...inv, advancePaid: t.grandTotal };
      })
    );
    if (previewInvoice?.id === invoiceId) {
      setPreviewInvoice((prev) => {
        if (!prev) return null;
        const t = calculateInvoiceTotals(
          prev.items,
          prev.discountType,
          prev.discountValue,
          prev.taxMode,
          prev.advancePaid
        );
        return { ...prev, advancePaid: t.grandTotal };
      });
    }
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
    if (previewInvoice?.id === invoiceId) {
      setPreviewInvoice(null);
    }
  };

  const handleResetDemoData = () => {
    setCatalog(INITIAL_CATALOG);
    setCustomers(INITIAL_CUSTOMERS);
    setInvoices(INITIAL_INVOICES);
    setSettings(INITIAL_SETTINGS);
  };

  const navigateTo = (view: AppView) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  const currentMeta = VIEW_META[activeView];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 bg-white">
        <div className="flex h-16 items-center border-b border-slate-200 px-6">
          <button
            type="button"
            onClick={() => navigateTo('pos')}
            className="flex items-center gap-2.5 text-left"
          >
            <svg viewBox="0 0 32 32" className="h-7 w-7 text-sky-800 shrink-0" fill="none">
              <rect x="2" y="10" width="12" height="10" rx="4" stroke="currentColor" strokeWidth="2.2" />
              <rect x="18" y="10" width="12" height="10" rx="4" stroke="currentColor" strokeWidth="2.2" />
              <path d="M14 14C15 13 17 13 18 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              {settings.businessName}
            </span>
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-50 text-sky-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-sky-800' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700 truncate">{settings.businessName}</p>
          <p className="mt-0.5 truncate">{settings.phone}</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 flex flex-col">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-display text-lg font-bold text-slate-900">
                {settings.businessName}
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium whitespace-nowrap ${
                      active
                        ? 'bg-sky-50 text-sky-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                {currentMeta.title}
              </h1>
              <p className="hidden sm:block text-xs text-slate-500 truncate">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeView !== 'pos' && (
              <button
                type="button"
                onClick={() => navigateTo('pos')}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-800 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-900 transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                New Optical Bill
              </button>
            )}
          </div>
        </header>

        {/* Active View Canvas */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'pos' && (
            <PosBillingView
              catalog={catalog}
              customers={customers}
              settings={settings}
              preselectedCustomerId={preselectedCustomerId}
              onClearPreselectedCustomer={() => setPreselectedCustomerId(null)}
              onAddCustomer={handleAddCustomer}
              onUpdateCustomerRx={handleAddPrescription}
              onCreateInvoice={handleCreateInvoice}
            />
          )}

          {activeView === 'overview' && (
            <OverviewView
              invoices={invoices}
              catalog={catalog}
              settings={settings}
              onViewInvoice={(inv) => setPreviewInvoice(inv)}
              onUpdateLabStatus={handleUpdateLabStatus}
              onCollectBalance={handleCollectBalance}
              onNavigate={(view) => navigateTo(view)}
            />
          )}

          {activeView === 'invoices' && (
            <InvoicesView
              invoices={invoices}
              settings={settings}
              onViewInvoice={(inv) => setPreviewInvoice(inv)}
              onUpdateLabStatus={handleUpdateLabStatus}
              onCollectBalance={handleCollectBalance}
              onDeleteInvoice={handleDeleteInvoice}
            />
          )}

          {activeView === 'inventory' && (
            <InventoryView
              catalog={catalog}
              settings={settings}
              onAddItem={(item) => setCatalog((prev) => [item, ...prev])}
              onUpdateItem={(updated) =>
                setCatalog((prev) =>
                  prev.map((item) => (item.id === updated.id ? updated : item))
                )
              }
              onDeleteItem={(id) =>
                setCatalog((prev) => prev.filter((item) => item.id !== id))
              }
            />
          )}

          {activeView === 'customers' && (
            <CustomersView
              customers={customers}
              invoices={invoices}
              settings={settings}
              onAddCustomer={handleAddCustomer}
              onAddPrescription={handleAddPrescription}
              onStartBillWithCustomer={(custId) => {
                setPreselectedCustomerId(custId);
                navigateTo('pos');
              }}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              settings={settings}
              onSaveSettings={(next) => setSettings(next)}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      {/* Print / Invoice Modal */}
      {previewInvoice && (
        <InvoicePrintModal
          invoice={previewInvoice}
          settings={settings}
          onClose={() => setPreviewInvoice(null)}
          onCollectBalance={handleCollectBalance}
        />
      )}
    </div>
  );
}

export default App;
