import React, { useState } from 'react';
import { Check, RotateCcw } from 'lucide-react';
import { StoreSettings, TaxMode } from '../types/optical';

interface SettingsViewProps {
  settings: StoreSettings;
  onSaveSettings: (next: StoreSettings) => void;
  onResetDemoData: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onSaveSettings,
  onResetDemoData,
}) => {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(form);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="border-b border-slate-200 pb-4">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            Ikart Store &amp; Tax Invoice Profile
          </h2>
          <p className="text-xs text-slate-500">
            Details shown on printed tax invoices, lab fitting slips, and billing defaults
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Business Name
            </label>
            <input
              type="text"
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Tagline / Subtitle
            </label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              GSTIN / Tax ID
            </label>
            <input
              type="text"
              value={form.gstin}
              onChange={(e) => setForm({ ...form, gstin: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Store Phone
            </label>
            <input
              type="text"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Billing Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Store Address
            </label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-4 sm:grid-cols-4 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Currency Symbol
            </label>
            <select
              value={form.currencySymbol}
              onChange={(e) =>
                setForm({ ...form, currencySymbol: e.target.value })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900 focus:border-sky-700 focus:outline-none"
            >
              <option value="₹">₹ (INR)</option>
              <option value="$">$ (USD)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Invoice Prefix
            </label>
            <input
              type="text"
              value={form.invoicePrefix}
              onChange={(e) =>
                setForm({ ...form, invoicePrefix: e.target.value })
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Next Invoice #
            </label>
            <input
              type="number"
              min="1"
              value={form.nextInvoiceSeq}
              onChange={(e) =>
                setForm({
                  ...form,
                  nextInvoiceSeq: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">
              Default GST Mode
            </label>
            <select
              value={form.defaultTaxMode}
              onChange={(e) =>
                setForm({
                  ...form,
                  defaultTaxMode: e.target.value as TaxMode,
                })
              }
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-slate-900 focus:border-sky-700 focus:outline-none"
            >
              <option value="inclusive">Tax Inclusive</option>
              <option value="exclusive">Tax Exclusive</option>
            </select>
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-medium text-slate-700 mb-1">
            Invoice Terms &amp; Warranty Conditions
          </label>
          <textarea
            rows={3}
            value={form.terms}
            onChange={(e) => setForm({ ...form, terms: e.target.value })}
            className="w-full rounded-lg border border-slate-200 p-3 text-slate-900 focus:border-sky-700 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
          {savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="h-4 w-4" />
              Store settings updated
            </span>
          ) : (
            <span className="text-xs text-slate-500">
              Changes persist locally in this browser.
            </span>
          )}
          <button
            type="submit"
            className="whitespace-nowrap rounded-lg bg-sky-800 px-5 py-2 text-xs font-semibold text-white hover:bg-sky-900"
          >
            Save Store Settings
          </button>
        </div>
      </form>

      {/* Reset Demo Data */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Restore Sample Ikart Store Data
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Resets catalog items, sample customers, prescriptions, and invoices to defaults.
          </p>
        </div>

        {confirmReset ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-rose-700"
            >
              Confirm Reset
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        )}
      </div>
    </div>
  );
};
