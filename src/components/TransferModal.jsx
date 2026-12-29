import { useState, useEffect } from 'react';
import { X, ArrowRightLeft } from 'lucide-react';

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
  const [qty, setQty] = useState(1);
  const [transferredBy, setTransferredBy] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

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
    setQty(1);
    setError('');
  }, [isOpen, branches, tires, defaultBranchId]);

  if (!isOpen) return null;

  const available = fromBranchId && tireId ? Number(getStock(fromBranchId, tireId) ?? 0) : 0;
  const sameBranch = fromBranchId && toBranchId && String(fromBranchId) === String(toBranchId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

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
                    const fallbackTo = branches.find((b) => String(b.id) !== String(nextFrom))?.id || '';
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

          <div>
            <div className="mb-1 flex justify-between">
              <label className="text-xs text-zinc-400">Tire</label>
              <span className="text-xs text-zinc-400">Available: {available}</span>
            </div>
            <select
              value={tireId}
              onChange={(e) => setTireId(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            >
              {tires.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.brand} {t.model} ({t.size})
                </option>
              ))}
            </select>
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