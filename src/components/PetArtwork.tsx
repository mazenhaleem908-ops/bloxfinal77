import React, { useState } from 'react';
import { isValidImageSrc } from '../lib/firebase';
import type { AccentColor, NeonType, PetRarity, PotionType } from '../types';

const ACCENT_BG: Record<AccentColor, string> = {
  purple: 'bg-blue-50',
  pink: 'bg-yellow-50',
  blue: 'bg-sky-50',
  yellow: 'bg-yellow-50',
  mint: 'bg-blue-50',
};

const SVG_PALETTE: Record<AccentColor, { body: string; light: string; dark: string; cheek: string }> = {
  purple: { body: '#93c5fd', light: '#eff6ff', dark: '#1d4ed8', cheek: '#fde047' },
  pink: { body: '#fde047', light: '#fefce8', dark: '#a16207', cheek: '#93c5fd' },
  blue: { body: '#93c5fd', light: '#eff6ff', dark: '#1d4ed8', cheek: '#fde047' },
  yellow: { body: '#fde047', light: '#fefce8', dark: '#a16207', cheek: '#fb923c' },
  mint: { body: '#7dd3fc', light: '#eff6ff', dark: '#0369a1', cheek: '#fde047' },
};

interface PetSvgProps {
  svgKey?: string;
  accentColor: AccentColor;
}

const PetSvgIllustration: React.FC<PetSvgProps> = ({ svgKey = 'cat', accentColor }) => {
  const c = SVG_PALETTE[accentColor] || SVG_PALETTE.purple;

  const eyes = (
    <>
      <circle cx="38" cy="52" r="4.5" fill="#1e293b" />
      <circle cx="39.5" cy="50.5" r="1.6" fill="#ffffff" />
      <circle cx="62" cy="52" r="4.5" fill="#1e293b" />
      <circle cx="63.5" cy="50.5" r="1.6" fill="#ffffff" />
      <ellipse cx="30" cy="59" rx="4.5" ry="2.6" fill={c.cheek} opacity="0.85" />
      <ellipse cx="70" cy="59" rx="4.5" ry="2.6" fill={c.cheek} opacity="0.85" />
    </>
  );

  switch (svgKey) {
    case 'dragon':
    case 'bat':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          {/* Wings */}
          <path d="M22 58 Q4 36 16 28 Q26 42 30 50 Z" fill={c.dark} opacity="0.8" />
          <path d="M78 58 Q96 36 84 28 Q74 42 70 50 Z" fill={c.dark} opacity="0.8" />
          {/* Ears / Horns */}
          <path d="M30 33 L24 14 L42 28 Z" fill={svgKey === 'bat' ? c.body : '#fef3c7'} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M70 33 L76 14 L58 28 Z" fill={svgKey === 'bat' ? c.body : '#fef3c7'} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Body */}
          <rect x="26" y="56" width="48" height="30" rx="14" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="38" y="64" width="24" height="19" rx="10" fill={c.light} />
          {/* Head */}
          <rect x="22" y="27" width="56" height="40" rx="18" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          {eyes}
          <path d="M44 59 Q50 64 56 59" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'unicorn':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          {/* Horn */}
          <path d="M44 26 L50 8 L56 26 Z" fill="#fef08a" stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Ears */}
          <path d="M31 32 L25 18 L40 28 Z" fill={c.light} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M69 32 L75 18 L60 28 Z" fill={c.light} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          {/* Body */}
          <rect x="28" y="58" width="44" height="28" rx="13" fill="#ffffff" stroke={c.dark} strokeWidth="2.5" />
          {/* Head */}
          <rect x="23" y="26" width="54" height="41" rx="19" fill="#ffffff" stroke={c.dark} strokeWidth="2.5" />
          {/* Mane */}
          <path d="M23 36 Q14 48 25 56 Q28 45 36 32 Q30 24 23 36 Z" fill="#f472b6" />
          <path d="M40 25 Q50 19 60 26 Q54 36 44 33 Z" fill="#38bdf8" />
          {eyes}
          <ellipse cx="50" cy="60" rx="8" ry="5" fill="#fce7f3" />
          <path d="M46 60 Q50 63 54 60" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'fox':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M68 78 Q94 74 86 52 Q76 62 66 68 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M28 32 L22 12 L44 26 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M72 32 L78 12 L56 26 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="29" y="58" width="42" height="28" rx="13" fill={c.light} stroke={c.dark} strokeWidth="2.5" />
          <rect x="22" y="28" width="56" height="39" rx="18" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <path d="M24 52 Q36 46 50 62 Q64 46 76 52 Q74 66 50 67 Q26 66 24 52 Z" fill={c.light} />
          {eyes}
          <circle cx="50" cy="56" r="3" fill="#1e293b" />
          <path d="M44 61 Q50 65 56 61" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'owl':
    case 'bird':
    case 'penguin':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <ellipse cx="22" cy="58" rx="10" ry="18" transform="rotate(-18 22 58)" fill={c.dark} opacity="0.85" />
          <ellipse cx="78" cy="58" rx="10" ry="18" transform="rotate(18 78 58)" fill={c.dark} opacity="0.85" />
          <ellipse cx="50" cy="54" rx="30" ry="33" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <ellipse cx="50" cy="64" rx="20" ry="20" fill={c.light} />
          {svgKey === 'owl' && (
            <>
              <path d="M30 28 L26 16 L40 24 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M70 28 L74 16 L60 24 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
            </>
          )}
          {eyes}
          <path d="M45 55 L55 55 L50 63 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'turtle':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <ellipse cx="50" cy="62" rx="32" ry="22" fill={c.dark} stroke="#065f46" strokeWidth="2.5" />
          <path d="M26 62 Q50 40 74 62" fill="none" stroke="#a7f3d0" strokeWidth="3" opacity="0.8" />
          <circle cx="50" cy="40" r="21" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          {eyes}
          <path d="M44 48 Q50 53 56 48" fill="none" stroke="#1e293b" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'frog':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="33" cy="28" r="12" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <circle cx="67" cy="28" r="12" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="24" y="58" width="52" height="28" rx="14" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="34" y="64" width="32" height="19" rx="10" fill={c.light} />
          <ellipse cx="50" cy="48" rx="30" ry="23" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <circle cx="33" cy="28" r="4.8" fill="#1e293b" />
          <circle cx="34.5" cy="26.5" r="1.6" fill="#fff" />
          <circle cx="67" cy="28" r="4.8" fill="#1e293b" />
          <circle cx="68.5" cy="26.5" r="1.6" fill="#fff" />
          <ellipse cx="30" cy="52" rx="5" ry="2.8" fill="#fda4af" opacity="0.85" />
          <ellipse cx="70" cy="52" rx="5" ry="2.8" fill="#fda4af" opacity="0.85" />
          <path d="M40 53 Q50 61 60 53" fill="none" stroke="#1e293b" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'cow':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M27 28 Q20 18 32 22 Z" fill="#fef08a" stroke={c.dark} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M73 28 Q80 18 68 22 Z" fill="#fef08a" stroke={c.dark} strokeWidth="2.2" strokeLinejoin="round" />
          <ellipse cx="19" cy="39" rx="8" ry="5" fill="#fbcfe8" stroke={c.dark} strokeWidth="2.2" />
          <ellipse cx="81" cy="39" rx="8" ry="5" fill="#fbcfe8" stroke={c.dark} strokeWidth="2.2" />
          <rect x="26" y="58" width="48" height="28" rx="14" fill="#ffffff" stroke={c.dark} strokeWidth="2.5" />
          <circle cx="38" cy="70" r="6" fill="#1e293b" opacity="0.85" />
          <rect x="22" y="25" width="56" height="42" rx="19" fill="#ffffff" stroke={c.dark} strokeWidth="2.5" />
          <circle cx="32" cy="38" r="7" fill="#1e293b" opacity="0.85" />
          <rect x="34" y="50" width="32" height="16" rx="8" fill="#fbcfe8" stroke={c.dark} strokeWidth="2" />
          <circle cx="43" cy="58" r="2.2" fill="#9d174d" />
          <circle cx="57" cy="58" r="2.2" fill="#9d174d" />
          <circle cx="38" cy="42" r="4" fill="#1e293b" />
          <circle cx="62" cy="42" r="4" fill="#1e293b" />
        </svg>
      );
    case 'pig':
    case 'hedgehog':
    case 'bear':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <circle cx="28" cy="27" r="10" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <circle cx="72" cy="27" r="10" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="27" y="57" width="46" height="29" rx="14" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="38" y="64" width="24" height="18" rx="9" fill={c.light} />
          <rect x="22" y="27" width="56" height="40" rx="19" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          {eyes}
          <ellipse cx="50" cy="58" rx="10" ry="6.5" fill={c.light} stroke={c.dark} strokeWidth="2" />
          <circle cx="46" cy="58" r="1.8" fill={c.dark} />
          <circle cx="54" cy="58" r="1.8" fill={c.dark} />
        </svg>
      );
    case 'dog':
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <ellipse cx="19" cy="46" rx="8" ry="16" transform="rotate(14 19 46)" fill={c.dark} />
          <ellipse cx="81" cy="46" rx="8" ry="16" transform="rotate(-14 81 46)" fill={c.dark} />
          <rect x="27" y="58" width="46" height="28" rx="13" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="22" y="26" width="56" height="41" rx="19" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          {eyes}
          <ellipse cx="50" cy="56" rx="4.5" ry="3.2" fill="#1e293b" />
          <path d="M44 61 Q50 66 56 61" fill="none" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    default:
      // Cat
      return (
        <svg viewBox="0 0 100 100" className="w-full h-full" aria-hidden="true">
          <path d="M27 32 L22 14 L44 26 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M73 32 L78 14 L56 26 Z" fill={c.body} stroke={c.dark} strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="28" y="58" width="44" height="28" rx="13" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          <rect x="38" y="65" width="24" height="17" rx="8.5" fill={c.light} />
          <rect x="22" y="27" width="56" height="40" rx="19" fill={c.body} stroke={c.dark} strokeWidth="2.5" />
          {eyes}
          <path d="M47 56 L53 56 L50 59.5 Z" fill="#f472b6" />
          <path d="M43 61 Q47 64 50 61 Q53 64 57 61" fill="none" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
};

interface PetArtworkProps {
  name: string;
  imageUrl?: string;
  svgKey?: string;
  accentColor: AccentColor;
  className?: string;
  neonType?: NeonType;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const PetArtwork: React.FC<PetArtworkProps> = ({
  name,
  imageUrl,
  svgKey,
  accentColor,
  className = '',
  neonType = 'Normal',
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(imageUrl && isValidImageSrc(imageUrl) && !imgFailed);

  const ringClass =
    neonType === 'Mega Neon'
      ? 'ring-2 ring-yellow-400 shadow-[0_0_16px_rgba(250,204,21,0.35)]'
      : neonType === 'Neon'
        ? 'ring-2 ring-sky-400 shadow-[0_0_14px_rgba(56,189,248,0.32)]'
        : '';

  const sizeClass =
    size === 'sm'
      ? 'w-11 h-11 p-1'
      : size === 'lg'
        ? 'w-24 h-24 p-2'
        : size === 'xl'
          ? 'w-full aspect-square p-2.5'
          : 'w-16 h-16 p-1.5';

  return (
    <div
      className={`relative rounded-2xl overflow-hidden flex items-center justify-center shrink-0 ${ACCENT_BG[accentColor] || ACCENT_BG.purple} ${ringClass} ${sizeClass} ${className}`}
    >
      {showImage ? (
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain rounded-xl"
        />
      ) : (
        <PetSvgIllustration svgKey={svgKey} accentColor={accentColor} />
      )}
    </div>
  );
};

export function rarityTextClass(rarity: PetRarity): string {
  switch (rarity) {
    case 'Legendary':
      return 'text-amber-700';
    case 'Ultra-Rare':
      return 'text-rose-700';
    case 'Rare':
      return 'text-emerald-700';
    case 'Uncommon':
      return 'text-sky-700';
    default:
      return 'text-slate-600';
  }
}

export function statusColorClasses(status: string): string {
  switch (status) {
    case 'New':
      return 'text-blue-700 bg-blue-50 border-blue-200';
    case 'Under Review':
      return 'text-sky-700 bg-sky-50 border-sky-200';
    case 'Waiting for Customer':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'In Discussion':
      return 'text-blue-700 bg-yellow-50 border-yellow-300';
    case 'Resolved':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Closed':
      return 'text-slate-600 bg-slate-100 border-slate-200';
    default:
      return 'text-slate-700 bg-slate-50 border-slate-200';
  }
}

export function potionShortLabel(potion: PotionType, neonType: NeonType): string {
  const parts: string[] = [];
  if (neonType === 'Mega Neon') parts.push('Mega Neon');
  else if (neonType === 'Neon') parts.push('Neon');
  if (potion !== 'Normal') parts.push(potion);
  return parts.length > 0 ? parts.join(' · ') : 'Normal';
}

export function availabilityBadgeClasses(availability?: string): string {
  switch (availability) {
    case 'High Demand':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Paused':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    default:
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  }
}

export const AdoptAttributeIcon: React.FC<{
  kind: 'fly' | 'ride' | 'neon' | 'mega';
  className?: string;
}> = ({ kind, className = 'w-5 h-5' }) => {
  if (kind === 'fly') {
    // Winged Fly Potion emblem
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M2.5 11.2c3.2-3.4 6.2-3.9 8.7-1.6-1.1 2-3.1 3.3-5.9 3.6 1.6.7 3.6.7 5.5 0M21.5 11.2c-3.2-3.4-6.2-3.9-8.7-1.6 1.1 2 3.1 3.3 5.9 3.6-1.6.7-3.6.7-5.5 0"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="12" cy="14" r="3.4" fill="currentColor" opacity="0.25" />
        <path
          d="M12 6.8v7.6m0 0l-2-2m2 2l2-2"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (kind === 'ride') {
    // Mount / Ride Potion emblem (rounded potion bottle + chevron sparkle)
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M9.5 4.5h5m-4 0v3.2L6.2 14.5a4 4 0 003.4 6.1h4.8a4 4 0 003.4-6.1l-4.3-6.8V4.5"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M7.6 14.8c1.5-.8 2.9-.8 4.4 0s2.9.8 4.4 0"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx="10.2" cy="17.2" r="1.1" fill="currentColor" />
        <circle cx="14.1" cy="16.5" r="0.9" fill="currentColor" opacity="0.8" />
      </svg>
    );
  }
  if (kind === 'neon') {
    // Glowing Neon ring + N emblem
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2"
          strokeDasharray="3.2 2.4"
          strokeLinecap="round"
        />
        <path
          d="M8.8 16V8l6.4 8V8"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  // Mega Neon prismatic star emblem
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M12 2.6l2.4 5.9 6.3.5-4.8 4.1 1.5 6.2L12 16l-5.4 3.3 1.5-6.2-4.8-4.1 6.3-.5L12 2.6z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <path
        d="M12 7.2l1.2 2.9 3.1.2-2.4 2 .7 3-2.6-1.6-2.6 1.6.7-3-2.4-2 3.1-.2L12 7.2z"
        fill="currentColor"
      />
    </svg>
  );
};

export const PetAttributeBadges: React.FC<{
  potion: PotionType;
  neonType: NeonType;
  size?: 'xs' | 'sm';
  className?: string;
}> = ({ potion, neonType, size = 'xs', className = '' }) => {
  const hasFly = potion === 'Fly' || potion === 'Fly Ride';
  const hasRide = potion === 'Ride' || potion === 'Fly Ride';
  const dim =
    size === 'sm' ? 'w-7 h-7' : 'w-5 h-5 sm:w-6 sm:h-6';
  const iconDim = size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3';

  if (!hasFly && !hasRide && neonType === 'Normal') return null;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {neonType === 'Mega Neon' && (
        <span
          title="Mega Neon"
          className={`${dim} rounded-full bg-gradient-to-br from-yellow-400 via-sky-500 to-fuchsia-600 text-white flex items-center justify-center shadow-sm ring-2 ring-white`}
        >
          <AdoptAttributeIcon kind="mega" className={iconDim} />
        </span>
      )}
      {neonType === 'Neon' && (
        <span
          title="Neon"
          className={`${dim} rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white`}
        >
          <AdoptAttributeIcon kind="neon" className={iconDim} />
        </span>
      )}
      {hasFly && (
        <span
          title="Fly"
          className={`${dim} rounded-full bg-sky-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white`}
        >
          <AdoptAttributeIcon kind="fly" className={iconDim} />
        </span>
      )}
      {hasRide && (
        <span
          title="Ride"
          className={`${dim} rounded-full bg-pink-500 text-white flex items-center justify-center shadow-sm ring-2 ring-white`}
        >
          <AdoptAttributeIcon kind="ride" className={iconDim} />
        </span>
      )}
    </div>
  );
};

