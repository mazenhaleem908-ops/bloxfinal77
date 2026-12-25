import React, { useMemo, useState } from 'react';
import { Check, Search, Tag, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import { PetArtwork, rarityTextClass } from '../PetArtwork';
import { savePetReferencePrice } from '../../lib/firestoreService';
import {
  ALL_AVAILABILITIES,
  ALL_RARITIES,
  type PetAvailability,
  type PetCatalogItem,
  type PetRarity,
  type UserProfile,
} from '../../types';

interface AdminPricingTabProps {
  user: User;
  profile: UserProfile;
  pets: PetCatalogItem[];
  onRefreshCatalog: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, message?: string) => void;
}

export const AdminPricingTab: React.FC<AdminPricingTabProps> = ({
  user,
  profile,
  pets,
  onRefreshCatalog,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [rarityFilter, setRarityFilter] = useState<PetRarity | 'All'>('All');
  const [visibleCount, setVisibleCount] = useState(40);
  const [drafts, setDrafts] = useState<
    Record<string, { value: string; neon: string; mega: string; availability: PetAvailability }>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pets.filter((p) => {
      if (rarityFilter !== 'All' && p.rarity !== rarityFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !p.rarity.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [pets, search, rarityFilter]);

  const getDraft = (pet: PetCatalogItem) => {
    return (
      drafts[pet.id] || {
        value: String(pet.value ?? 0),
        neon: String(pet.valueNeon ?? 0),
        mega: String(pet.valueMega ?? 0),
        availability: (pet.availability || 'Accepting') as PetAvailability,
      }
    );
  };

  const updateDraft = (
    pet: PetCatalogItem,
    field: 'value' | 'neon' | 'mega' | 'availability',
    val: string,
  ) => {
    const cur = getDraft(pet);
    setDrafts((prev) => ({
      ...prev,
      [pet.id]: { ...cur, [field]: val },
    }));
  };

  const isDirty = (pet: PetCatalogItem) => {
    const d = drafts[pet.id];
    if (!d) return false;
    return (
      Number(d.value) !== (pet.value ?? 0) ||
      Number(d.neon) !== (pet.valueNeon ?? 0) ||
      Number(d.mega) !== (pet.valueMega ?? 0) ||
      d.availability !== (pet.availability || 'Accepting')
    );
  };

  const handleSave = async (pet: PetCatalogItem) => {
    const d = getDraft(pet);
    setSavingId(pet.id);
    try {
      await savePetReferencePrice({
        pet,
        value: parseFloat(d.value) || 0,
        valueNeon: parseFloat(d.neon) || 0,
        valueMega: parseFloat(d.mega) || 0,
        availability: d.availability,
        actorId: user.uid,
        actorName: profile.displayName || 'Admin',
      });
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[pet.id];
        return next;
      });
      onRefreshCatalog();
      onNotify('success', 'Reference updated', `${pet.name} (${d.availability}) saved to Firestore.`);
    } catch (err) {
      onNotify(
        'error',
        'Could not save reference value',
        err instanceof Error ? err.message : 'Please try again.',
      );
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563eb] mb-1">
            <Tag className="w-3.5 h-3.5" />
            Internal Reference Pricing
          </div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Reference Pricing Management
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Manage internal RP reference values used during Bloxistar reviews and pet browsing.
            Changes save directly to Firestore for all users. These are internal reference figures,
            not automated real-money payouts.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setVisibleCount(40);
            }}
            placeholder="Search pets to adjust pricing…"
            className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-9 py-2 text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <select
          value={rarityFilter}
          onChange={(e) => {
            setRarityFilter(e.target.value as PetRarity | 'All');
            setVisibleCount(40);
          }}
          className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700"
        >
          <option value="All">All Rarities</option>
          {ALL_RARITIES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      {/* Pricing Table */}
      <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3.5">Pet</th>
                <th className="px-4 py-3.5">Rarity</th>
                <th className="px-4 py-3.5">Normal (RP)</th>
                <th className="px-4 py-3.5">Neon (RP)</th>
                <th className="px-4 py-3.5">Mega Neon (RP)</th>
                <th className="px-4 py-3.5">Availability</th>
                <th className="px-5 py-3.5 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.slice(0, visibleCount).map((pet) => {
                const draft = getDraft(pet);
                const dirty = isDirty(pet);
                const saving = savingId === pet.id;
                return (
                  <tr key={pet.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 min-w-[200px]">
                        <PetArtwork
                          name={pet.name}
                          imageUrl={pet.imageUrl}
                          svgKey={pet.svgKey}
                          accentColor={pet.accentColor}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate">{pet.name}</p>
                          {pet.valueRank && (
                            <p className="text-[11px] text-slate-400 font-mono">
                              Rank #{pet.valueRank}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-semibold ${rarityTextClass(pet.rarity)}`}>
                        {pet.rarity}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100000"
                        value={draft.value}
                        onChange={(e) => updateDraft(pet, 'value', e.target.value)}
                        className="w-24 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums focus:outline-none focus:border-[#2563eb]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100000"
                        value={draft.neon}
                        onChange={(e) => updateDraft(pet, 'neon', e.target.value)}
                        className="w-24 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums focus:outline-none focus:border-[#2563eb]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100000"
                        value={draft.mega}
                        onChange={(e) => updateDraft(pet, 'mega', e.target.value)}
                        className="w-24 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-mono tabular-nums focus:outline-none focus:border-[#2563eb]"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={draft.availability}
                        onChange={(e) => updateDraft(pet, 'availability', e.target.value)}
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#2563eb]"
                      >
                        {ALL_AVAILABILITIES.map((av) => (
                          <option key={av} value={av}>
                            {av}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={!dirty || saving}
                        onClick={() => handleSave(pet)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                          dirty
                            ? 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]'
                            : 'bg-slate-100 text-slate-400 cursor-default'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {visibleCount < filtered.length && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 40)}
            className="rounded-full bg-yellow-400 px-6 py-2.5 text-xs font-bold text-slate-900 hover:bg-yellow-300 tabular-nums"
          >
            Load More ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
};
