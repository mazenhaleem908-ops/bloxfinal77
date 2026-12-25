import React, { useState } from 'react';
import { PetArtwork } from './PetArtwork';
import type { NeonType, PetCatalogItem, PotionType } from '../types';

interface PetTileProps {
  pet: PetCatalogItem;
  index: number;
  maxQty: number;
  initialPotion?: PotionType;
  initialNeon?: NeonType;
  onSelect: (pet: PetCatalogItem, potion: PotionType, neon: NeonType, qty: number) => void;
}

/** Pet card: F/R/N/M toggles, quantity, Select. */
export const PetTile: React.FC<PetTileProps> = ({
  pet, index, maxQty, initialPotion = 'Normal', initialNeon = 'Normal', onSelect,
}) => {
  const [fly, setFly] = useState(initialPotion.includes('Fly'));
  const [ride, setRide] = useState(initialPotion.includes('Ride'));
  const [neon, setNeon] = useState<NeonType>(initialNeon);
  const [qty, setQty] = useState(1);
  const potion: PotionType = fly && ride ? 'Fly Ride' : fly ? 'Fly' : ride ? 'Ride' : 'Normal';

  const toggles = [
    { key: 'F', label: 'Fly', on: fly, color: '#0798d4', flip: () => setFly(!fly) },
    { key: 'R', label: 'Ride', on: ride, color: '#fb0a7a', flip: () => setRide(!ride) },
    { key: 'N', label: 'Neon', on: neon === 'Neon', color: '#5cb82c', flip: () => setNeon(neon === 'Neon' ? 'Normal' : 'Neon') },
    { key: 'M', label: 'Mega Neon', on: neon === 'Mega Neon', color: '#8b3fd9', flip: () => setNeon(neon === 'Mega Neon' ? 'Normal' : 'Mega Neon') },
  ];

  return (
    <div className="blx-tile" style={{ animationDelay: `${Math.min(index, 11) * 35}ms` }}>
      <div className="relative">
        <PetArtwork name={pet.name} imageUrl={pet.imageUrl} svgKey={pet.svgKey}
          accentColor={pet.accentColor} neonType={neon} size="lg" className="blx-tile-art" />
      </div>
      <p className="blx-tile-name">{pet.name}</p>
      {pet.categoryId !== 'cat_petwear' && (
      <div className="blx-toggles">
        {toggles.map((t) => (
          <button key={t.key} type="button" aria-label={t.label} aria-pressed={t.on} onClick={t.flip}
            className="blx-toggle" style={t.on ? { background: t.color, borderColor: t.color } : undefined}>
            {t.key}
          </button>
        ))}
      </div>
      )}
      <select aria-label={`Quantity of ${pet.name}`} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="blx-qty">
        {Array.from({ length: Math.max(1, Math.min(maxQty, 18)) }, (_, i) => (
          <option key={i + 1} value={i + 1}>{i + 1}</option>
        ))}
      </select>
      <button type="button" className="blx-select" onClick={() => onSelect(pet, potion, neon, qty)}>Select</button>
    </div>
  );
};
