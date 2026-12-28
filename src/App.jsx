import { useState } from 'react';
import { Lock, Unlock, RefreshCw, Building2 } from 'lucide-react';
import { APP_CONFIG } from './config';
import { useInventoryData } from './hooks/useInventoryData';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import RecordSale from './pages/RecordSale';
import MonthlySales from './pages/MonthlySales';
import TireModal from './components/TireModal';
import TransferModal from './components/TransferModal';
import StockInModal from './components/StockInModal';
import StockHistoryModal from './components/StockHistoryModal';
import ManageBranchesModal from './components/ManageBranchesModal';

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'sale', label: 'Record Sale' },
  { id: 'sales', label: 'Monthly Sales' },
];

export default function App() {
  const {
    branches,
    tires,
    inventory,
    sales,
    receipts,
    transfers,
    lowStockAlerts,
    loading,
    error,
    getStock,
    saveBranch,
    saveTire,
    adjustStock,
    receiveStock,
    transferStock,
    recordSale,
    toggleVoidSale,
    refresh,
  } = useInventoryData();

  const [activeTab, setActiveTab] = useState('dashboard');
  const [activeBranchId, setActiveBranchId] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [tireModalOpen, setTireModalOpen] = useState(false);
  const [editingTire, setEditingTire] = useState(null);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [stockInModalOpen, setStockInModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [branchesModalOpen, setBranchesModalOpen] = useState(false);
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const requireAdmin = (actionLabel, callback) => {
    if (!isAdmin) {
      alert(`Unlock Admin PIN in the top bar to ${actionLabel}.`);
      return;
    }
    callback();
  };

  const handlePinToggle = () => {
    if (isAdmin) {
      setIsAdmin(false);
      return;
    }
    const entered = window.prompt('Enter Admin PIN:');
    if (entered === APP_CONFIG.pins.admin) {
      setIsAdmin(true);
      notify('Admin mode unlocked');
    } else if (entered !== null) {
      alert('Incorrect PIN');
    }
  };

  const handleAdjustStockGuarded = async (branchId, tireId, delta) => {
    if (!isAdmin) {
      alert('Unlock Admin PIN in the top bar to manually adjust stock.');
      return;
    }
    await adjustStock(branchId, tireId, delta);
    notify(`Stock updated (${delta > 0 ? `+${delta}` : delta})`);
  };

  const handleToggleVoid = async (sale) => {
    if (!isAdmin) {
      alert('Unlock Admin PIN in the top bar to void or restore sales.');
      return;
    }
    await toggleVoidSale(sale);
    notify(sale.is_voided ? 'Sale restored & stock deducted' : 'Sale voided & stock restored');
  };

  const selectedBranchId = activeBranchId || branches[0]?.id || '';

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt={APP_CONFIG.appName}
              className="h-10 w-auto rounded-md object-contain"
            />
            <div>
              <h1 className="text-lg font-bold tracking-tight text-amber-400">
                {APP_CONFIG.appName}
              </h1>
              <p className="text-xs text-zinc-400">
                Multi-shop stock, transfers &amp; monthly best-sellers
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  Active Shop: {b.name}
                </option>
              ))}
            </select>

            <button
              onClick={refresh}
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800"
              title="Sync now"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            {isAdmin && (
              <button
                onClick={() => setBranchesModalOpen(true)}
                className="flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/25"
              >
                <Building2 className="h-3.5 w-3.5" />
                Shops
              </button>
            )}

            <button
              onClick={handlePinToggle}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium ${
                isAdmin
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              {isAdmin ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {isAdmin ? 'Admin' : 'Staff'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="mx-auto flex max-w-7xl gap-1 px-4">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-2.5 text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'border-amber-500 text-amber-400'
                  : 'border-transparent text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {tab.label}
              {tab.id === 'dashboard' && lowStockAlerts.length > 0 && (
                <span className="ml-2 rounded-full bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-400">
                  {lowStockAlerts.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {toast && (
          <div className="mb-4 rounded-lg border border-amber-500/40 bg-amber-500/15 px-4 py-2 text-sm text-amber-300">
            {toast}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm text-red-300">
            Supabase Error: {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-sm text-zinc-400">Loading tire inventory...</div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard
                branches={branches}
                tires={tires}
                inventory={inventory}
                sales={sales}
                receipts={receipts}
                transfers={transfers}
                lowStockAlerts={lowStockAlerts}
                isAdmin={isAdmin}
                onAdjustStock={handleAdjustStockGuarded}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === 'inventory' && (
              <Inventory
                branches={branches}
                tires={tires}
                getStock={getStock}
                isAdmin={isAdmin}
                onAdjustStock={handleAdjustStockGuarded}
                onAddTire={() =>
                  requireAdmin('add tires', () => {
                    setEditingTire(null);
                    setTireModalOpen(true);
                  })
                }
                onEditTire={(tire) =>
                  requireAdmin('edit tire specs', () => {
                    setEditingTire(tire);
                    setTireModalOpen(true);
                  })
                }
                onOpenTransfer={() => setTransferModalOpen(true)}
                onOpenStockIn={() =>
                  requireAdmin('record stock-in deliveries', () => {
                    setStockInModalOpen(true);
                  })
                }
                onOpenHistory={() => setHistoryModalOpen(true)}
              />
            )}

            {activeTab === 'sale' && (
              <RecordSale
                branches={branches}
                tires={tires}
                getStock={getStock}
                activeBranchId={selectedBranchId}
                onRecordSale={async (payload) => {
                  await recordSale(payload);
                  notify('Sale recorded');
                }}
              />
            )}

            {activeTab === 'sales' && (
              <MonthlySales
                sales={sales}
                branches={branches}
                tires={tires}
                onToggleVoid={handleToggleVoid}
              />
            )}
          </>
        )}
      </main>

      <TireModal
        isOpen={tireModalOpen}
        onClose={() => setTireModalOpen(false)}
        branches={branches}
        editingTire={editingTire}
        onSave={async (tireData, initialStock) => {
          await saveTire(tireData, initialStock);
          notify(tireData.id ? 'Tire updated' : 'Tire added');
        }}
      />

      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        branches={branches}
        tires={tires}
        getStock={getStock}
        onTransfer={async (payload) => {
          await transferStock(payload);
          notify('Stock transferred between shops');
        }}
      />

      <StockInModal
        isOpen={stockInModalOpen}
        onClose={() => setStockInModalOpen(false)}
        branches={branches}
        tires={tires}
        defaultBranchId={selectedBranchId}
        getStock={getStock}
        onReceiveStock={async (payload) => {
          await receiveStock(payload);
          notify('Stock-in recorded');
        }}
      />

      <StockHistoryModal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        branches={branches}
        tires={tires}
        receipts={receipts}
        transfers={transfers}
        defaultBranchId={selectedBranchId}
      />

      <ManageBranchesModal
        isOpen={branchesModalOpen}
        onClose={() => setBranchesModalOpen(false)}
        isAdmin={isAdmin}
        branches={branches}
        onSaveBranch={async (payload) => {
          await saveBranch(payload);
          notify(payload.id ? 'Shop updated' : 'New shop added');
        }}
      />
    </div>
  );
}