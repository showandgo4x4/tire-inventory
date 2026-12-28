import { useState, useEffect } from 'react';
import { X, Building2, Plus, Check, Pencil, ShieldAlert } from 'lucide-react';

export default function ManageBranchesModal({
  isOpen,
  onClose,
  isAdmin = false,
  branches = [],
  onSaveBranch,
}) {
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setNewCode('');
    setNewName('');
    setEditingId(null);
    setEditCode('');
    setEditName('');
    setErrMsg('');
  }, [isOpen]);

  if (!isOpen) return null;

  const startEdit = (branch) => {
    setErrMsg('');
    setEditingId(branch.id);
    setEditCode(branch.code || '');
    setEditName(branch.name || '');
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!isAdmin) return;
    setBusy(true);
    setErrMsg('');
    try {
      await onSaveBranch({ code: newCode, name: newName });
      setNewCode('');
      setNewName('');
    } catch (err) {
      setErrMsg(err?.message || 'Failed to add shop.');
    } finally {
      setBusy(false);
    }
  };

  const handleRename = async (e) => {
    e.preventDefault();
    if (!isAdmin || !editingId) return;
    setBusy(true);
    setErrMsg('');
    try {
      await onSaveBranch({ id: editingId, code: editCode, name: editName });
      setEditingId(null);
    } catch (err) {
      setErrMsg(err?.message || 'Failed to update shop.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-amber-400" />
            <h3 className="text-lg font-semibold text-zinc-100">Manage Shops</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto p-5">
          {!isAdmin ? (
            <div className="flex items-center gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
              <ShieldAlert className="h-5 w-5 shrink-0" />
              <span>Unlock Admin PIN in the top bar to add or rename shops.</span>
            </div>
          ) : (
            <form
              onSubmit={handleAdd}
              className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4"
            >
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Add New Shop
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Code (e.g. SHOP3)"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-sm text-zinc-100 focus:border-amber-500 focus:outline-none"
                />
                <input
                  required
                  placeholder="Shop Name (e.g. Bagacay Branch)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 focus:border-amber-500 focus:outline-none sm:col-span-2"
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-zinc-500">
                  Automatically initializes 0-stock rows for existing tires.
                </span>
                <button
                  type="submit"
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {busy ? 'Saving...' : 'Add Shop'}
                </button>
              </div>
            </form>
          )}

          {errMsg && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2.5 text-sm text-red-300">
              {errMsg}
            </div>
          )}

          {/* Existing Shops */}
          <div className="overflow-hidden rounded-xl border border-zinc-800">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Shop Name</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {branches.map((branch) => {
                  const isEditing = editingId === branch.id;
                  return (
                    <tr key={branch.id} className="hover:bg-zinc-800/40">
                      <td className="px-4 py-3 font-mono text-xs text-amber-300">
                        {isEditing ? (
                          <input
                            value={editCode}
                            onChange={(e) => setEditCode(e.target.value)}
                            className="w-28 rounded border border-zinc-700 bg-zinc-950 px-2 py-1 font-mono text-xs text-zinc-100"
                          />
                        ) : (
                          branch.code
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-100">
                        {isEditing ? (
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-sm text-zinc-100"
                          />
                        ) : (
                          branch.name
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={handleRename}
                              disabled={busy}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-semibold text-zinc-950 hover:bg-emerald-400"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Save
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              className="rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            disabled={!isAdmin}
                            onClick={() => startEdit(branch)}
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1 text-xs text-zinc-300 hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
                            title={isAdmin ? 'Rename shop' : 'Admin PIN required'}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Rename
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {branches.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-6 text-center text-zinc-500">
                      No shops found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}