import { useMemo } from 'react';
import { Package, AlertTriangle, TrendingUp, Award } from 'lucide-react';
import LowStockBanner from '../components/LowStockBanner';
import { APP_CONFIG } from '../config';

export default function Dashboard({
  branches,
  tires,
  inventory,
  sales,
  lowStockAlerts,
  onAdjustStock,
  onNavigate,
}) {
  const currentMonth = new Date().toISOString().slice(0, 7);

  const totalUnitsInStock = useMemo(
    () => inventory.reduce((sum, row) => sum + Number(row.quantity || 0), 0),
    [inventory]
  );

  const monthActiveSales = useMemo(
    () => sales.filter((s) => !s.is_voided && s.sold_at.slice(0, 7) === currentMonth),
    [sales, currentMonth]
  );

  const monthUnitsSold = useMemo(
    () => monthActiveSales.reduce((sum, s) => sum + Number(s.qty || 0), 0),
    [monthActiveSales]
  );

  const monthRevenue = useMemo(
    () => monthActiveSales.reduce((sum, s) => sum + Number(s.total_amount || 0), 0),
    [monthActiveSales]
  );

  const topTire = useMemo(() => {
    const counts = {};
    monthActiveSales.forEach((s) => {
      const label = s.tires ? `${s.tires.brand} ${s.tires.model} (${s.tires.size})` : 'Unknown';
      counts[label] = (counts[label] || 0) + s.qty;
    });
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    return entries[0] ? { name: entries[0][0], units: entries[0][1] } : null;
  }, [monthActiveSales]);

  return (
    <div className="space-y-6">
      <LowStockBanner alerts={lowStockAlerts} onRestock={onAdjustStock} />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Total Stock (2 Shops)</span>
            <Package className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-zinc-100">{totalUnitsInStock}</div>
          <div className="mt-1 text-xs text-zinc-500">{tires.length} tire SKUs</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="h-4 w-4 text-red-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-red-400">{lowStockAlerts.length}</div>
          <div className="mt-1 text-xs text-zinc-500">Needs restock or transfer</div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Sold This Month</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-zinc-100">{monthUnitsSold} pcs</div>
          <div className="mt-1 text-xs text-amber-400">
            {APP_CONFIG.currency}
            {monthRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Most Sellable Tire</span>
            <Award className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 truncate text-base font-bold text-zinc-100">
            {topTire ? topTire.name : 'No sales yet'}
          </div>
          <div className="mt-1 text-xs text-zinc-500">
            {topTire ? `${topTire.units} units in ${currentMonth}` : `Month: ${currentMonth}`}
          </div>
        </div>
      </div>

      {/* Branch Stock Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {branches.map((branch) => {
          const branchQty = inventory
            .filter((i) => i.branch_id === branch.id)
            .reduce((sum, i) => sum + Number(i.quantity || 0), 0);
          const branchLowCount = lowStockAlerts.filter((a) => a.branchId === branch.id).length;

          return (
            <div
              key={branch.id}
              className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
            >
              <div>
                <div className="text-xs uppercase tracking-wider text-zinc-500">{branch.code}</div>
                <div className="mt-1 text-lg font-semibold text-zinc-100">{branch.name}</div>
                <div className="mt-2 flex items-center gap-3 text-xs">
                  <span className="text-zinc-300">{branchQty} tires on hand</span>
                  <span className={branchLowCount ? 'text-red-400' : 'text-emerald-400'}>
                    {branchLowCount} low-stock alerts
                  </span>
                </div>
              </div>
              <button
                onClick={() => onNavigate('inventory')}
                className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-700"
              >
                View Stock
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}