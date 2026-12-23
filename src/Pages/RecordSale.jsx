import { useState } from 'react';
import { ShoppingCart, CheckCircle2, AlertCircle } from 'lucide-react';
import { APP_CONFIG } from '../config';

export default function RecordSale({ branches, tires, getStock, onRecordSale, activeBranchId }) {
  const [branchId, setBranchId] = useState(activeBranchId || branches[0]?.id || '');
  const [tireId, setTireId] = useState(tires[0]?.id || '');
  const [qty, setQty] = useState(1);
  const [unitPrice, setUnitPrice] = useState('');
  const [staffName, setStaffName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [status, setStatus] = useState({ type: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const selectedTire = tires.find((t) => t.id === tireId);
  const availableStock = branchId && tireId ? getStock(branchId, tireId) : 0;
  const effectivePrice = unitPrice !== '' ? Number(unitPrice) : Number(selectedTire?.unit_price || 0);
  const totalAmount = effectivePrice * Number(qty || 0);

  const handleTireChange = (newId) => {
    setTireId(newId);
    const found = tires.find((t) => t.id === newId);
    setUnitPrice(found ? found.unit_price : '');
    setStatus({ type: '', message: '' });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', message: '' });
    if (!branchId || !tireId) {
      setStatus({ type: 'error', message: 'Please select a branch and a tire.' });
      return;
    }

    try {
      setSubmitting(true);
      await onRecordSale({
        branchId,
        tireId,
        qty: Number(qty),
        unitPrice: effectivePrice,
        staffName: staffName.trim() || 'Staff',
        customerName: customerName.trim() || 'Walk-in',
      });
      setStatus({ type: 'success', message: 'Sale recorded and stock deducted!' });
      setQty(1);
      setCustomerName('');
    } catch (err) {
      setStatus({ type: 'error', message: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-zinc-800 bg-zinc-900/70 p-6">
      <div className="mb-5 flex items-center gap-2">
        <ShoppingCart className="h-5 w-5 text-amber-500" />
        <h2 className="text-lg font-semibold text-zinc-100">Record Tire Sale</h2>
      </div>

      {status.message && (
        <div
          className={`mb-4 flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
            status.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
              : 'border-red-500/40 bg-red-500/10 text-red-400'
          }`}
        >
          {status.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{status.message}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Shop / Branch</label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Staff Name</label>
            <input
              type="text"
              placeholder="e.g. Mark"
              value={staffName}
              onChange={(e) => setStaffName(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-zinc-400">Select Tire</label>
            <span
              className={`text-xs font-semibold ${
                availableStock <= (selectedTire?.low_stock_threshold ?? 4)
                  ? 'text-red-400'
                  : 'text-emerald-400'
              }`}
            >
              In stock: {availableStock} pcs
            </span>
          </div>
          <select
            value={tireId}
            onChange={(e) => handleTireChange(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            {tires.map((t) => (
              <option key={t.id} value={t.id}>
                {t.brand} {t.model} ({t.size}) — {APP_CONFIG.currency}
                {Number(t.unit_price).toLocaleString()}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">Quantity</label>
            <input
              type="number"
              min="1"
              max={availableStock || 1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-400">
              Unit Price ({APP_CONFIG.currency})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={unitPrice !== '' ? unitPrice : selectedTire?.unit_price || ''}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-zinc-400">
            Customer Name (Optional)
          </label>
          <input
            type="text"
            placeholder="Walk-in"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-3">
          <span className="text-sm text-zinc-400">Total Amount</span>
          <span className="text-xl font-bold text-amber-400">
            {APP_CONFIG.currency}
            {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting || availableStock <= 0}
          className="w-full rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Saving...' : 'Complete Sale & Deduct Stock'}
        </button>
      </form>
    </div>
  );
}