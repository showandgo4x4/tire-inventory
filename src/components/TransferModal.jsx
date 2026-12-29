import { useState, useEffect, useMemo, useRef } from 'react';
import { X, ArrowRightLeft, Search, ChevronDown } from 'lucide-react';

export default function TransferModal({
  isOpen,
  onClose,
  branches = [],
  tires = [],
  defaultBranchId = '',
  getStock,
  onTransfer,
}) {
  const [fromBranchId, setFromBranchId] = useState('');
  const [toBranchId, setToBranchId] = useState('');
  const [tireId, setTireId] = useState('');
  const [tireSearch, setTireSearch] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [qty, setQty] = useState(1);
  const [transferredBy, setTransferredBy] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const pickerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const initialFrom =
      defaultBranchId && branches.some((b) => String(b.id) === String(defaultBranchId))
        ? defaultBranchId
        : branches[0]?.id || '';

    const initialTo =
      branches.find((b) => String(b.id) !== String(initialFrom))?.id || '';

    setFromBranchId(initialFrom);
    setToBranchId(initialTo);
    setTireId((prev) =>
      prev && tires.some((t) => String(t.id) === String(prev))
        ? prev
        : tires[0]?.id || ''
    );
    setTireSearch('');
    setDropdownOpen(false);
    setQty(1);
    setError('');
  }, [isOpen, branches, tires, defaultBranchId]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  const selectedTire = useMemo(
    () => tires.find((t) => String(t.id) === String(tireId)) || null,
    [tires, tireId]
  );

  const filteredTires = useMemo(() => {
    const q = tireSearch.trim().toLowerCase();
    if (!q) return tires;
    return tires.filter((t) =>
      [t.brand, t.model, t.size, t.sku, t.category]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }, [tires, tireSearch]);

  if (!isOpen) return null;

  const available = fromBranchId && tireId ? Number(getStock(fromBranchId, tireId) ?? 0) : 0;
  const sameBranch = fromBranchId && toBranchId && String(fromBranchId) === String(toBranchId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!tireId) {
      setError('Please select a tire to transfer.');
      return;
    }
    if (sameBranch) {
      setError('Source and destination shops must be different.');
      return;
    }
    if (Number(qty) <= 0 || Number(qty) > available) {
      setError(`Quantity must be between 1 and ${available}.`);
      return;
    }

    setSaving(true);
    try {
      await onTransfer({
        fromBranchId,
        toBranchId,
        tireId,
        qty: Number(qty),
        transferredBy: transferredBy.trim() || 'Staff',
      });
      setQty(1);
      onClose();
    } catch (err) {
      setError(err?.message || 'Transfer failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-amber-500" />
            <h3 className="text-lg font-semibold text-zinc-100">Transfer Stock</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">From Shop</label>
              <select
                value={fromBranchId}
                onChange={(e) => {
                  const nextFrom = e.target.value;
                  setFromBranchId(nextFrom);
                  if (String(nextFrom) === String(toBranchId)) {
                    const fallbackTo =
                      branches.find((b) => String(b.id) !== String(nextFrom))?.id || '';
                    setToBranchId(fallbackTo);
                  }
                }}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">To Shop</label>
              <select
                value={toBranchId}
                onChange={(e) => setToBranchId(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Searchable Tire Combobox */}
          <div ref={pickerRef} className="relative">
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs text-zinc-400">Tire</label>
              <span className="text-xs text-zinc-400">Available: {available}</span>
            </div>

            <button
              type="button"
              onClick={() => setDropdownOpen((o) => !o)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-left text-sm text-zinc-100 hover:border-zinc-600"
            >
              <span className="truncate">
                {selectedTire
                  ? `${selectedTire.brand} ${selectedTire.model} (${selectedTire.size})`
                  : 'Select a tire...'}
              </span>
              <ChevronDown className="h-4 w-4 shrink-0 text-zinc-400" />
            </button>

            {dropdownOpen && (
              <div className="absolute left-0 right-0 z-20 mt-1.5 rounded-lg border border-zinc-700 bg-zinc-950 shadow-xl">
                <div className="relative border-b border-zinc-800 p-2">
                  <Search className="pointer-events-none absolute left-4 top-4 h-3.5 w-3.5 text-zinc-400" />
                  <input
                    type="text"
                    autoFocus
                    value={tireSearch}
                    onChange={(e) => setTireSearch(e.target.value)}
                    placeholder="Search brand, model, size, or SKU..."
                    className="w-full rounded-md border border-zinc-800 bg-zinc-900 py-1.5 pl-8 pr-7 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-amber-500 focus:outline-none"
                  />
                  {tireSearch && (
                    <button
                      type="button"
                      onClick={() => setTireSearch('')}
                      className="absolute right-4 top-3.5 text-zinc-400 hover:text-zinc-200"
                      title="Clear search"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-zinc-900">
                  {filteredTires.length > 0 ? (
                    filteredTires.map((t) => {
                      const stockHere = fromBranchId ? Number(getStock(fromBranchId, t.id) ?? 0) : 0;
                      const isSelected = String(t.id) === String(tireId);

                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setTireId(t.id);
                            setDropdownOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition ${
                            isSelected
                              ? 'bg-amber-500/15 text-amber-300'
                              : 'text-zinc-200 hover:bg-zinc-900'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {t.brand} {t.model}
                            </div>
                            <div className="font-mono text-[11px] text-zinc-400">
                              {t.size}
                              {t.sku ? ` · ${t.sku}` : ''}
                            </div>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              stockHere > 0
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-zinc-800 text-zinc-500'
                            }`}
                          >
                            {stockHere}
                          </span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-4 text-center text-xs text-zinc-500">
                      No matching tires found.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Quantity</label>
              <input
                type="number"
                min="1"
                max={available || 1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Transferred By</label>
              <input
                type="text"
                placeholder="Staff name"
                value={transferredBy}
                onChange={(e) => setTransferredBy(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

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
              disabled={available <= 0 || sameBranch || saving}
              className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {saving ? 'Transferring...' : 'Confirm Transfer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}