import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Plus, Search, X } from 'lucide-react';
import {
  availabilityBadgeClasses,
  PetArtwork,
  rarityTextClass,
} from '../components/PetArtwork';
import type {
  AppPage,
  PetAvailability,
  PetCatalogItem,
} from '../types';

interface WhatWeAcceptPageProps {
  pets: PetCatalogItem[];
  onNavigate: (page: AppPage) => void;
  onOpenPetDetail: (pet: PetCatalogItem) => void;
  onQuickAddPet: (pet: PetCatalogItem) => void;
}

export const WhatWeAcceptPage: React.FC<WhatWeAcceptPageProps> = ({
  pets,
  onNavigate,
  onOpenPetDetail,
  onQuickAddPet,
}) => {
  const [filter, setFilter] = useState<'All' | PetAvailability>('All');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);

  const counts = useMemo(() => {
    const highDemand = pets.filter((p) => (p.availability || 'Accepting') === 'High Demand').length;
    const accepting = pets.filter((p) => (p.availability || 'Accepting') === 'Accepting').length;
    const paused = pets.filter((p) => (p.availability || 'Accepting') === 'Paused').length;
    return { all: pets.length, highDemand, accepting, paused };
  }, [pets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pets
      .filter((p) => {
        const av = p.availability || 'Accepting';
        if (filter !== 'All' && av !== filter) return false;
        if (q && !p.name.toLowerCase().includes(q) && !p.rarity.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
  }, [pets, filter, search]);

  return (
    <div className="bg-slate-50/60 min-h-[75vh]">
      {/* Compact Navy Banner */}
      <section data-light className="bg-[#0b1526] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              What Bloxistar Accepts
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Live submission availability controlled by the Bloxistar team. Browse accepted pets,
              check demand status, and add straight to your direct submission request.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('sell')}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0"
          >
            SELL YOUR PETS
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'All', label: `All (${counts.all})` },
                { id: 'High Demand', label: `High Demand (${counts.highDemand})` },
                { id: 'Accepting', label: `Accepting (${counts.accepting})` },
                { id: 'Paused', label: `Paused (${counts.paused})` },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => {
                  setFilter(btn.id);
                  setVisibleCount(40);
                }}
                className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                  filter === btn.id
                    ? 'bg-[#0b1526] text-yellow-400'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(40);
              }}
              placeholder="Filter accepted pets…"
              className="w-full rounded-full border border-slate-200 bg-white pl-10 pr-9 py-2 text-sm text-slate-800 focus:outline-none focus:border-[#2563eb]"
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

        {/* Dense Storefront Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white py-14 text-center">
            <p className="text-sm font-medium text-slate-700">No pets match this filter.</p>
          </div>
        ) : (
          <div className="blx-cards grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
            {filtered.slice(0, visibleCount).map((pet) => {
              const av = pet.availability || 'Accepting';
              return (
                <div
                  key={pet.id}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-col hover:border-[#2563eb] hover:shadow-md transition-all"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPetDetail(pet)}
                    className="text-left flex-1 flex flex-col"
                  >
                    <PetArtwork
                      name={pet.name}
                      imageUrl={pet.imageUrl}
                      svgKey={pet.svgKey}
                      accentColor={pet.accentColor}
                      size="xl"
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-1 text-[11px]">
                      <span className={`font-semibold ${rarityTextClass(pet.rarity)}`}>
                        {pet.rarity}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-slate-900 mt-0.5 line-clamp-1">
                      {pet.name}
                    </h3>
                    <div className="mt-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold ${availabilityBadgeClasses(
                          av,
                        )}`}
                      >
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        {av}
                      </span>
                    </div>
                  </button>

                  <div className="mt-3 flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenPetDetail(pet)}
                      className="flex-1 rounded-full border border-slate-200 bg-white py-1.5 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:text-[#2563eb] transition-colors whitespace-nowrap"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      disabled={av === 'Paused'}
                      onClick={() => onQuickAddPet(pet)}
                      className="rounded-lg bg-yellow-400 px-3 py-1.5 text-[11px] font-bold text-slate-950 hover:bg-yellow-300 transition-colors disabled:opacity-40 whitespace-nowrap inline-flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {visibleCount < filtered.length && (
          <div className="text-center pt-4">
            <button
              type="button"
              onClick={() => setVisibleCount((c) => c + 40)}
              className="rounded-lg bg-[#0b1526] px-7 py-2.5 text-xs font-bold text-yellow-400 hover:bg-[#142542] transition-colors tabular-nums"
            >
              Load More ({filtered.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
