import { useState, useMemo } from 'react';
import {
  Search,
  Plus,
  Minus,
  ArrowRightLeft,
  PackagePlus,
  History,
  Edit2,
  AlertTriangle,
} from 'lucide-react';
import { APP_CONFIG } from '../config';

export default function Inventory({
  branches,
  tires,
  getStock,
  onAdjustStock,
  onAddTire,
  onEditTire,
  onOpenTransfer,
  onOpenStockIn,
  onOpenHistory,
}) {
  const [search, setSearch] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  const brands = useMemo(() => {
    const set = new Set(tires.map((t) => t.brand).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [tires]);

  const categories = useMemo(() => {
    const set = new Set(tires.map((t) => t.category).filter(Boolean));
    return ['ALL', ...Array.from(set).sort()];
  }, [tires]);

  const filteredTires = useMemo(() => {
    return tires.filter((t) => {
      const q = search.toLowerCase();
      const matchesSearch =
        (t.brand || '').toLowerCase().includes(q) ||
        (t.model || '').toLowerCase().includes(q) ||
        (t.size || '').toLowerCase().includes(q) ||
        (t.sku || '').toLowerCase().includes(q);
      const matchesBrand = brandFilter === 'ALL' || t.brand === brandFilter;
      const matchesCategory = categoryFilter === 'ALL' || t.category === categoryFilter;
      const isLowAny = branches.some((b) => getStock(b.id, t.id) <= (t.low_stock_threshold ?? 4));
      const matchesLow = !onlyLowStock || isLowAny;
      return matchesSearch && matchesBrand && matchesCategory && matchesLow;
    });
  }, [tires, branches, search, brandFilter, categoryFilter, onlyLowStock, getStock]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
            <input
              type="text"
              placeholder="Search brand, model, size, or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <select
            value={brandFilter}
            onChange={(e) => setBrandFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {brands.map((b) => (
              <option key={b} value={b}>
                {b === 'ALL' ? 'All Brands' : b}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === 'ALL' ? 'All Types' : c}
              </option>
            ))}
          </select>

          <button
            onClick={() => setOnlyLowStock((v) => !v)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition ${
              onlyLowStock
                ? 'border-red-500/60 bg-red-500/15 text-red-400'
                : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            Low Stock Only
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenHistory}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-800"
          >
            <History className="h-4 w-4" />
            History
          </button>
          <button
            onClick={onOpenStockIn}
            className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/25"
          >
            <PackagePlus className="h-4 w-4" />
            Stock-In
          </button>
          <button
            onClick={onOpenTransfer}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700"
          >
            <ArrowRightLeft className="h-4 w-4" />
            Transfer
          </button>
          <button
            onClick={onAddTire}
            className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400"
          >
            <Plus className="h-4 w-4" />
            Add Tire
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3">Tire</th>
              <th className="px-4 py-3">Size &amp; Specs</th>
              <th className="px-4 py-3">Unit Price</th>
              {branches.map((b) => (
                <th key={b.id} className="px-4 py-3 text-center">
                  {b.name}
                </th>
              ))}
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {filteredTires.map((tire) => (
              <tr key={tire.id} className="hover:bg-zinc-800/40">
                <td className="px-4 py-3">
                  <div className="font-medium text-zinc-100">
                    {tire.brand} {tire.model}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                    {tire.category && <span>{tire.category}</span>}
                    {tire.sku && (
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300">
                        {tire.sku}
                      </span>
                    )}
                    {tire.dot_year && (
                      <span className="rounded border border-zinc-700 px-1.5 py-0.5 text-[11px] text-zinc-300">
                        DOT {tire.dot_year}
                      </span>
                    )}
                  </div>
                </td>

                <td className="px-4 py-3">
                  <div className="font-mono text-zinc-200">{tire.size}</div>
                  {(tire.ply_rating || tire.load_speed_rating) && (
                    <div className="mt-0.5 flex flex-wrap gap-1 text-[11px] text-zinc-400">
                      {tire.ply_rating && (
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-400">
                          {tire.ply_rating}
                        </span>
                      )}
                      {tire.load_speed_rating && (
                        <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-zinc-300">
                          {tire.load_speed_rating}
                        </span>
                      )}
                    </div>
                  )}
                </td>

                <td className="px-4 py-3 text-zinc-200">
                  {APP_CONFIG.currency}
                  {Number(tire.unit_price || 0).toLocaleString()}
                </td>

                {branches.map((b) => {
                  const qty = getStock(b.id, tire.id);
                  const isLow = qty <= (tire.low_stock_threshold ?? 4);
                  const incompleteSet = qty > 0 && qty < 4;

                  return (
                    <td key={b.id} className="px-4 py-3">
                      <div className="flex flex-col items-center gap-1">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => onAdjustStock(b.id, tire.id, -1)}
                            className="rounded border border-zinc-700 p-1 text-zinc-300 hover:bg-zinc-700"
                            title="Remove 1"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span
                            className={`min-w-[2.5rem] rounded-full px-2 py-0.5 text-center text-xs font-bold ${
                              isLow
                                ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                                : 'bg-emerald-500/15 text-emerald-400'
                            }`}
                          >
                            {qty}
                          </span>
                          <button
                            onClick={() => onAdjustStock(b.id, tire.id, 1)}
                            className="rounded border border-zinc-700 p-1 text-zinc-300 hover:bg-zinc-700"
                            title="Add 1"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {incompleteSet && (
                          <span className="text-[10px] text-amber-400">
                            &lt; 1 set (4)
                          </span>
                        )}
                      </div>
                    </td>
                  );
                })}

                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onEditTire(tire)}
                    className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-700 hover:text-white"
                    title="Edit Tire"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
            {filteredTires.length === 0 && (
              <tr>
                <td
                  colSpan={4 + branches.length}
                  className="px-4 py-8 text-center text-zinc-500"
                >
                  No tires match your filter.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}