import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Search, Trash2, X } from 'lucide-react';
import { PetArtwork } from './PetArtwork';
import { PetTile } from './PetTile';
import { DEFAULT_ACCESSORIES } from '../data/petCatalog';

const PET_WEAR: PetCatalogItem[] = DEFAULT_ACCESSORIES.map((a) => ({
  id: a.id,
  name: a.name,
  rarity: a.rarity,
  categoryId: 'cat_petwear',
  imageUrl: a.imageUrl,
  svgKey: 'cat',
  accentColor: 'blue',
  availableAttributes: ['Normal'],
  isPopular: false,
  active: true,
}));
import {
  type NeonType,
  type PetCatalogItem,
  type PetCategory,
  type PotionType,
  type SelectedPetSlot,
} from '../types';

interface PetSelectorModalProps {
  open: boolean;
  onClose: () => void;
  pets: PetCatalogItem[];
  categories: PetCategory[];
  recentPetIds: string[];
  existingSlot: SelectedPetSlot | null;
  pageIndex: number;
  slotIndex: number;
  onSaveSlot: (slot: SelectedPetSlot, qty: number) => void;
  freeSlots: number;
  onRemoveSlot: (slotKey: string) => void;
}

export const PetSelectorModal: React.FC<PetSelectorModalProps> = ({
  open,
  onClose,
  pets,
  recentPetIds,
  existingSlot,
  pageIndex,
  slotIndex,
  onSaveSlot,
  onRemoveSlot,
  freeSlots,
}) => {
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(48);
  const [picked, setPicked] = useState<PetCatalogItem | null>(null);
  const [tab, setTab] = useState<'pets' | 'wear'>('pets');

  useEffect(() => {
    if (!open) return;
    setSearch(existingSlot?.petName || '');
    const wear = existingSlot?.categoryId === 'cat_petwear';
    setTab(wear ? 'wear' : 'pets');
    setPicked(existingSlot ? (wear ? PET_WEAR : pets).find((p) => p.id === existingSlot.petId) || null : null);
  }, [open, existingSlot, pets]);

  useEffect(() => setShown(48), [search, tab, open]);

  const recentPets = useMemo(() => {
    return recentPetIds
      .map((id) => pets.find((p) => p.id === id && p.active))
      .filter((p): p is PetCatalogItem => Boolean(p))
      .slice(0, 6);
  }, [recentPetIds, pets]);

  const filteredPets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (tab === 'wear' ? PET_WEAR : pets).filter(
      (pet) => pet.active && (!q || pet.name.toLowerCase().includes(q)),
    );
  }, [pets, search, tab]);

  const handleSelect = (pet: PetCatalogItem, potion: PotionType, neonType: NeonType, qty: number) => {
    onSaveSlot(
      {
        slotKey: `${pageIndex}-${slotIndex}`,
        pageIndex,
        slotIndex,
        petId: pet.id,
        petName: pet.name,
        rarity: pet.rarity,
        categoryId: pet.categoryId,
        imageUrl: pet.imageUrl,
        svgKey: pet.svgKey,
        accentColor: pet.accentColor,
        potion,
        neonType,
        // Age is no longer asked; the database still requires the field.
        age: neonType === 'Normal' ? 'Newborn' : 'Reborn',
      },
      qty,
    );
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="blx-overlay fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Select a pet"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="blx-sheet w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-white border border-blue-100 overflow-hidden"
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="min-w-0">
                  <h2 className="font-display text-xl font-bold text-slate-900 truncate">
                    Choose a Pet
                  </h2>
                  <p className="text-xs text-slate-500 tabular-nums">
                    Page {pageIndex + 1} · Slot {slotIndex + 1}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {/* Search */}
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={tab === 'wear' ? 'Search pet wear…' : 'Search pets…'}
                      className="w-full rounded-full border border-slate-200 bg-slate-50/60 pl-10 pr-9 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#2563eb]/30 focus:border-[#2563eb]"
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
                </div>

                <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" role="tablist">
                  {([['pets', 'Pets'], ['wear', 'Pet Wear']] as const).map(([id, label]) => (
                    <button key={id} type="button" role="tab" aria-selected={tab === id}
                      onClick={() => { setTab(id); setSearch(''); }}
                      className={`rounded-lg py-2 text-sm font-bold transition-all ${
                        tab === id ? 'bg-[#2563eb] text-white' : 'text-slate-600 hover:bg-white'
                      }`}>
                      {label}
                    </button>
                  ))}
                </div>

                {/* Recently Selected */}
                {recentPets.length > 0 && !search && tab === 'pets' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Clock className="w-3.5 h-3.5" />
                      Recently Selected
                    </div>
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {recentPets.map((pet) => (
                        <button
                          key={pet.id}
                          type="button"
                          onClick={() => setPicked(pet)}
                          className="flex items-center gap-2 rounded-2xl border border-blue-100 bg-blue-50/40 pl-1.5 pr-3 py-1.5 hover:border-[#2563eb] transition-colors shrink-0"
                        >
                          <PetArtwork
                            name={pet.name}
                            imageUrl={pet.imageUrl}
                            svgKey={pet.svgKey}
                            accentColor={pet.accentColor}
                            size="sm"
                            className="w-8 h-8 rounded-xl p-0.5"
                          />
                          <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                            {pet.name}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pet Grid */}
                {filteredPets.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 py-10 text-center">
                    <p className="text-sm font-medium text-slate-700">Nothing matches that search.</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                      {filteredPets.slice(0, shown).map((pet) => (
                        <button key={pet.id} type="button" title={pet.name} aria-label={pet.name}
                          onClick={() => setPicked(pet)} className="blx-thumb">
                          <PetArtwork name={pet.name} imageUrl={pet.imageUrl} svgKey={pet.svgKey}
                            accentColor={pet.accentColor} size="xl" />
                        </button>
                      ))}
                    </div>
                    {filteredPets.length > shown && (
                      <button type="button" onClick={() => setShown((n) => n + 48)}
                        className="mx-auto block rounded-lg bg-[#2563eb] px-6 py-2.5 text-sm font-bold text-white">
                        Show more ({filteredPets.length - shown} left)
                      </button>
                    )}
                  </>
                )}
              </div>

            {picked && (
              <div className="blx-overlay fixed inset-0 z-10 flex items-center justify-center bg-slate-900/40 p-4"
                onClick={() => setPicked(null)}
                onKeyDown={(e) => e.key === 'Escape' && setPicked(null)}>
                <div className="relative w-56" onClick={(e) => e.stopPropagation()}>
                  <button type="button" autoFocus aria-label="Back to pets" onClick={() => setPicked(null)}
                    className="absolute right-2 top-2 z-10 p-1 text-slate-400 hover:text-slate-700">
                    <X className="w-4 h-4" />
                  </button>
                  <PetTile
                    key={picked.id}
                    pet={picked}
                    index={0}
                    maxQty={freeSlots}
                    initialPotion={existingSlot?.petId === picked.id ? existingSlot.potion : 'Normal'}
                    initialNeon={existingSlot?.petId === picked.id ? existingSlot.neonType : 'Normal'}
                    onSelect={handleSelect}
                  />
                </div>
              </div>
            )}

            {/* Footer actions */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-3">
              {existingSlot ? (
                <button
                  type="button"
                  onClick={() => {
                    onRemoveSlot(existingSlot.slotKey);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove Pet
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg border border-slate-200 bg-white px-5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
