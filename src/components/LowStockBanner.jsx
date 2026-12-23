import { AlertTriangle, Plus } from 'lucide-react';

export default function LowStockBanner({ alerts, onRestock }) {
  if (!alerts || alerts.length === 0) return null;

  return (
    <div className="rounded-xl border border-red-500/40 bg-red-950/25 p-4">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-red-400">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <h3 className="text-sm font-semibold">
            Low Stock Reminders ({alerts.length} {alerts.length === 1 ? 'item' : 'items'})
          </h3>
        </div>
        <span className="text-xs text-red-300/80">At or below alert threshold</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {alerts.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between rounded-lg border border-red-500/25 bg-zinc-950/80 px-3 py-2"
          >
            <div className="min-w-0 pr-2">
              <div className="truncate text-sm font-medium text-zinc-100">
                {item.brand} {item.model}
              </div>
              <div className="text-xs text-zinc-400">
                {item.size} · <span className="text-zinc-300">{item.branchName}</span>
              </div>
              <div className="mt-0.5 text-xs font-semibold text-red-400">
                {item.quantity} left (min {item.threshold})
              </div>
            </div>

            <button
              onClick={() => onRestock(item.branchId, item.tireId, 4)}
              className="flex shrink-0 items-center gap-1 rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800"
              title="Restock +4 pcs (1 set)"
            >
              <Plus className="h-3.5 w-3.5 text-amber-400" />4
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}