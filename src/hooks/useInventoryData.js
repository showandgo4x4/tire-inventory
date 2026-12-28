import { useEffect, useState, useCallback } from 'react';
import { supabase } from '../lib/supabase';

export function useInventoryData() {
  const [branches, setBranches] = useState([]);
  const [tires, setTires] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [sales, setSales] = useState([]);
  const [receipts, setReceipts] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    try {
      setError(null);
      const [bRes, tRes, iRes, sRes, rRes, trRes] = await Promise.all([
        supabase.from('branches').select('*').order('code'),
        supabase.from('tires').select('*').order('brand').order('model'),
        supabase.from('inventory').select('*'),
        supabase
          .from('sales')
          .select('*, branches(name, code), tires(brand, model, size)')
          .order('sold_at', { ascending: false }),
        supabase
          .from('stock_receipts')
          .select('*, branches(name, code), tires(brand, model, size, sku)')
          .order('received_at', { ascending: false })
          .limit(100),
        supabase
          .from('stock_transfers')
          .select(`
            *,
            from_branch:branches!stock_transfers_from_branch_id_fkey(id, name, code),
            to_branch:branches!stock_transfers_to_branch_id_fkey(id, name, code),
            tires(brand, model, size, sku)
          `)
          .order('created_at', { ascending: false })
          .limit(100),
      ]);

      if (bRes.error) throw bRes.error;
      if (tRes.error) throw tRes.error;
      if (iRes.error) throw iRes.error;
      if (sRes.error) throw sRes.error;
      if (rRes.error && rRes.error.code !== '42P01') throw rRes.error;
      if (trRes.error && trRes.error.code !== '42P01') throw trRes.error;

      setBranches(bRes.data || []);
      setTires(tRes.data || []);
      setInventory(iRes.data || []);
      setSales(sRes.data || []);
      setReceipts(rRes.data || []);
      setTransfers(trRes.data || []);
    } catch (err) {
      console.error('Fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();

    const channel = supabase
      .channel('tire-inventory-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'branches' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'inventory' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tires' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_receipts' }, fetchAll)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stock_transfers' }, fetchAll)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchAll]);

  const getStock = (branchId, tireId) => {
    const row = inventory.find((i) => i.branch_id === branchId && i.tire_id === tireId);
    return row ? row.quantity : 0;
  };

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

  const saveBranch = async ({ id, code, name }) => {
    const cleanCode = code.trim().toUpperCase().replace(/\s+/g, '-');
    const cleanName = name.trim();
    if (!cleanCode || !cleanName) {
      throw new Error('Both shop code and name are required.');
    }

    if (id) {
      const { error } = await supabase
        .from('branches')
        .update({ code: cleanCode, name: cleanName })
        .eq('id', id);
      if (error) throw error;
    } else {
      const { data: newBranch, error } = await supabase
        .from('branches')
        .insert([{ code: cleanCode, name: cleanName }])
        .select()
        .single();
      if (error) throw error;

      if (tires.length > 0) {
        const invRows = tires.map((t) => ({
          branch_id: newBranch.id,
          tire_id: t.id,
          quantity: 0,
        }));
        const { error: invErr } = await supabase
          .from('inventory')
          .upsert(invRows, { onConflict: 'branch_id,tire_id', ignoreDuplicates: true });
        if (invErr) throw invErr;
      }
    }

    await fetchAll();
  };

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
        quantity: Number(initialStockByBranch?.[b.id] || 0),
      }));
      const { error: invErr } = await supabase.from('inventory').insert(invRows);
      if (invErr) throw invErr;
    }
    await fetchAll();
  };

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

  const receiveStock = async ({
    branch_id,
    tire_id,
    quantity,
    unit_cost,
    supplier_name,
    reference_no,
    notes,
  }) => {
    const { error } = await supabase.rpc('receive_stock', {
      p_branch_id: branch_id,
      p_tire_id: tire_id,
      p_quantity: Number(quantity),
      p_unit_cost: unit_cost ?? null,
      p_supplier_name: supplier_name ?? null,
      p_reference_no: reference_no ?? null,
      p_notes: notes ?? null,
    });
    if (error) throw error;
    await fetchAll();
  };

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

  const toggleVoidSale = async (sale) => {
    const newVoided = !sale.is_voided;
    const { error } = await supabase
      .from('sales')
      .update({ is_voided: newVoided })
      .eq('id', sale.id);
    if (error) throw error;

    await adjustStock(sale.branch_id, sale.tire_id, newVoided ? sale.qty : -sale.qty);
  };

  return {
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
    refresh: fetchAll,
  };
}