import React, { useMemo, useState } from 'react';
import { Eye, Plus, Receipt, Search, X } from 'lucide-react';
import { Customer, Invoice, Prescription, StoreSettings } from '../types/optical';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatShortDate,
} from '../utils/billing';
import { RxMatrixEditor } from './RxMatrixEditor';

interface CustomersViewProps {
  customers: Customer[];
  invoices: Invoice[];
  settings: StoreSettings;
  onAddCustomer: (customer: Customer) => void;
  onAddPrescription: (customerId: string, rx: Prescription) => void;
  onStartBillWithCustomer: (customerId: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  invoices,
  settings,
  onAddCustomer,
  onAddPrescription,
  onStartBillWithCustomer,
}) => {
  const sym = settings.currencySymbol;
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(customers[0]?.id || '');

  // New Customer Modal
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [custAge, setCustAge] = useState('');
  const [custAddress, setCustAddress] = useState('');

  // Add Rx Modal
  const [showAddRx, setShowAddRx] = useState(false);
  const [draftRx, setDraftRx] = useState<Prescription>({
    id: `rx-${Date.now()}`,
    date: new Date().toISOString().slice(0, 10),
    optometrist: 'Dr. Kavita Menon',
    lensType: 'Single Vision',
    pdTotal: '62',
    od: { sph: '', cyl: '', axis: '', add: '' },
    os: { sph: '', cyl: '', axis: '', add: '' },
    notes: '',
  });

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }, [customers, query]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedId) || filteredCustomers[0] || null,
    [customers, filteredCustomers, selectedId]
  );

  const customerInvoices = useMemo(() => {
    if (!selectedCustomer) return [];
    return invoices.filter((inv) => inv.customerId === selectedCustomer.id);
  }, [invoices, selectedCustomer]);

  const customerSpend = useMemo(() => {
    return customerInvoices.reduce((sum, inv) => {
      const t = calculateInvoiceTotals(
        inv.items,
        inv.discountType,
        inv.discountValue,
        inv.taxMode,
        inv.advancePaid
      );
      return sum + t.grandTotal;
    }, 0);
  }, [customerInvoices]);

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim() || !custPhone.trim()) return;
    const next: Customer = {
      id: `cust-${Date.now()}`,
      name: custName.trim(),
      phone: custPhone.trim(),
      email: custEmail.trim() || undefined,
      age: custAge.trim() || undefined,
      address: custAddress.trim() || undefined,
      prescriptions: [],
      createdAt: new Date().toISOString(),
    };
    onAddCustomer(next);
    setSelectedId(next.id);
    setCustName('');
    setCustPhone('');
    setCustEmail('');
    setCustAge('');
    setCustAddress('');
    setShowAddCustomer(false);
  };

  const handleSaveRx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    onAddPrescription(selectedCustomer.id, {
      ...draftRx,
      id: `rx-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
    });
    setShowAddRx(false);
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
      {/* Left: Customer List */}
      <div className="rounded-xl border border-slate-200 bg-white lg:col-span-5">
        <div className="border-b border-slate-200 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Patients &amp; Customers ({customers.length})
            </h2>
            <button
              type="button"
              onClick={() => setShowAddCustomer(true)}
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-sky-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-900"
            >
              <Plus className="h-3.5 w-3.5" />
              New Patient
            </button>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patient name or phone..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-700 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <ul className="divide-y divide-slate-200 max-h-[600px] overflow-y-auto">
          {filteredCustomers.length === 0 ? (
            <li className="py-10 text-center text-xs text-slate-500">
              No matching patients found.
            </li>
          ) : (
            filteredCustomers.map((c) => {
              const active = selectedCustomer?.id === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full px-4 py-3 text-left transition-colors ${
                      active ? 'bg-sky-50/80' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-900">
                        {c.name}
                      </p>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {c.prescriptions.length} Rx
                      </span>
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                      {c.phone}
                    </p>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      </div>

      {/* Right: Customer Detail & Saved Rx */}
      <div className="space-y-5 lg:col-span-7">
        {selectedCustomer ? (
          <>
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    {selectedCustomer.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-600 font-mono tabular-nums">
                    {selectedCustomer.phone}
                    {selectedCustomer.email ? ` · ${selectedCustomer.email}` : ''}
                    {selectedCustomer.age ? ` · Age ${selectedCustomer.age}` : ''}
                  </p>
                  {selectedCustomer.address && (
                    <p className="mt-1 text-xs text-slate-500">
                      {selectedCustomer.address}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDraftRx({
                        id: `rx-${Date.now()}`,
                        date: new Date().toISOString().slice(0, 10),
                        optometrist: 'Dr. Kavita Menon',
                        lensType: 'Single Vision',
                        pdTotal: '62',
                        od: { sph: '', cyl: '', axis: '', add: '' },
                        os: { sph: '', cyl: '', axis: '', add: '' },
                        notes: '',
                      });
                      setShowAddRx(true);
                    }}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5 text-sky-800" />
                    Record New Rx
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartBillWithCustomer(selectedCustomer.id)}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-900"
                  >
                    <Receipt className="h-3.5 w-3.5" />
                    New Bill for Patient
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Total Orders</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {customerInvoices.length}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Lifetime Spend</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {formatCurrency(customerSpend, sym)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Saved Prescriptions</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                    {selectedCustomer.prescriptions.length}
                  </p>
                </div>
              </div>
            </section>

            {/* Saved Prescriptions */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h3 className="font-display text-base font-semibold text-slate-900 mb-3">
                Optical Prescription History
              </h3>

              {selectedCustomer.prescriptions.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 py-8 text-center text-xs text-slate-500">
                  No saved optical prescriptions for this patient yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {selectedCustomer.prescriptions.map((rx) => (
                    <div
                      key={rx.id}
                      className="rounded-lg border border-slate-200 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-900">
                          {rx.lensType} · {formatShortDate(rx.date)}
                        </span>
                        <span className="font-mono text-slate-600 tabular-nums">
                          PD: {rx.pdTotal || '—'} mm · {rx.optometrist || 'In-house'}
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
                            <td className="px-3 py-1.5 font-sans font-semibold">OD (R)</td>
                            <td className="px-3 py-1.5">{rx.od.sph || '0.00'}</td>
                            <td className="px-3 py-1.5">{rx.od.cyl || '0.00'}</td>
                            <td className="px-3 py-1.5">{rx.od.axis || '—'}</td>
                            <td className="px-3 py-1.5">{rx.od.add || '—'}</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-1.5 font-sans font-semibold">OS (L)</td>
                            <td className="px-3 py-1.5">{rx.os.sph || '0.00'}</td>
                            <td className="px-3 py-1.5">{rx.os.cyl || '0.00'}</td>
                            <td className="px-3 py-1.5">{rx.os.axis || '—'}</td>
                            <td className="px-3 py-1.5">{rx.os.add || '—'}</td>
                          </tr>
                        </tbody>
                      </table>

                      {rx.notes && (
                        <p className="text-xs text-slate-600">Notes: {rx.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-xs text-slate-500">
            Select a patient to view their prescription history and orders.
          </div>
        )}
      </div>

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                Register Patient / Customer
              </h3>
              <button
                type="button"
                onClick={() => setShowAddCustomer(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCustomer} className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={custName}
                  onChange={(e) => setCustName(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 px-3 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Phone *
                  </label>
                  <input
                    type="text"
                    required
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-3 font-mono focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Age</label>
                  <input
                    type="text"
                    value={custAge}
                    onChange={(e) => setCustAge(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-3 font-mono focus:border-sky-700 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={custEmail}
                  onChange={(e) => setCustEmail(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 px-3 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Address
                </label>
                <input
                  type="text"
                  value={custAddress}
                  onChange={(e) => setCustAddress(e.target.value)}
                  className="h-9 w-full rounded-md border border-slate-200 px-3 focus:border-sky-700 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddCustomer(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900"
                >
                  Save Patient
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Rx Modal */}
      {showAddRx && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                New Prescription for {selectedCustomer.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowAddRx(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRx} className="space-y-4">
              <RxMatrixEditor value={draftRx} onChange={setDraftRx} />
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowAddRx(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-sky-800 px-4 py-2 text-xs font-medium text-white hover:bg-sky-900"
                >
                  Save Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
