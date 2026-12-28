import { useState, useEffect } from 'react';
import { X, PackagePlus } from 'lucide-react';

export default function StockInModal({
  isOpen,
  onClose,
  branches = [],
  tires = [],
  defaultBranchId = '',
  getStock,
  onReceiveStock,
}) {
  const [branchId, setBranchId] = useState('');
  const [tireId, setTireId] = useState('');
  const [quantity, setQuantity] = useState(4);
  const [supplierName, setSupplierName] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setBranchId(defaultBranchId || branches[0]?.id || '');
    setTireId(tires[0]?.id || '');
    setQuantity(4);
    setSupplierName('');
    setReferenceNo('');
    setNotes('');
  }, [isOpen, defaultBranchId, branches, tires]);

  if (!isOpen) return null;

  const selectedTire = tires.find((t) => t.id === tireId);
  const currentQty = branchId && tireId && getStock ? getStock(branchId, tireId) : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onReceiveStock({
        branch_id: branchId,
        tire_id: tireId,
        quantity: Number(quantity),
        unit_cost: null,
        supplier_name: supplierName.trim() || null,
        reference_no: referenceNo.trim() || null,
        notes: notes.trim() || null,
      });
      onClose();
    } catch (err) {
      alert(err?.message || 'Failed to record stock-in');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-lg rounded-xl border border-zinc-800 bg-zinc-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PackagePlus className="h-5 w-5 text-emerald-400" />
            <h3 className="text-lg font-semibold text-zinc-100">Stock-In / Receiving</h3>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Receiving Shop</label>
              <select
                required
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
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
              <label className="mb-1 block text-xs text-zinc-400">Tire</label>
              <select
                required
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
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">
              Quantity Received (Current: {currentQty})
            </label>
            <input
              type="number"
              required
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-zinc-400">Supplier</label>
              <input
                placeholder="e.g. Distributor / Direct"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-zinc-400">DR / Invoice #</label>
              <input
                placeholder="Optional"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-zinc-400">Notes</label>
            <input
              placeholder="DOT batch, container, etc."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
            />
          </div>

          {selectedTire && (
            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300">
              Projected Stock:{' '}
              <span className="font-semibold text-emerald-400">
                {currentQty + Number(quantity || 0)}
              </span>{' '}
              pcs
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
              className="rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 disabled:opacity-60"
            >
              {saving ? 'Recording...' : 'Confirm Stock-In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}