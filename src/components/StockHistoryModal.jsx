import { useState, useMemo, useEffect } from 'react';
import { X, History, PackagePlus, ArrowRightLeft } from 'lucide-react';

export default function StockHistoryModal({
  isOpen,
  onClose,
  branches = [],
  tires = [],
  receipts = [],
  transfers = [],
  defaultBranchId = '',
}) {
  const [tab, setTab] = useState('receipts'); // 'receipts' | 'transfers'
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [tireFilter, setTireFilter] = useState('ALL');

  useEffect(() => {
    if (!isOpen) return;
    setBranchFilter(defaultBranchId || 'ALL');
    setTireFilter('ALL');
  }, [isOpen, defaultBranchId]);

  const tireMap = useMemo(() => {
    const map = new Map();
    tires.forEach((t) => map.set(t.id, t));
    return map;
  }, [tires]);

  const branchMap = useMemo(() => {
    const map = new Map();
    branches.forEach((b) => map.set(b.id, b));
    return map;
  }, [branches]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      const matchesBranch = branchFilter === 'ALL' || r.branch_id === branchFilter;
      const matchesTire = tireFilter === 'ALL' || r.tire_id === tireFilter;
      return matchesBranch && matchesTire;
    });
  }, [receipts, branchFilter, tireFilter]);

  const filteredTransfers = useMemo(() => {
    return transfers.filter((tr) => {
      const matchesBranch =
        branchFilter === 'ALL' ||
        tr.from_branch_id === branchFilter ||
        tr.to_branch_id === branchFilter;
      const matchesTire = tireFilter === 'ALL' || tr.tire_id === tireFilter;
      return matchesBranch && matchesTire;
    });
  }, [transfers, branchFilter, tireFilter]);

  if (!isOpen) return null;

  const formatDate = (value) => {
    if (!value) return '—';
    const d = new Date(value);
    return Number.isNaN(d.getTime())
      ? value
      : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-4xl flex-col rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-semibold text-zinc-100">Stock Movement History</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs & Filters */}
        <div className="flex flex-col gap-3 border-b border-zinc-800 px-5 py-3 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setTab('receipts')}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                tab === 'receipts'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <PackagePlus className="h-4 w-4" />
              Stock-In ({filteredReceipts.length})
            </button>
            <button
              onClick={() => setTab('transfers')}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition ${
                tab === 'transfers'
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <ArrowRightLeft className="h-4 w-4" />
              Transfers ({filteredTransfers.length})
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100"
            >
              <option value="ALL">All Shops</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={tireFilter}
              onChange={(e) => setTireFilter(e.target.value)}
              className="max-w-[260px] rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100"
            >
              <option value="ALL">All Tires</option>
              {tires.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.brand} {t.model} ({t.size})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Body */}
        <div className="overflow-auto p-5">
          {tab === 'receipts' ? (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Shop</th>
                    <th className="px-4 py-3">Tire</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3">Supplier / Ref</th>
                    <th className="px-4 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredReceipts.map((r) => {
                    const tire = r.tires || tireMap.get(r.tire_id);
                    const branch = r.branches || branchMap.get(r.branch_id);
                    return (
                      <tr key={r.id} className="hover:bg-zinc-800/40">
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-400">
                          {formatDate(r.received_at)}
                        </td>
                        <td className="px-4 py-3 text-zinc-200">{branch?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-zinc-100">
                            {tire ? `${tire.brand} ${tire.model}` : 'Unknown Tire'}
                          </div>
                          <div className="font-mono text-xs text-zinc-400">
                            {tire?.size || ''}
                            {tire?.sku ? ` · ${tire.sku}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-400">
                            +{r.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-300">
                          <div>{r.supplier_name || '—'}</div>
                          {r.reference_no && (
                            <div className="font-mono text-zinc-500">Ref: {r.reference_no}</div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-400">{r.notes || '—'}</td>
                      </tr>
                    );
                  })}
                  {filteredReceipts.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                        No stock-in records match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-zinc-800">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-800 bg-zinc-950 text-xs uppercase text-zinc-400">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Route</th>
                    <th className="px-4 py-3">Tire</th>
                    <th className="px-4 py-3 text-center">Qty</th>
                    <th className="px-4 py-3">Transferred By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {filteredTransfers.map((tr) => {
                    const tire = tr.tires || tireMap.get(tr.tire_id);
                    const fromBranch = tr.from_branch || branchMap.get(tr.from_branch_id);
                    const toBranch = tr.to_branch || branchMap.get(tr.to_branch_id);
                    return (
                      <tr key={tr.id} className="hover:bg-zinc-800/40">
                        <td className="whitespace-nowrap px-4 py-3 text-xs text-zinc-400">
                          {formatDate(tr.created_at || tr.transferred_at)}
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-200">
                          <span className="text-zinc-300">{fromBranch?.name || '—'}</span>
                          <span className="mx-1.5 text-amber-400">→</span>
                          <span className="text-emerald-300">{toBranch?.name || '—'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-zinc-100">
                            {tire ? `${tire.brand} ${tire.model}` : 'Unknown Tire'}
                          </div>
                          <div className="font-mono text-xs text-zinc-400">
                            {tire?.size || ''}
                            {tire?.sku ? ` · ${tire.sku}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                            {tr.qty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-zinc-300">
                          {tr.transferred_by || 'Staff'}
                        </td>
                      </tr>
                    );
                  })}
                  {filteredTransfers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-zinc-500">
                        No transfer records match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}