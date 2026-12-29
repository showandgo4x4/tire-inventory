import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { APP_CONFIG } from '../config';

const PRESET_CATEGORIES = [
  { value: 'AT', label: 'AT (All-Terrain)' },
  { value: 'MT', label: 'MT (Mud-Terrain)' },
  { value: 'RT', label: 'RT (Rugged-Terrain)' },
  { value: 'HT', label: 'HT (Highway)' },
  { value: 'Passenger', label: 'Passenger / Touring' },
  { value: 'Commercial', label: 'Commercial / LT' },
];

const PRESET_VALUES = new Set(PRESET_CATEGORIES.map((c) => c.value));

const buildEmptyForm = () => ({
  brand: APP_CONFIG.tireBrands?.[0] || '',
  model: '',
  size: '',
  category: 'AT',
  sku: '',
  ply_rating: '',
  load_speed_rating: '',
  dot_year: '',
  unit_price: '',
  low_stock_threshold: APP_CONFIG.defaultLowStock ?? 4,
});

export default function TireModal({ isOpen, onClose, onSave, editingTire, branches = [] }) {
  const [form, setForm] = useState(buildEmptyForm);
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [initialStock, setInitialStock] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingTire) {
      const existingCategory = editingTire.category || 'AT';
      setIsCustomCategory(!PRESET_VALUES.has(existingCategory));
      setForm({
        id: editingTire.id,
        brand: editingTire.brand || '',
        model: editingTire.model || '',
        size: editingTire.size || '',
        category: existingCategory,
        sku: editingTire.sku || '',
        ply_rating: editingTire.ply_rating || '',
        load_speed_rating: editingTire.load_speed_rating || '',
        dot_year: editingTire.dot_year || '',
        unit_price: editingTire.unit_price ?? '',
        low_stock_threshold: editingTire.low_stock_threshold ?? APP_CONFIG.defaultLowStock ?? 4,
      });
    } else {
      setIsCustomCategory(false);
      setForm(buildEmptyForm());
      const stockInit = {};
      branches.forEach((b) => {
        stockInit[b.id] = 0;
      });
      setInitialStock(stockInit);
    }
  }, [editingTire, isOpen, branches]);

  if (!isOpen) return null;

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleanedCategory = form.category.trim();
    if (!cleanedCategory) {
      alert('Please enter or select a category.');
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          ...(form.id ? { id: form.id } : {}),
          brand: form.brand.trim(),
          model: form.model.trim(),
          size: form.size.trim().toUpperCase(),
          category: cleanedCategory,
          sku: form.sku.trim() || null,
          ply_rating: form.ply_rating.trim() || null,
          load_speed_rating: form.load_speed_rating.trim() || null,
          dot_year: form.dot_year.trim() || null,
          unit_price: Number(form.unit_price),
          low_stock_threshold: Number(form.low_stock_threshold),
        },
        editingTire ? null : initialStock
      );
      onClose();
    } catch (err) {
      alert(err?.message || 'Failed to save tire');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-zinc-100">
            {editingTire ? 'Edit Tire' : 'Add New Tire'}
          </h3>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-3 overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Brand</label>
              <input
                list="tire-brands"
                required
                value={form.brand}
                onChange={(e) => setField('brand', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
              <datalist id="tire-brands">
                {(APP_CONFIG.tireBrands || []).map((b) => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Model</label>
              <input
                required
                placeholder="e.g. Hillcrest A/T"
                value={form.model}
                onChange={(e) => setField('model', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Size</label>
              <input
                required
                placeholder="e.g. 265/65R17"
                value={form.size}
                onChange={(e) => setField('size', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Category</label>
              {isCustomCategory ? (
                <div className="flex gap-1.5">
                  <input
                    required
                    autoFocus
                    placeholder="e.g. UHP, Run-Flat"
                    value={form.category}
                    onChange={(e) => setField('category', e.target.value)}
                    className="w-full rounded-lg border border-amber-500/60 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomCategory(false);
                      setField('category', 'AT');
                    }}
                    className="shrink-0 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 text-xs text-zinc-300 hover:bg-zinc-700"
                    title="Back to preset categories"
                  >
                    List
                  </button>
                </div>
              ) : (
                <select
                  value={form.category}
                  onChange={(e) => {
                    if (e.target.value === '__CUSTOM__') {
                      setIsCustomCategory(true);
                      setField('category', '');
                    } else {
                      setField('category', e.target.value);
                    }
                  }}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                >
                  {PRESET_CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                  <option value="__CUSTOM__">+ Custom Category...</option>
                </select>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">SKU</label>
              <input
                placeholder="Optional"
                value={form.sku}
                onChange={(e) => setField('sku', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">PLY Rating</label>
              <input
                placeholder="e.g. 8PR, XL"
                value={form.ply_rating}
                onChange={(e) => setField('ply_rating', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Load / Speed</label>
              <input
                placeholder="e.g. 112T"
                value={form.load_speed_rating}
                onChange={(e) => setField('load_speed_rating', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">DOT Year</label>
              <input
                placeholder="e.g. 2026"
                value={form.dot_year}
                onChange={(e) => setField('dot_year', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Unit Price</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={form.unit_price}
                onChange={(e) => setField('unit_price', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Low Stock Alert (&lt;=)</label>
              <input
                type="number"
                required
                min="0"
                value={form.low_stock_threshold}
                onChange={(e) => setField('low_stock_threshold', e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          {!editingTire && (
            <div className="border-t border-zinc-800 pt-3">
              <p className="mb-2 text-xs font-medium text-zinc-400">Initial Stock</p>
              <div className="grid grid-cols-2 gap-3">
                {branches.map((b) => (
                  <div key={b.id}>
                    <label className="mb-1 block text-xs text-zinc-400">{b.name}</label>
                    <input
                      type="number"
                      min="0"
                      value={initialStock[b.id] ?? 0}
                      onChange={(e) =>
                        setInitialStock({ ...initialStock, [b.id]: Number(e.target.value) })
                      }
                      className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingTire ? 'Save Changes' : 'Add Tire'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}