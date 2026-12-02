import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Minus,
  Plus,
  Receipt,
  Search,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  CatalogItem,
  Customer,
  Invoice,
  InvoiceLineItem,
  LabStatus,
  PaymentMethod,
  Prescription,
  ProductCategory,
  StoreSettings,
  TaxMode,
} from '../types/optical';
import {
  calculateInvoiceTotals,
  computeLineNetBeforeBillDiscount,
  formatCurrency,
} from '../utils/billing';
import { CatalogVisual } from './CatalogVisual';
import { RxMatrixEditor } from './RxMatrixEditor';

interface PosBillingViewProps {
  catalog: CatalogItem[];
  customers: Customer[];
  settings: StoreSettings;
  preselectedCustomerId?: string | null;
  onClearPreselectedCustomer: () => void;
  onAddCustomer: (customer: Customer) => void;
  onUpdateCustomerRx: (customerId: string, rx: Prescription) => void;
  onCreateInvoice: (invoice: Invoice) => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Frames',
  'Prescription Lenses',
  'Sunglasses',
  'Contact Lenses',
  'Accessories',
];

const PAYMENT_METHODS: PaymentMethod[] = ['UPI / QR', 'Card', 'Cash', 'Split'];
const LAB_STATUSES: LabStatus[] = [
  'Order Placed',
  'In Lab',
  'Ready for Pickup',
  'Delivered',
];

function createEmptyRx(): Prescription {
  return {
    id: `rx-${Date.now()}`,
    date: new Date().toISOString().slice(0, 10),
    optometrist: 'Dr. Kavita Menon',
    lensType: 'Single Vision',
    pdTotal: '62',
    od: { sph: '', cyl: '', axis: '', add: '' },
    os: { sph: '', cyl: '', axis: '', add: '' },
    notes: '',
  };
}

export const PosBillingView: React.FC<PosBillingViewProps> = ({
  catalog,
  customers,
  settings,
  preselectedCustomerId,
  onClearPreselectedCustomer,
  onAddCustomer,
  onUpdateCustomerRx,
  onCreateInvoice,
}) => {
  const sym = settings.currencySymbol;

  const initialCustomer = useMemo(() => {
    if (preselectedCustomerId) {
      return customers.find((c) => c.id === preselectedCustomerId) || customers[0];
    }
    return customers[0];
  }, [customers, preselectedCustomerId]);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(
    initialCustomer?.id || ''
  );
  const [customerSearch, setCustomerSearch] = useState('');
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustEmail, setNewCustEmail] = useState('');
  const [newCustAge, setNewCustAge] = useState('');

  // Prescription toggle & state
  const [includeRx, setIncludeRx] = useState<boolean>(true);
  const [rxExpanded, setRxExpanded] = useState<boolean>(true);
  const [rx, setRx] = useState<Prescription>(() => {
    if (initialCustomer?.prescriptions?.[0]) {
      return { ...initialCustomer.prescriptions[0], id: `rx-${Date.now()}` };
    }
    return createEmptyRx();
  });

  // Catalog filter & search
  const [activeCategory, setActiveCategory] = useState<'All' | ProductCategory>('All');
  const [catalogQuery, setCatalogQuery] = useState('');

  // Custom item modal state
  const [showCustomItem, setShowCustomItem] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCategory, setCustomCategory] = useState<ProductCategory>('Prescription Lenses');
  const [customPrice, setCustomPrice] = useState('');
  const [customTax, setCustomTax] = useState('12');

  // Active Bill Items & Settlement
  const [lineItems, setLineItems] = useState<InvoiceLineItem[]>([]);
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('flat');
  const [discountValue, setDiscountValue] = useState<string>('0');
  const [taxMode, setTaxMode] = useState<TaxMode>(settings.defaultTaxMode);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI / QR');
  const [advanceInput, setAdvanceInput] = useState<string>('');
  const [advanceTouched, setAdvanceTouched] = useState<boolean>(false);
  const [labStatus, setLabStatus] = useState<LabStatus>('Order Placed');
  const [deliveryDate, setDeliveryDate] = useState<string>(() => {
    const d = new Date(Date.now() + 2 * 86400000);
    return d.toISOString().slice(0, 10);
  });
  const [billNotes, setBillNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      const catMatch = activeCategory === 'All' || item.category === activeCategory;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.materialOrType.toLowerCase().includes(q)
      );
    });
  }, [catalog, activeCategory, catalogQuery]);

  const parsedDiscount = Math.max(0, Number(discountValue) || 0);
  const rawTotals = useMemo(
    () => calculateInvoiceTotals(lineItems, discountType, parsedDiscount, taxMode, 0),
    [lineItems, discountType, parsedDiscount, taxMode]
  );

  const effectiveAdvance = advanceTouched
    ? Math.max(0, Number(advanceInput) || 0)
    : rawTotals.grandTotal;

  const totals = useMemo(
    () =>
      calculateInvoiceTotals(
        lineItems,
        discountType,
        parsedDiscount,
        taxMode,
        effectiveAdvance
      ),
    [lineItems, discountType, parsedDiscount, taxMode, effectiveAdvance]
  );

  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    onClearPreselectedCustomer();
    const cust = customers.find((c) => c.id === custId);
    if (cust?.prescriptions?.[0]) {
      setRx({
        ...cust.prescriptions[0],
        id: `rx-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
      });
    } else {
      setRx(createEmptyRx());
    }
  };

  const handleCreateQuickCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustName.trim() || !newCustPhone.trim()) {
      setFormError('Enter both customer name and phone number.');
      return;
    }
    const newCustomer: Customer = {
      id: `cust-${Date.now()}`,
      name: newCustName.trim(),
      phone: newCustPhone.trim(),
      email: newCustEmail.trim() || undefined,
      age: newCustAge.trim() || undefined,
      prescriptions: [],
      createdAt: new Date().toISOString(),
    };
    onAddCustomer(newCustomer);
    setSelectedCustomerId(newCustomer.id);
    setRx(createEmptyRx());
    setNewCustName('');
    setNewCustPhone('');
    setNewCustEmail('');
    setNewCustAge('');
    setShowNewCustomerForm(false);
    setFormError(null);
  };

  const addCatalogItemToBill = (item: CatalogItem) => {
    setFormError(null);
    setLineItems((prev) => {
      const existing = prev.find((l) => l.catalogItemId === item.id);
      if (existing) {
        return prev.map((l) =>
          l.id === existing.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      const nextLine: InvoiceLineItem = {
        id: `line-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        catalogItemId: item.id,
        sku: item.sku,
        name: item.name,
        category: item.category,
        details: `${item.size} · ${item.colorOrCoating}`,
        quantity: 1,
        unitPrice: item.price,
        discountPercent: 0,
        taxRate: item.taxRate,
      };
      return [...prev, nextLine];
    });
  };

  const addCustomLineItem = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(customPrice);
    if (!customName.trim() || Number.isNaN(priceNum) || priceNum < 0) {
      return;
    }
    const nextLine: InvoiceLineItem = {
      id: `line-${Date.now()}`,
      sku: 'CUSTOM',
      name: customName.trim(),
      category: customCategory,
      details: 'Custom Optical Service / Item',
      quantity: 1,
      unitPrice: priceNum,
      discountPercent: 0,
      taxRate: Math.max(0, Number(customTax) || 0),
    };
    setLineItems((prev) => [...prev, nextLine]);
    setCustomName('');
    setCustomPrice('');
    setShowCustomItem(false);
    setFormError(null);
  };

  const updateLineItem = (id: string, patch: Partial<InvoiceLineItem>) => {
    setLineItems((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  };

  const removeLineItem = (id: string) => {
    setLineItems((prev) => prev.filter((l) => l.id !== id));
  };

  const hasRxData =
    includeRx &&
    (rx.od.sph ||
      rx.od.cyl ||
      rx.os.sph ||
      rx.os.cyl ||
      rx.od.add ||
      rx.os.add);

  const handleCheckout = () => {
    if (!selectedCustomer) {
      setFormError('Select or add a customer before generating an invoice.');
      return;
    }
    if (lineItems.length === 0) {
      setFormError('Add at least one frame, lens, or optical item to the bill.');
      return;
    }

    const attachedRx = includeRx
      ? {
          ...rx,
          id: `rx-${Date.now()}`,
          date: new Date().toISOString().slice(0, 10),
        }
      : undefined;

    if (attachedRx && hasRxData) {
      onUpdateCustomerRx(selectedCustomer.id, attachedRx);
    }

    const invoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `${settings.invoicePrefix}${settings.nextInvoiceSeq}`,
      createdAt: new Date().toISOString(),
      deliveryDate,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      customerPhone: selectedCustomer.phone,
      customerEmail: selectedCustomer.email,
      prescription: attachedRx,
      items: lineItems,
      discountType,
      discountValue: parsedDiscount,
      taxMode,
      advancePaid: totals.advancePaid,
      paymentMethod,
      labStatus,
      notes: billNotes.trim(),
    };

    onCreateInvoice(invoice);

    // Reset active cart for next customer
    setLineItems([]);
    setDiscountValue('0');
    setAdvanceTouched(false);
    setAdvanceInput('');
    setBillNotes('');
    setFormError(null);
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-start">
      {/* LEFT WORKSPACE: Customer + Rx + Frame/Lens Catalog */}
      <div className="space-y-5 xl:col-span-7">
        {/* 1. Customer Bar */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Customer &amp; Patient Details
              </h2>
              <p className="text-xs text-slate-500">
                Select an existing patient or register a walk-in customer
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCustomerForm((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <UserPlus className="h-3.5 w-3.5 text-sky-800" />
              {showNewCustomerForm ? 'Cancel New Customer' : 'Add Customer'}
            </button>
          </div>

          {showNewCustomerForm ? (
            <form
              onSubmit={handleCreateQuickCustomer}
              className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newCustName}
                  onChange={(e) => setNewCustName(e.target.value)}
                  placeholder="e.g., Ananya Verma"
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={newCustPhone}
                  onChange={(e) => setNewCustPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Email (Optional)
                </label>
                <input
                  type="email"
                  value={newCustEmail}
                  onChange={(e) => setNewCustEmail(e.target.value)}
                  placeholder="customer@email.com"
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div className="flex items-end gap-2">
                <div className="w-24">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Age
                  </label>
                  <input
                    type="text"
                    value={newCustAge}
                    onChange={(e) => setNewCustAge(e.target.value)}
                    placeholder="32"
                    className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 font-mono text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 flex-1 whitespace-nowrap rounded-md bg-sky-800 px-4 text-xs font-medium text-white hover:bg-sky-900 transition-colors"
                >
                  Save &amp; Select
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="relative sm:col-span-5">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Filter customers..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-700 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="sm:col-span-7">
                <select
                  value={selectedCustomerId}
                  onChange={(e) => handleSelectCustomer(e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-900 focus:border-sky-700 focus:outline-none"
                >
                  {filteredCustomers.length === 0 ? (
                    <option value="">No matching customer</option>
                  ) : (
                    filteredCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} · {c.phone}
                      </option>
                    ))
                  )}
                </select>
              </div>
              {selectedCustomer && (
                <div className="sm:col-span-12 flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
                  <span>
                    Selected: <strong className="text-slate-800">{selectedCustomer.name}</strong>
                    {selectedCustomer.age ? ` · Age ${selectedCustomer.age}` : ''}
                    {selectedCustomer.address ? ` · ${selectedCustomer.address}` : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    {selectedCustomer.prescriptions.length} saved Rx on file
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 2. Optical Prescription (OD/OS) */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Eye className="h-4 w-4 text-sky-800" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Optical Prescription (Rx)
                </h2>
                <p className="text-xs text-slate-500">
                  Right (OD) and Left (OS) power parameters for lens lab fitting
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={includeRx}
                  onChange={(e) => {
                    setIncludeRx(e.target.checked);
                    if (e.target.checked) setRxExpanded(true);
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-sky-800 focus:ring-sky-700"
                />
                Attach Rx to Bill
              </label>

              {includeRx && (
                <button
                  type="button"
                  onClick={() => setRxExpanded((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {rxExpanded ? (
                    <>
                      Hide <ChevronUp className="h-3.5 w-3.5" />
                    </>
                  ) : (
                    <>
                      Edit Rx <ChevronDown className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {includeRx && rxExpanded && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <RxMatrixEditor
                value={rx}
                onChange={setRx}
                savedPrescriptions={selectedCustomer?.prescriptions || []}
                onLoadSaved={(saved) =>
                  setRx({ ...saved, id: `rx-${Date.now()}` })
                }
              />
            </div>
          )}
        </section>

        {/* 3. Frames, Lenses & Accessories Catalog */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Eyewear &amp; Lens Catalog
              </h2>
              <p className="text-xs text-slate-500">
                Click any frame, optical lens, or accessory to add to the active bill
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCustomItem((v) => !v)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Custom Line Item
            </button>
          </div>

          {showCustomItem && (
            <form
              onSubmit={addCustomLineItem}
              className="mb-4 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
            >
              <div className="sm:col-span-5">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description *
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g., Prism Grinding / Nose Pad Repair"
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as ProductCategory)}
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-sky-700 focus:outline-none"
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Rate ({sym})
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="500"
                  className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2 flex items-end gap-1.5">
                <div className="w-16">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    GST%
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    value={customTax}
                    onChange={(e) => setCustomTax(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 bg-white px-2 font-mono text-xs tabular-nums focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-9 flex-1 rounded-md bg-sky-800 px-3 text-xs font-medium text-white hover:bg-sky-900"
                >
                  Add
                </button>
              </div>
            </form>
          )}

          {/* Category Filter + Search */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={catalogQuery}
                onChange={(e) => setCatalogQuery(e.target.value)}
                placeholder="Search SKU, frame, lens..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-700 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No matching eyewear or lenses found
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing the search query or switching category tabs.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((item) => {
                const inCartQty =
                  lineItems.find((l) => l.catalogItemId === item.id)?.quantity || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => addCatalogItemToBill(item)}
                    className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-colors hover:border-sky-700/60 focus-visible:outline-2 focus-visible:outline-sky-800"
                  >
                    <CatalogVisual
                      imageUrl={item.imageUrl}
                      category={item.category}
                      name={item.name}
                      className="h-28 w-full border-b border-slate-100"
                    />
                    <div className="flex flex-1 flex-col justify-between p-3">
                      <div>
                        <p className="text-[11px] text-slate-500 truncate">
                          <span className="font-mono">{item.sku}</span> · {item.brand}
                        </p>
                        <h3 className="mt-0.5 text-xs font-semibold text-slate-900 line-clamp-1">
                          {item.name}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-500 truncate">
                          {item.size} · {item.colorOrCoating}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2">
                        <span className="font-mono text-sm font-semibold tabular-nums text-slate-900">
                          {formatCurrency(item.price, sym)}
                        </span>
                        <span
                          className={`text-[11px] font-medium tabular-nums ${
                            inCartQty > 0
                              ? 'text-sky-800'
                              : item.stock <= 5
                              ? 'text-amber-700'
                              : 'text-slate-500'
                          }`}
                        >
                          {inCartQty > 0
                            ? `${inCartQty} in bill`
                            : `${item.stock} in stock`}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* RIGHT WORKSPACE: Active Bill Summary & Checkout */}
      <aside className="xl:col-span-5 xl:sticky xl:top-20 rounded-xl border border-slate-200 bg-white p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
          <div>
            <p className="text-xs text-slate-500">Draft Invoice</p>
            <h2 className="font-display text-lg font-bold tabular-nums text-slate-900">
              {settings.invoicePrefix}
              {settings.nextInvoiceSeq}
            </h2>
          </div>
          <div className="text-right text-xs text-slate-500 tabular-nums">
            <p>{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            <p className="font-medium text-slate-700">
              {lineItems.reduce((acc, i) => acc + i.quantity, 0)} items
            </p>
          </div>
        </div>

        {/* Line Items */}
        {lineItems.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-200 py-10 text-center">
            <Receipt className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-xs font-medium text-slate-700">
              Your active bill is empty
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Select frames, prescription lenses, or sunglasses from the catalog.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {lineItems.map((item) => {
              const net = computeLineNetBeforeBillDiscount(item);
              return (
                <div key={item.id} className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        <span className="font-mono">{item.sku}</span> · GST {item.taxRate}%
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeLineItem(item.id)}
                      aria-label={`Remove ${item.name}`}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 p-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          item.quantity > 1
                            ? updateLineItem(item.id, { quantity: item.quantity - 1 })
                            : removeLineItem(item.id)
                        }
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-white"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-6 text-center font-mono text-xs font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateLineItem(item.id, { quantity: item.quantity + 1 })
                        }
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-white"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
                        Rate
                        <input
                          type="number"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              unitPrice: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="h-7 w-20 rounded border border-slate-200 px-1.5 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                        />
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-slate-500">
                        Disc%
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={item.discountPercent}
                          onChange={(e) =>
                            updateLineItem(item.id, {
                              discountPercent: Math.min(
                                100,
                                Math.max(0, Number(e.target.value) || 0)
                              ),
                            })
                          }
                          className="h-7 w-12 rounded border border-slate-200 px-1.5 text-right font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                        />
                      </label>
                      <span className="w-20 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {formatCurrency(net, sym)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bill-level Discount & Tax Mode */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Store Discount
            </label>
            <div className="flex h-9 overflow-hidden rounded-lg border border-slate-200">
              <button
                type="button"
                onClick={() =>
                  setDiscountType((t) => (t === 'flat' ? 'percent' : 'flat'))
                }
                className="border-r border-slate-200 bg-slate-50 px-2.5 font-mono text-xs font-semibold text-slate-700 hover:bg-slate-100"
                title="Toggle flat amount or percentage discount"
              >
                {discountType === 'flat' ? sym : '%'}
              </button>
              <input
                type="number"
                min="0"
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full px-2.5 font-mono text-xs tabular-nums text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              GST Pricing Mode
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTaxMode('inclusive')}
                className={`rounded-md py-1 text-xs font-medium transition-colors ${
                  taxMode === 'inclusive'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Inclusive
              </button>
              <button
                type="button"
                onClick={() => setTaxMode('exclusive')}
                className={`rounded-md py-1 text-xs font-medium transition-colors ${
                  taxMode === 'exclusive'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                Exclusive
              </button>
            </div>
          </div>
        </div>

        {/* Totals Breakdown */}
        <div className="space-y-1.5 rounded-lg bg-slate-50 p-3.5 text-xs tabular-nums">
          <div className="flex justify-between text-slate-600">
            <span>Taxable Subtotal</span>
            <span className="font-mono">{formatCurrency(totals.taxableValue, sym)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Total GST (CGST + SGST)</span>
            <span className="font-mono">{formatCurrency(totals.totalTaxAmount, sym)}</span>
          </div>
          {totals.billDiscountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Bill Discount</span>
              <span className="font-mono">
                -{formatCurrency(totals.billDiscountAmount, sym)}
              </span>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
            <span>Grand Total</span>
            <span className="font-mono">{formatCurrency(totals.grandTotal, sym)}</span>
          </div>
        </div>

        {/* Payment & Lab Delivery Settlement */}
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Payment Mode
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 focus:border-sky-700 focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-medium text-slate-600">
                  Paid Now ({sym})
                </label>
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      setAdvanceTouched(true);
                      setAdvanceInput(String(Math.round(rawTotals.grandTotal * 0.5)));
                    }}
                    className="text-sky-800 hover:underline"
                  >
                    50%
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAdvanceTouched(false);
                      setAdvanceInput('');
                    }}
                    className="text-sky-800 hover:underline"
                  >
                    Full
                  </button>
                </div>
              </div>
              <input
                type="number"
                min="0"
                step="1"
                value={advanceTouched ? advanceInput : rawTotals.grandTotal.toFixed(0)}
                onChange={(e) => {
                  setAdvanceTouched(true);
                  setAdvanceInput(e.target.value);
                }}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lab / Order Status
              </label>
              <select
                value={labStatus}
                onChange={(e) => setLabStatus(e.target.value as LabStatus)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 focus:border-sky-700 focus:outline-none"
              >
                {LAB_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Promised Delivery
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <input
              type="text"
              value={billNotes}
              onChange={(e) => setBillNotes(e.target.value)}
              placeholder="Invoice / Lab remarks (optional)"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-slate-600">Balance Due at Pickup</span>
            <span
              className={`font-mono text-sm font-semibold tabular-nums ${
                totals.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(totals.balanceDue, sym)} ({totals.paymentStatus})
            </span>
          </div>

          {formError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </p>
          )}

          <button
            type="button"
            onClick={handleCheckout}
            className="w-full whitespace-nowrap rounded-lg bg-sky-800 py-3 text-sm font-semibold text-white hover:bg-sky-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-800"
          >
            Generate Tax Invoice &amp; Print
          </button>
        </div>
      </aside>
    </div>
  );
};
