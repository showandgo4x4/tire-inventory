import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useInventoryData() {
  const [branches, setBranches] = useState([]);
  const [tires, setTires] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      setError(null);
      const [bRes, tRes, iRes, sRes] = await Promise.all([
        supabase.from('branches').select('*').order('code'),
        supabase.from('tires').select('*').order('brand').order('model'),
        supabase.from('inventory').select('*'),
        supabase
          .from('sales')
          .select('*, branches(name, code), tires(brand, model, size)')
          .order('sold_at', { ascending: false }),
      ]);

      if (bRes.error) throw bRes.error;
      if (tRes.error) throw tRes.error;
      if (iRes.error) throw iRes.error;
      if (sRes.error) throw sRes.error;

      setBranches(bRes.data || []);
      setTires(tRes.data || []);
      setInventory(iRes.data || []);
      setSales(sRes.data || []);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();

    // Real-time sync across both shops
    const channel = supabase
      .channel('tire-inventory-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tires' }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  // Quick helper to get stock for a specific tire & branch
  const getStock = (branchId, tireId) => {
    const row = inventory.find((i) => i.branch_id === branchId && i.tire_id === tireId);
    return row ? row.quantity : 0;
  };

  // Computed low-stock alerts
  const lowStockAlerts = inventory
    .map((item) => {
      const tire = tires.find((t) => t.id === item.tire_id);
      const branch = branches.find((b) => b.id === item.branch_id);
      if (!tire || !branch) return null;
      if (item.quantity > tire.low_stock_threshold) return null;
      return {
        id: item.id,
        branchId: branch.id,
        branchName: branch.name,
        tireId: tire.id,
        brand: tire.brand,
        model: tire.model,
        size: tire.size,
        quantity: item.quantity,
        threshold: tire.low_stock_threshold,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.quantity - b.quantity);

  // Add or update a tire in the catalog (and ensure inventory rows exist for both branches)
  const saveTire = async (tireData, initialStockByBranch = {}) => {
    if (tireData.id) {
      const { id, ...updates } = tireData;
      const { error } = await supabase.from('tires').update(updates).eq('id', id);
      if (error) throw error;
    } else {
      const { data: newTire, error } = await supabase
        .from('tires')
        .insert([tireData])
        .select()
        .single();
      if (error) throw error;

      const invRows = branches.map((b) => ({
        branch_id: b.id,
        tire_id: newTire.id,
        quantity: Number(initialStockByBranch[b.id] || 0),
      }));
      const { error: invErr } = await supabase.from('inventory').insert(invRows);
      if (invErr) throw invErr;
    }
    await fetchAll();
  };

  // Adjust stock (+1, -1, or restock amount)
  const adjustStock = async (branchId, tireId, delta) => {
    const existing = inventory.find((i) => i.branch_id === branchId && i.tire_id === tireId);
    const currentQty = existing ? existing.quantity : 0;
    const newQty = Math.max(0, currentQty + delta);

    if (existing) {
      const { error } = await supabase
        .from('inventory')
        .update({ quantity: newQty, updated_at: new Date().toISOString() })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('inventory')
        .insert([{ branch_id: branchId, tire_id: tireId, quantity: newQty }]);
      if (error) throw error;
    }
    await fetchAll();
  };

  // Transfer stock between Shop 1 and Shop 2
  const transferStock = async ({ fromBranchId, toBranchId, tireId, qty, transferredBy }) => {
    if (fromBranchId === toBranchId) throw new Error('Select two different branches.');
    const sourceQty = getStock(fromBranchId, tireId);
    if (qty <= 0 || qty > sourceQty) {
      throw new Error(`Insufficient stock. Available: ${sourceQty}`);
    }

    await adjustStock(fromBranchId, tireId, -qty);
    await adjustStock(toBranchId, tireId, qty);

    const { error } = await supabase.from('stock_transfers').insert([
      {
        from_branch_id: fromBranchId,
        to_branch_id: toBranchId,
        tire_id: tireId,
        qty,
        transferred_by: transferredBy || 'Staff',
      },
    ]);
    if (error) throw error;
    await fetchAll();
  };

  // Record a sale & automatically deduct stock
  const recordSale = async ({ branchId, tireId, qty, unitPrice, staffName, customerName }) => {
    const currentQty = getStock(branchId, tireId);
    if (qty <= 0 || qty > currentQty) {
      throw new Error(`Not enough stock. Only ${currentQty} left in this shop.`);
    }

    const { error: saleErr } = await supabase.from('sales').insert([
      {
        branch_id: branchId,
        tire_id: tireId,
        qty,
        unit_price: unitPrice,
        staff_name: staffName || 'Staff',
        customer_name: customerName || 'Walk-in',
      },
    ]);
    if (saleErr) throw saleErr;

    await adjustStock(branchId, tireId, -qty);
  };

  // Void or restore a sale (and return/deduct stock accordingly)
  const toggleVoidSale = async (sale) => {
    const newVoided = !sale.is_voided;
    const { error } = await supabase
      .from('sales')
      .update({ is_voided: newVoided })
      .eq('id', sale.id);
    if (error) throw error;

    // Restore stock if voiding; deduct again if un-voiding
    await adjustStock(sale.branch_id, sale.tire_id, newVoided ? sale.qty : -sale.qty);
  };

  return {
    branches,
    tires,
    inventory,
    sales,
    lowStockAlerts,
    loading,
    error,
    getStock,
    saveTire,
    adjustStock,
    transferStock,
    recordSale,
    toggleVoidSale,
    refresh: fetchAll,
  };
}