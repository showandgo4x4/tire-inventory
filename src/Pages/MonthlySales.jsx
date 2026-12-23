import { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { RotateCcw, Ban, TrendingUp, Download } from 'lucide-react';
import { APP_CONFIG } from '../config';

// Helper to safely escape CSV fields for Excel
const escapeCSV = (value) => {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export default function MonthlySales({ sales, branches, onToggleVoid }) {
  const currentMonth = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [branchFilter, setBranchFilter] = useState('ALL');

  const monthSales = useMemo(() => {
    return sales.filter((s) => {
      const sMonth = s.sold_at.slice(0, 7);
      const matchMonth = sMonth === selectedMonth;
      const matchBranch = branchFilter === 'ALL' || s.branch_id === branchFilter;
      return matchMonth && matchBranch;
    });
  }, [sales, selectedMonth, branchFilter]);

  const activeSales = useMemo(() => monthSales.filter((s) => !s.is_voided), [monthSales]);

  const totalUnits = activeSales.reduce((acc, s) => acc + s.qty, 0);
  const totalRevenue = activeSales.reduce((acc, s) => acc + Number(s.total_amount), 0);

  // Aggregate best-selling tires for the chart
  const bestSellers = useMemo(() => {
    const map = {};
    activeSales.forEach((s) => {
      const label = s.tires
        ? `${s.tires.brand} ${s.tires.model} (${s.tires.size})`
        : 'Unknown Tire';
      if (!map[label]) {
        map[label] = { name: label, units: 0, revenue: 0 };
      }
      map[label].units += s.qty;
      map[label].revenue += Number(s.total_amount);
    });
    return Object.values(map)
      .sort((a, b) => b.units - a.units)
      .slice(0, 8);
  }, [activeSales]);

  // Export filtered sales to Excel-friendly CSV
  const handleExportCSV = () => {
    if (monthSales.length === 0) return;

    const headers = [
      'Date',
      'Shop',
      'Brand',
      'Model',
      'Size',
      'Quantity',
      'Unit Price',
      'Total Amount',
      'Staff',
      'Customer',
      'Status',
    ];

    const rows = monthSales.map((s) => [
      new Date(s.sold_at).toLocaleString(),
      s.branches?.name || '',
      s.tires?.brand || '',
      s.tires?.model || '',
      s.tires?.size || '',
      s.qty,
      Number(s.unit_price).toFixed(2),
      Number(s.total_amount).toFixed(2),
      s.staff_name || '',
      s.customer_name || 'Walk-in',
      s.is_voided ? 'VOIDED' : 'ACTIVE',
    ]);

    // Blank spacer + Active Totals row for quick Excel review
    rows.push([]);
    rows.push([
      'TOTAL (ACTIVE ONLY)',
      '',
      '',
      '',
      '',
      totalUnits,
      '',
      totalRevenue.toFixed(2),
      '',
      '',
      '',
    ]);

    const csvContent =
      '\uFEFF' + // UTF-8 BOM for proper Excel encoding
      [headers, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const branchLabel =
      branchFilter === 'ALL'
        ? 'all-shops'
        : (branches.find((b) => b.id === branchFilter)?.code || 'shop').toLowerCase();

    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tire-sales-${selectedMonth}-${branchLabel}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Filters & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          />
          <select
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
          >
            <option value="ALL">All Shops</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <button
            onClick={handleExportCSV}
            disabled={monthSales.length === 0}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-100 transition hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50"
            title="Download filtered sales as CSV for Excel"
          >
            <Download className="h-4 w-4 text-amber-400" />
            Export CSV
          </button>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2">
            <span className="text-zinc-400">Units Sold: </span>
            <span className="font-bold text-zinc-100">{totalUnits}</span>
          </div>
          <div className="rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2">
            <span className="text-zinc-400">Revenue: </span>
            <span className="font-bold text-amber-400">
              {APP_CONFIG.currency}
              {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Best-Sellers Chart */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-amber-500" />
          <h3 className="font-semibold text-zinc-100">Most Sellable Tires ({selectedMonth})</h3>
        </div>

        {bestSellers.length > 0 ? (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={bestSellers} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                <XAxis type="number" stroke="#a1a1aa" allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={180}
                  stroke="#d4d4d8"
                  tick={{ fontSize: 11 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#3f3f46',
                    borderRadius: '8px',
                  }}
                />
                <Bar dataKey="units" name="Units Sold" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="py-10 text-center text-sm text-zinc-500">
            No sales recorded for {selectedMonth}.
          </p>
        )}
      </div>

      {/* Sales Log Table */}
      <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/60">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900 text-xs uppercase text-zinc-400">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Shop</th>
              <th className="px-4 py-3">Tire</th>
              <th className="px-4 py-3 text-center">Qty</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3">Staff</th>
              <th className="px-4 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {monthSales.map((s) => (
              <tr
                key={s.id}
                className={
                  s.is_voided
                    ? 'bg-red-950/15 text-zinc-500 line-through'
                    : 'hover:bg-zinc-800/40'
                }
              >
                <td className="px-4 py-3 text-xs">
                  {new Date(s.sold_at).toLocaleDateString()}
                </td>
                <td className="px-4 py-3">{s.branches?.name}</td>
                <td className="px-4 py-3">
                  {s.tires?.brand} {s.tires?.model}{' '}
                  <span className="text-xs text-zinc-400">({s.tires?.size})</span>
                </td>
                <td className="px-4 py-3 text-center font-semibold">{s.qty}</td>
                <td className="px-4 py-3 text-right font-medium text-amber-400">
                  {APP_CONFIG.currency}
                  {Number(s.total_amount).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-xs">{s.staff_name}</td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => onToggleVoid(s)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium no-underline transition ${
                      s.is_voided
                        ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                        : 'bg-red-500/15 text-red-400 hover:bg-red-500/25'
                    }`}
                  >
                    {s.is_voided ? (
                      <>
                        <RotateCcw className="h-3 w-3" /> Restore
                      </>
                    ) : (
                      <>
                        <Ban className="h-3 w-3" /> Void
                      </>
                    )}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}