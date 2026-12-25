import React, { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { PetArtwork, rarityTextClass } from '../components/PetArtwork';
import { DEFAULT_ACCESSORIES } from '../data/petCatalog';
import { ALL_RARITIES, type PetCatalogItem, type PetCategory, type PetRarity } from '../types';

interface CollectionPageProps {
  pets: PetCatalogItem[];
  categories: PetCategory[];
  initialCategoryId: string;
  onQuickAddPet: (pet: PetCatalogItem) => void;
  onOpenPetDetail?: (pet: PetCatalogItem) => void;
}

type CollectionTab = 'pets' | 'accessories';
type SortMode = 'value-desc' | 'value-asc' | 'name-asc';

export const CollectionPage: React.FC<CollectionPageProps> = ({
  pets,
  categories,
  initialCategoryId,
  onQuickAddPet,
  onOpenPetDetail,
}) => {
  const [activeTab, setActiveTab] = useState<CollectionTab>('pets');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategoryId || 'all');
  const [selectedRarity, setSelectedRarity] = useState<PetRarity | 'all'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('value-desc');
  const [visibleCount, setVisibleCount] = useState(48);

  const activePetsCount = useMemo(() => pets.filter((p) => p.active).length, [pets]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredPets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = pets.filter((pet) => {
      if (!pet.active) return false;
      if (selectedCategory !== 'all' && pet.categoryId !== selectedCategory) return false;
      if (selectedRarity !== 'all' && pet.rarity !== selectedRarity) return false;
      if (q && !pet.name.toLowerCase().includes(q) && !pet.rarity.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortMode === 'value-asc') {
        const av = a.value ?? 0;
        const bv = b.value ?? 0;
        if (av !== bv) return av - bv;
      } else if (sortMode === 'name-asc') {
        return a.name.localeCompare(b.name);
      } else {
        const av = a.value ?? 0;
        const bv = b.value ?? 0;
        if (bv !== av) return bv - av;
      }
      return a.name.localeCompare(b.name);
    });
  }, [pets, search, selectedCategory, selectedRarity, sortMode]);

  const filteredAccessories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEFAULT_ACCESSORIES.filter((acc) => {
      if (selectedRarity !== 'all' && acc.rarity !== selectedRarity) return false;
      if (
        q &&
        !acc.name.toLowerCase().includes(q) &&
        !acc.rarity.toLowerCase().includes(q) &&
        !acc.origin.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, selectedRarity]);

  const visiblePets = useMemo(
    () => filteredPets.slice(0, visibleCount),
    [filteredPets, visibleCount]
  );
  const visibleAccessories = useMemo(
    () => filteredAccessories.slice(0, visibleCount),
    [filteredAccessories, visibleCount]
  );

  const totalFiltered = activeTab === 'pets' ? filteredPets.length : filteredAccessories.length;
  const shownCount = activeTab === 'pets' ? visiblePets.length : visibleAccessories.length;

  const handleTabChange = (tab: CollectionTab) => {
    setActiveTab(tab);
    setVisibleCount(48);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-bold text-slate-900">
            {activeTab === 'pets' ? 'Pet Collection' : 'Pet Accessories'}
          </h1>
        </div>

        {/* Pets / Accessories Segmented Control */}
        <div className="inline-flex items-center p-1 rounded-full bg-blue-50 border border-blue-100 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => handleTabChange('pets')}
            className={`px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'pets'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700'
            }`}
          >
            Pets ({activePetsCount})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange('accessories')}
            className={`px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap tabular-nums ${
              activeTab === 'accessories'
                ? 'bg-[#2563eb] text-white shadow-sm'
                : 'text-slate-700 hover:text-blue-700'
            }`}
          >
            Accessories ({DEFAULT_ACCESSORIES.length})
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className="space-y-4 mb-8">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(48);
              }}
              placeholder={
                activeTab === 'pets'
                  ? `Search all ${activePetsCount} pets by name or rarity…`
                  : `Search all ${DEFAULT_ACCESSORIES.length} accessories by name or rarity…`
              }
              className="w-full rounded-full border border-blue-200 bg-white pl-10 pr-9 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('');
                  setVisibleCount(48);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 bg-blue-50 rounded-full overflow-x-auto border border-blue-100">
            <button
              type="button"
              onClick={() => {
                setSelectedRarity('all');
                setVisibleCount(48);
              }}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                selectedRarity === 'all'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-700 hover:text-blue-700'
              }`}
            >
              All Rarities
            </button>
            {ALL_RARITIES.map((rarity) => (
              <button
                key={rarity}
                type="button"
                onClick={() => {
                  setSelectedRarity(rarity);
                  setVisibleCount(48);
                }}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  selectedRarity === rarity
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-700 hover:text-blue-700'
                }`}
              >
                {rarity}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'pets' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setVisibleCount(48);
                }}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  selectedCategory === 'all'
                    ? 'bg-yellow-400 border-yellow-400 text-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                }`}
              >
                All Categories
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setVisibleCount(48);
                  }}
                  className={`px-4 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                    selectedCategory === cat.id
                      ? 'bg-yellow-400 border-yellow-400 text-slate-900'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-slate-100 self-start sm:self-auto shrink-0">
              {(
                [
                  { id: 'value-desc', label: 'Most popular' },
                  { id: 'name-asc', label: 'A–Z' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setSortMode(opt.id);
                    setVisibleCount(48);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    sortMode === opt.id
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results count */}
      <p className="text-xs text-slate-500 mb-5 tabular-nums">
        Showing {shownCount} of {totalFiltered}{' '}
        {activeTab === 'pets'
          ? totalFiltered === 1
            ? 'pet'
            : 'pets'
          : totalFiltered === 1
            ? 'accessory'
            : 'accessories'}
      </p>

      {totalFiltered === 0 ? (
        <div className="rounded-3xl border border-slate-200 bg-blue-50/40 py-16 px-6 text-center">
          <h3 className="font-display text-xl font-semibold text-slate-900">
            No matching {activeTab === 'pets' ? 'pets' : 'accessories'}
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Try clearing your search or choosing another rarity
            {activeTab === 'pets' ? ' or category' : ''} filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setSelectedRarity('all');
              setVisibleCount(48);
            }}
            className="mt-5 rounded-lg bg-white border border-blue-200 px-5 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
          >
            Reset Filters
          </button>
        </div>
      ) : activeTab === 'pets' ? (
        <>
          <div className="blx-cards grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {visiblePets.map((pet) => (
              <div
                key={pet.id}
                className="rounded-3xl border border-slate-100 bg-white p-4 hover:border-blue-300 hover:shadow-[0_12px_28px_-18px_rgba(37,99,235,0.28)] transition-all flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onOpenPetDetail?.(pet)}
                  className="text-left flex-1 flex flex-col"
                >
                  <PetArtwork
                    name={pet.name}
                    imageUrl={pet.imageUrl}
                    svgKey={pet.svgKey}
                    accentColor={pet.accentColor}
                    size="xl"
                  />
                  <div className="mt-3 w-full flex items-center justify-between gap-1 text-xs">
                    <span className={`font-semibold ${rarityTextClass(pet.rarity)}`}>
                      {pet.rarity}
                    </span>
                    <span className="text-slate-500 truncate">
                        {pet.isEgg ? 'Egg' : categoryNameMap.get(pet.categoryId) || 'Pet'}
                      </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 mt-1 line-clamp-1">
                    {pet.name}
                  </h3>
                </button>
                <div className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => onQuickAddPet(pet)}
                    className="mt-3 w-full inline-flex items-center justify-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/70 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600 hover:text-white transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add to Submission
                  </button>
                </div>
              </div>
            ))}
          </div>

          {visibleCount < filteredPets.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 48)}
                className="rounded-lg bg-yellow-400 px-8 py-3 text-sm font-bold text-slate-900 hover:bg-yellow-300 transition-colors tabular-nums"
              >
                Load More Pets ({filteredPets.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="blx-cards grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {visibleAccessories.map((acc) => (
              <div
                key={acc.id}
                className="rounded-3xl border border-slate-100 bg-white p-4 hover:border-blue-300 hover:shadow-[0_12px_28px_-18px_rgba(37,99,235,0.28)] transition-all flex flex-col"
              >
                <PetArtwork
                  name={acc.name}
                  imageUrl={acc.imageUrl}
                  accentColor={acc.rarity === 'Legendary' || acc.rarity === 'Uncommon' ? 'yellow' : 'blue'}
                  size="xl"
                />
                <div className="mt-3 flex-1 flex flex-col">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className={`font-semibold ${rarityTextClass(acc.rarity)}`}>
                      {acc.rarity}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-slate-500 truncate">Accessory</span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 mt-1 line-clamp-1">
                    {acc.name}
                  </h3>
                  {acc.origin && (
                    <p className="mt-1 text-xs text-slate-500 line-clamp-1">{acc.origin}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {visibleCount < filteredAccessories.length && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + 48)}
                className="rounded-lg bg-yellow-400 px-8 py-3 text-sm font-bold text-slate-900 hover:bg-yellow-300 transition-colors tabular-nums"
              >
                Load More Accessories ({filteredAccessories.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
