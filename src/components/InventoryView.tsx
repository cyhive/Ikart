import React, { useMemo, useState } from 'react';
import { Download, Edit3, Minus, Plus, Search, Trash2, X } from 'lucide-react';
import { CatalogItem, ProductCategory, StoreSettings } from '../types/optical';
import { exportInventoryCsv, formatCurrency } from '../utils/billing';
import { CatalogVisual } from './CatalogVisual';

interface InventoryViewProps {
  catalog: CatalogItem[];
  settings: StoreSettings;
  onAddItem: (item: CatalogItem) => void;
  onUpdateItem: (item: CatalogItem) => void;
  onDeleteItem: (itemId: string) => void;
}

const CATEGORIES: ('All' | ProductCategory | 'Low Stock')[] = [
  'All',
  'Frames',
  'Prescription Lenses',
  'Sunglasses',
  'Contact Lenses',
  'Accessories',
  'Low Stock',
];

const PRODUCT_CATEGORIES: ProductCategory[] = [
  'Frames',
  'Prescription Lenses',
  'Sunglasses',
  'Contact Lenses',
  'Accessories',
];

export const InventoryView: React.FC<InventoryViewProps> = ({
  catalog,
  settings,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
}) => {
  const sym = settings.currencySymbol;
  const [filter, setFilter] = useState<'All' | ProductCategory | 'Low Stock'>('All');
  const [query, setQuery] = useState('');
  const [editingItem, setEditingItem] = useState<CatalogItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal form state
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Frames');
  const [materialOrType, setMaterialOrType] = useState('');
  const [colorOrCoating, setColorOrCoating] = useState('');
  const [size, setSize] = useState('');
  const [price, setPrice] = useState('');
  const [taxRate, setTaxRate] = useState('12');
  const [stock, setStock] = useState('10');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return catalog.filter((item) => {
      if (filter === 'Low Stock' && item.stock > 5) return false;
      if (filter !== 'All' && filter !== 'Low Stock' && item.category !== filter)
        return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.materialOrType.toLowerCase().includes(q)
      );
    });
  }, [catalog, filter, query]);

  const openAddModal = () => {
    setEditingItem(null);
    setSku(`IKT-${Math.floor(100 + Math.random() * 899)}`);
    setName('');
    setBrand('Ikart Atelier');
    setCategory('Frames');
    setMaterialOrType('');
    setColorOrCoating('');
    setSize('50-18-140');
    setPrice('');
    setTaxRate('12');
    setStock('10');
    setIsModalOpen(true);
  };

  const openEditModal = (item: CatalogItem) => {
    setEditingItem(item);
    setSku(item.sku);
    setName(item.name);
    setBrand(item.brand);
    setCategory(item.category);
    setMaterialOrType(item.materialOrType);
    setColorOrCoating(item.colorOrCoating);
    setSize(item.size);
    setPrice(String(item.price));
    setTaxRate(String(item.taxRate));
    setStock(String(item.stock));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    const payload: CatalogItem = {
      id: editingItem ? editingItem.id : `cat-${Date.now()}`,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      brand: brand.trim() || 'Ikart',
      category,
      materialOrType: materialOrType.trim() || 'Standard Optical',
      colorOrCoating: colorOrCoating.trim() || 'Classic',
      size: size.trim() || 'Standard',
      price: Math.max(0, Number(price) || 0),
      taxRate: Math.max(0, Number(taxRate) || 0),
      stock: Math.max(0, Math.round(Number(stock) || 0)),
      imageUrl: editingItem?.imageUrl,
    };
    if (editingItem) {
      onUpdateItem(payload);
    } else {
      onAddItem(payload);
    }
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {CATEGORIES.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-56">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search SKU, brand, model..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/50 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-700 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => exportInventoryCsv(filtered)}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-sky-900"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Eyewear / Lens
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="py-14 text-center">
            <p className="text-sm font-medium text-slate-700">
              No catalog items match your filter
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="mt-3 rounded-lg bg-sky-800 px-4 py-2 text-xs font-medium text-white hover:bg-sky-900"
            >
              Add First Item
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600">
                  <th className="px-5 py-3 font-semibold">Item</th>
                  <th className="px-3 py-3 font-semibold">SKU</th>
                  <th className="px-3 py-3 font-semibold">Category</th>
                  <th className="px-3 py-3 font-semibold">Specs / Size</th>
                  <th className="px-3 py-3 text-right font-semibold">Price</th>
                  <th className="px-3 py-3 text-right font-semibold">GST</th>
                  <th className="px-3 py-3 text-center font-semibold">Stock</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <CatalogVisual
                          imageUrl={item.imageUrl}
                          category={item.category}
                          name={item.name}
                          className="h-10 w-14 shrink-0 rounded border border-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {item.brand} · {item.materialOrType}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-slate-700">{item.sku}</td>
                    <td className="px-3 py-3 text-slate-600">{item.category}</td>
                    <td className="px-3 py-3 text-slate-600">
                      <p>{item.size}</p>
                      <p className="text-[11px] text-slate-400">{item.colorOrCoating}</p>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrency(item.price, sym)}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                      {item.taxRate}%
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem({
                              ...item,
                              stock: Math.max(0, item.stock - 1),
                            })
                          }
                          aria-label={`Decrease stock for ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span
                          className={`w-9 text-center font-mono font-semibold tabular-nums ${
                            item.stock <= 5 ? 'text-rose-700' : 'text-slate-900'
                          }`}
                        >
                          {item.stock}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateItem({ ...item, stock: item.stock + 1 })
                          }
                          aria-label={`Increase stock for ${item.name}`}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(item.id)}
                          aria-label={`Delete ${item.name}`}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {editingItem ? 'Edit Catalog Item' : 'Add Eyewear or Lens'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    SKU *
                  </label>
                  <input
                    type="text"
                    required
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-3 font-mono text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProductCategory)}
                    className="h-9 w-full rounded-md border border-slate-200 bg-white px-2.5 text-slate-900 focus:border-sky-700 focus:outline-none"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Product Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Wayfarer Tortoise Frame"
                    className="h-9 w-full rounded-md border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Material / Lens Index
                  </label>
                  <input
                    type="text"
                    value={materialOrType}
                    onChange={(e) => setMaterialOrType(e.target.value)}
                    placeholder="e.g., Titanium / 1.67 Aspheric"
                    className="h-9 w-full rounded-md border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Color / Coating
                  </label>
                  <input
                    type="text"
                    value={colorOrCoating}
                    onChange={(e) => setColorOrCoating(e.target.value)}
                    placeholder="e.g., Matte Black / Blue-Cut"
                    className="h-9 w-full rounded-md border border-slate-200 px-3 text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div className="col-span-1">
                  <label className="block font-medium text-slate-700 mb-1">
                    Size / Spec
                  </label>
                  <input
                    type="text"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-2.5 text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Price ({sym}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-2.5 font-mono tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    GST %
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="28"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-2.5 font-mono tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="h-9 w-full rounded-md border border-slate-200 px-2.5 font-mono tabular-nums text-slate-900 focus:border-sky-700 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-sky-800 px-4 py-2 font-medium text-white hover:bg-sky-900"
                >
                  {editingItem ? 'Save Changes' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
