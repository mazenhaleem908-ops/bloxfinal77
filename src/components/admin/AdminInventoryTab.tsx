import React, { useMemo, useState } from 'react';
import { Package, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { PetArtwork, PetAttributeBadges, rarityTextClass } from '../PetArtwork';
import { deleteInventoryItem, saveInventoryItem } from '../../lib/firestoreService';
import {
  ALL_INVENTORY_STATUSES,
  ALL_NEONS,
  ALL_POTIONS,
  NEON_AGES,
  NORMAL_AGES,
  type InventoryItem,
  type InventoryStatus,
  type NeonType,
  type PetAge,
  type PetCatalogItem,
  type PotionType,
  type UserProfile,
} from '../../types';

interface AdminInventoryTabProps {
  user: User;
  profile: UserProfile;
  pets: PetCatalogItem[];
  inventory: InventoryItem[];
  onRefreshInventory: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

const INV_STATUS_CLASSES: Record<InventoryStatus, string> = {
  'In Stock': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Reserved: 'bg-yellow-50 text-amber-800 border-yellow-300',
  Completed: 'bg-blue-50 text-blue-700 border-blue-200',
  Hold: 'bg-slate-100 text-slate-600 border-slate-200',
};

export const AdminInventoryTab: React.FC<AdminInventoryTabProps> = ({
  user,
  profile,
  pets,
  inventory,
  onRefreshInventory,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<InventoryStatus | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);

  const [petSearch, setPetSearch] = useState('');
  const [selectedPet, setSelectedPet] = useState<PetCatalogItem | null>(null);
  const [potion, setPotion] = useState<PotionType>('Normal');
  const [neonType, setNeonType] = useState<NeonType>('Normal');
  const [age, setAge] = useState<PetAge>('Newborn');
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState<InventoryStatus>('In Stock');
  const [sourceReq, setSourceReq] = useState('');
  const [refValue, setRefValue] = useState('0');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (
        q &&
        !item.petName.toLowerCase().includes(q) &&
        !(item.sourceRequestNumber || '').toLowerCase().includes(q) &&
        !(item.notes || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, search, statusFilter]);

  const kpis = useMemo(() => {
    const totalUnits = inventory.reduce((s, i) => s + (i.quantity || 1), 0);
    const inStock = inventory
      .filter((i) => i.status === 'In Stock')
      .reduce((s, i) => s + (i.quantity || 1), 0);
    const reserved = inventory
      .filter((i) => i.status === 'Reserved')
      .reduce((s, i) => s + (i.quantity || 1), 0);
    const totalRefRp = inventory.reduce(
      (s, i) => s + (i.referenceValue || 0) * (i.quantity || 1),
      0,
    );
    return { totalUnits, inStock, reserved, totalRefRp: Math.round(totalRefRp * 10) / 10 };
  }, [inventory]);

  const openCreate = () => {
    setEditingItem(null);
    setPetSearch('');
    const starter = pets[0] || null;
    setSelectedPet(starter);
    setPotion('Normal');
    setNeonType('Normal');
    setAge('Newborn');
    setQuantity(1);
    setStatus('In Stock');
    setSourceReq('');
    setRefValue(String(starter?.value ?? 0));
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditingItem(item);
    setPetSearch('');
    setSelectedPet(
      pets.find((p) => p.id === item.petId) || {
        id: item.petId,
        name: item.petName,
        rarity: item.rarity,
        categoryId: 'cat_safari',
        imageUrl: item.imageUrl,
        svgKey: item.svgKey,
        accentColor: item.accentColor,
        availableAttributes: [],
        isPopular: false,
        active: true,
        value: item.referenceValue ?? 0,
      },
    );
    setPotion(item.potion);
    setNeonType(item.neonType);
    setAge(item.age);
    setQuantity(item.quantity);
    setStatus(item.status);
    setSourceReq(item.sourceRequestNumber || '');
    setRefValue(String(item.referenceValue ?? 0));
    setNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPet) {
      onNotify('error', 'Select a pet', 'Please choose a pet from the catalog.');
      return;
    }
    setSaving(true);
    try {
      await saveInventoryItem(
        {
          petId: selectedPet.id,
          petName: selectedPet.name,
          rarity: selectedPet.rarity,
          imageUrl: selectedPet.imageUrl || '',
          svgKey: selectedPet.svgKey || 'cat',
          accentColor: selectedPet.accentColor,
          potion,
          neonType,
          age,
          quantity,
          status,
          sourceRequestNumber: sourceReq.trim(),
          referenceValue: parseFloat(refValue) || 0,
          notes: notes.trim(),
        },
        editingItem?.id || null,
        user.uid,
        profile.displayName || 'Admin',
      );
      setModalOpen(false);
      onRefreshInventory();
      onNotify('success', editingItem ? 'Inventory updated' : 'Added to inventory', selectedPet.name);
    } catch (err) {
      onNotify(
        'error',
        'Could not save inventory item',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const pickablePets = useMemo(() => {
    const q = petSearch.trim().toLowerCase();
    return pets
      .filter((p) => !q || p.name.toLowerCase().includes(q))
      .slice(0, 12);
  }, [pets, petSearch]);


  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] mb-1">
            <Package className="w-3.5 h-3.5" />
            Admin-Only Ledger
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Private Inventory Management
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Strictly private to Bloxistar administrators. Track reviewed and acquired Adopt Me pets,
            quantities, and linked request numbers.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#2563eb] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#1d4ed8]"
        >
          <Plus className="w-4 h-4" />
          Add Inventory Item
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Units', value: kpis.totalUnits, bg: 'bg-[#eff6ff]/70' },
          { label: 'In Stock', value: kpis.inStock, bg: 'bg-emerald-50/70' },
          { label: 'Reserved', value: kpis.reserved, bg: 'bg-[#fefce8]/80' },
          { label: 'Reference RP Total', value: kpis.totalRefRp, bg: 'bg-slate-100/80' },
        ].map((k) => (
          <div key={k.label} className={`rounded-3xl border border-slate-100 p-5 ${k.bg}`}>
            <p className="text-[11px] font-semibold text-slate-600">{k.label}</p>
            <p className="font-display text-3xl font-bold text-slate-900 mt-1 tabular-nums">
              {k.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search pet, request #, or notes…"
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-4 py-2 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as InventoryStatus | 'All')}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700"
        >
          <option value="All">All Statuses</option>
          {ALL_INVENTORY_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center space-y-2">
          <p className="font-display text-lg font-semibold text-slate-900">
            No private inventory entries yet
          </p>
          <p className="text-xs text-slate-500">
            Add pets manually above or click “→ Inventory” on any submission row inside Requests.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-slate-200 bg-white p-4 flex flex-col gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="relative shrink-0">
                  <PetArtwork
                    name={item.petName}
                    imageUrl={item.imageUrl}
                    svgKey={item.svgKey}
                    accentColor={item.accentColor}
                    neonType={item.neonType}
                    size="md"
                  />
                  <PetAttributeBadges
                    potion={item.potion}
                    neonType={item.neonType}
                    size="xs"
                    className="absolute -bottom-1.5 left-1/2 -translate-x-1/2"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-semibold ${rarityTextClass(item.rarity)}`}>
                      {item.rarity}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${INV_STATUS_CLASSES[item.status]}`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="font-display text-base font-bold text-slate-900 truncate mt-0.5">
                    {item.quantity}× {item.petName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.referenceValue ? ` · ${item.referenceValue} RP` : ''}
                  </p>
                </div>
              </div>

              {(item.sourceRequestNumber || item.notes) && (
                <div className="rounded-2xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
                  {item.sourceRequestNumber && (
                    <p className="font-mono font-semibold text-[#2563eb]">
                      Source: {item.sourceRequestNumber}
                    </p>
                  )}
                  {item.notes && <p className="line-clamp-2">{item.notes}</p>}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteInventoryItem(
                      item.id,
                      item.petName,
                      user.uid,
                      profile.displayName || 'Admin',
                    );
                    onRefreshInventory();
                    onNotify('info', 'Removed from inventory', item.petName);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="w-3 h-3" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Inventory Editor Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-blue-100 p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-slate-900">
                {editingItem ? 'Edit Inventory Item' : 'Add Pet to Private Inventory'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!editingItem && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Choose Pet</label>
                <input
                  type="text"
                  value={petSearch}
                  onChange={(e) => setPetSearch(e.target.value)}
                  placeholder="Search 862 pets…"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto">
                  {pickablePets.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPet(p);
                        setRefValue(String(p.value ?? 0));
                      }}
                      className={`p-2 rounded-xl border text-left transition-colors ${
                        selectedPet?.id === p.id
                          ? 'border-[#2563eb] bg-blue-50'
                          : 'border-slate-200 hover:border-blue-200'
                      }`}
                    >
                      <p className="text-[11px] font-semibold text-slate-900 truncate">{p.name}</p>
                      <p className="text-[10px] text-slate-500">{p.value ?? 0} RP</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Potion</label>
                <select
                  value={potion}
                  onChange={(e) => setPotion(e.target.value as PotionType)}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white"
                >
                  {ALL_POTIONS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Neon</label>
                <select
                  value={neonType}
                  onChange={(e) => {
                    const next = e.target.value as NeonType;
                    setNeonType(next);
                    setAge(next === 'Normal' ? NORMAL_AGES[0] : NEON_AGES[0]);
                  }}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white"
                >
                  {ALL_NEONS.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Quantity</label>
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as InventoryStatus)}
                  className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs bg-white"
                >
                  {ALL_INVENTORY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ref Value (RP)</label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100000}
                  value={refValue}
                  onChange={(e) => setRefValue(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Source Request # (Optional)
              </label>
              <input
                type="text"
                maxLength={32}
                value={sourceReq}
                onChange={(e) => setSourceReq(e.target.value)}
                placeholder="e.g. BLX-A1B2C3"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Private Notes (Optional)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Internal notes only visible to Bloxistar admins…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-slate-200 px-5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#2563eb] px-6 py-2 text-xs font-bold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
              >
                {saving ? 'Saving…' : 'Save Item'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
