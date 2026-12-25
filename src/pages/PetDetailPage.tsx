import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Plus, ShieldCheck } from 'lucide-react';
import {
  AdoptAttributeIcon,
  availabilityBadgeClasses,
  PetArtwork,
  PetAttributeBadges,
  rarityTextClass,
} from '../components/PetArtwork';
import type {
  AppPage,
  NeonType,
  PetCatalogItem,
  PetCategory,
  PotionType,
} from '../types';

interface PetDetailPageProps {
  pet: PetCatalogItem;
  initialNeonType?: NeonType;
  initialPotion?: PotionType;
  allPets: PetCatalogItem[];
  categories: PetCategory[];
  onBack: () => void;
  onNavigate: (page: AppPage) => void;
  onAddToSubmission: (pet: PetCatalogItem, potion: PotionType, neonType: NeonType) => void;
  onOpenPetDetail: (pet: PetCatalogItem, preset?: { neonType?: NeonType; potion?: PotionType }) => void;
}

export const PetDetailPage: React.FC<PetDetailPageProps> = ({
  pet,
  initialNeonType = 'Normal',
  initialPotion = 'Normal',
  allPets,
  categories,
  onBack,
  onNavigate,
  onAddToSubmission,
  onOpenPetDetail,
}) => {
  const [potion, setPotion] = useState<PotionType>(initialPotion);
  const [neonType, setNeonType] = useState<NeonType>(initialNeonType);

  useEffect(() => {
    setPotion(initialPotion);
    setNeonType(initialNeonType);
  }, [pet.id, initialPotion, initialNeonType]);

  const hasFly = potion === 'Fly' || potion === 'Fly Ride';
  const hasRide = potion === 'Ride' || potion === 'Fly Ride';
  const availability = pet.availability || 'Accepting';
  const categoryName = categories.find((c) => c.id === pet.categoryId)?.name || 'Adopt Me';

  const toggleFly = () => {
    const nextF = !hasFly;
    setPotion(nextF && hasRide ? 'Fly Ride' : nextF ? 'Fly' : hasRide ? 'Ride' : 'Normal');
  };

  const toggleRide = () => {
    const nextR = !hasRide;
    setPotion(hasFly && nextR ? 'Fly Ride' : hasFly ? 'Fly' : nextR ? 'Ride' : 'Normal');
  };

  const relatedPets = useMemo(() => {
    return allPets
      .filter((p) => p.id !== pet.id && p.active && !p.isEgg)
      .filter((p) => p.categoryId === pet.categoryId || p.rarity === pet.rarity)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0))
      .slice(0, 5);
  }, [allPets, pet]);

  return (
    <div className="bg-slate-50/70 min-h-[75vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-12">
        {/* Back Breadcrumb */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#2563eb] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <span className="text-xs text-slate-500">
            {categoryName} <span aria-hidden="true">·</span> {pet.rarity}
          </span>
        </div>

        {/* Main 2-Column Showcase + Submission Module */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Showcase */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 flex flex-col items-center justify-center relative">
            <div className="relative w-56 h-56 sm:w-64 sm:h-64 flex items-center justify-center">
              <PetArtwork
                name={pet.name}
                imageUrl={pet.imageUrl}
                svgKey={pet.svgKey}
                accentColor={pet.accentColor}
                neonType={neonType}
                size="xl"
                className="w-full h-full p-6"
              />
              <PetAttributeBadges
                potion={potion}
                neonType={neonType}
                size="sm"
                className="absolute bottom-2 right-2"
              />
            </div>

            <div className="mt-6 w-full pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>{pet.origin}</span>
            </div>
          </div>

          {/* Right Submission Controls */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 flex-wrap text-xs">
                <span className={`font-bold ${rarityTextClass(pet.rarity)}`}>{pet.rarity}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 font-semibold ${availabilityBadgeClasses(
                    availability,
                  )}`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  {availability}
                </span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                {neonType !== 'Normal' ? `${neonType} ` : ''}
                {pet.name}
              </h1>
            </div>


            {/* Interactive F/R/N/M Attribute Toggles */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-slate-900">Select Attributes</p>
              </div>
              <div className="blx-cards grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <button
                  type="button"
                  onClick={toggleFly}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 px-2 transition-all ${
                    hasFly
                      ? 'border-sky-500 bg-sky-50'
                      : 'border-slate-200 bg-white hover:border-sky-300'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      hasFly ? 'bg-sky-500 text-white' : 'bg-sky-50 text-sky-600'
                    }`}
                  >
                    <AdoptAttributeIcon kind="fly" className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Fly · F</span>
                </button>

                <button
                  type="button"
                  onClick={toggleRide}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 px-2 transition-all ${
                    hasRide
                      ? 'border-pink-500 bg-pink-50'
                      : 'border-slate-200 bg-white hover:border-pink-300'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      hasRide ? 'bg-pink-500 text-white' : 'bg-pink-50 text-pink-600'
                    }`}
                  >
                    <AdoptAttributeIcon kind="ride" className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Ride · R</span>
                </button>

                <button
                  type="button"
                  onClick={() => setNeonType((prev) => (prev === 'Neon' ? 'Normal' : 'Neon'))}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 px-2 transition-all ${
                    neonType === 'Neon'
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-slate-200 bg-white hover:border-emerald-300'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      neonType === 'Neon'
                        ? 'bg-emerald-500 text-white'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    <AdoptAttributeIcon kind="neon" className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Neon · N</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setNeonType((prev) => (prev === 'Mega Neon' ? 'Normal' : 'Mega Neon'))
                  }
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-3 px-2 transition-all ${
                    neonType === 'Mega Neon'
                      ? 'border-yellow-400 bg-yellow-50'
                      : 'border-slate-200 bg-white hover:border-yellow-300'
                  }`}
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      neonType === 'Mega Neon'
                        ? 'bg-gradient-to-br from-yellow-400 via-sky-500 to-fuchsia-600 text-white'
                        : 'bg-yellow-50 text-amber-600'
                    }`}
                  >
                    <AdoptAttributeIcon kind="mega" className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800">Mega · M</span>
                </button>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={availability === 'Paused'}
                onClick={() => onAddToSubmission(pet, potion, neonType)}
                className="flex-1 min-w-[210px] inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-7 py-3.5 text-sm font-bold text-slate-950 hover:bg-yellow-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {availability === 'Paused' ? 'Currently Paused' : 'Add to Submission'}
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-start gap-2.5 text-xs text-slate-600">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Direct submission to Bloxistar only. We never ask for Roblox passwords, cookies, or login codes.
              </span>
            </div>
          </div>
        </div>

        {/* Related Pets */}
        {relatedPets.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">Related Pets</h2>
            <div className="blx-cards grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {relatedPets.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenPetDetail(item)}
                  className="text-left rounded-2xl border border-slate-200 bg-white p-3.5 hover:border-[#2563eb] hover:shadow-md transition-all flex flex-col"
                >
                  <PetArtwork
                    name={item.name}
                    imageUrl={item.imageUrl}
                    svgKey={item.svgKey}
                    accentColor={item.accentColor}
                    size="xl"
                  />
                  <p className={`mt-2.5 text-[11px] font-semibold ${rarityTextClass(item.rarity)}`}>
                    {item.rarity}
                  </p>
                  <p className="font-display text-sm font-bold text-slate-900 line-clamp-1">
                    {item.name}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
