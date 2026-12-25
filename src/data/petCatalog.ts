import adoptMePetsRaw from './adoptMePets.json';
import adoptMeAccessoriesRaw from './adoptMeAccessories.json';
import type { AccentColor, PetCatalogItem, PetCategory, PetRarity } from '../types';

export const HERO_BANNER_IMAGE = '/assets/aistudio/hero_pets_group_transparent.png';

export interface OfficialAccessoryItem {
  id: string;
  name: string;
  rarity: PetRarity;
  imageUrl: string;
  origin: string;
  slug: string;
}

export const DEFAULT_ACCESSORIES: OfficialAccessoryItem[] = (
  adoptMeAccessoriesRaw as Array<{
    id: string;
    name: string;
    rarity: string;
    imageUrl: string;
    origin: string;
    slug: string;
  }>
).map((a) => ({
  ...a,
  rarity: a.rarity as PetRarity,
}));

export const DEFAULT_CATEGORIES: PetCategory[] = [
  {
    id: 'cat_dragons',
    name: 'Dragons',
    description: 'Ice, shadow, strawberry, and elemental winged companions.',
    colorKey: 'blue',
    sortOrder: 1,
  },
  {
    id: 'cat_mythical',
    name: 'Mythical',
    description: 'Unicorns, kitsunes, phoenixes, and magical fan favorites.',
    colorKey: 'yellow',
    sortOrder: 2,
  },
  {
    id: 'cat_safari',
    name: 'Safari & Wild',
    description: 'Classic lions, giraffes, owls, parrots, and wild pets.',
    colorKey: 'yellow',
    sortOrder: 3,
  },
  {
    id: 'cat_farm',
    name: 'Farm & Forest',
    description: 'Cows, pigs, hedgehogs, bears, and cozy woodland pets.',
    colorKey: 'blue',
    sortOrder: 4,
  },
  {
    id: 'cat_starter',
    name: 'Starter & Ocean',
    description: 'Dogs, cats, frogs, penguins, and ocean friends.',
    colorKey: 'blue',
    sortOrder: 5,
  },
];

const STANDARD_ATTRS = ['Normal', 'Fly', 'Ride', 'Fly Ride', 'Neon', 'Mega Neon'];

interface RawAdoptPet {
  id: string;
  name: string;
  rarity: string;
  categoryId: string;
  imageUrl: string;
  svgKey: string;
  accentColor: string;
  isPopular: boolean;
  value?: number;
  valueNoPot?: number;
  valueNeon?: number;
  valueMega?: number;
  valueRank?: number;
  origin?: string;
  isEgg?: boolean;
}

export const DEFAULT_PETS: PetCatalogItem[] = (adoptMePetsRaw as RawAdoptPet[]).map((p) => ({
  id: p.id,
  name: p.name,
  rarity: p.rarity as PetRarity,
  categoryId: p.categoryId,
  imageUrl: p.imageUrl,
  svgKey: p.svgKey,
  accentColor: (p.accentColor === 'yellow' ? 'yellow' : 'blue') as AccentColor,
  availableAttributes: STANDARD_ATTRS,
  isPopular: Boolean(p.isPopular),
  active: true,
  value: typeof p.value === 'number' ? p.value : 0,
  valueNoPot: typeof p.valueNoPot === 'number' ? p.valueNoPot : 0,
  valueNeon: typeof p.valueNeon === 'number' ? p.valueNeon : 0,
  valueMega: typeof p.valueMega === 'number' ? p.valueMega : 0,
  valueRank: typeof p.valueRank === 'number' ? p.valueRank : undefined,
  origin: p.origin || '',
  isEgg: Boolean(p.isEgg),
  availability:
    typeof p.value === 'number' && p.value >= 25
      ? 'High Demand'
      : 'Accepting',
}));

export const QUICK_REPLY_TEMPLATES: { label: string; text: string }[] = [
  {
    label: 'Received & Reviewing',
    text: 'Thanks for submitting your pets to Bloxistar! Our team has received your request and is reviewing the pet details now. We will follow up here shortly.',
  },
  {
    label: 'Request Screenshot',
    text: 'Could you please upload a clear in-game screenshot showing the selected pets in your Adopt Me inventory? Please remember never to share any account password or cookies.',
  },
  {
    label: 'Confirm Attributes',
    text: 'Could you double-check the potion status (Fly/Ride), and neon tier for the pets listed in this request so our records match accurately?',
  },
  {
    label: 'Ready for Next Step',
    text: 'Your submission details look complete! Reply here when you are available to coordinate the next step with our team.',
  },
  {
    label: 'Resolved & Closing',
    text: 'Everything on this request is wrapped up. Thank you for using Bloxistar! You can reopen this ticket anytime if you need help with these pets.',
  },
];

export const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'Is Bloxistar a peer-to-peer marketplace?',
    a: 'No. Bloxistar is a direct pet submission platform. You submit your Adopt Me pets straight to the Bloxistar team—never to random third-party sellers or other players.',
  },
  {
    q: 'How do I submit my Adopt Me pets on Bloxistar?',
    a: `Go to Sell Your Pets, click any open slot on the 3×3 grid, choose from all ${DEFAULT_PETS.length} Adopt Me pets, configure F/R/N/M badges, add optional inventory screenshots, and confirm your request. A private support ticket opens automatically.`,
  },
  {
    q: 'How many pets can I submit in one request?',
    a: 'You can add as many pages as you need! Each page holds 9 rounded slots, letting you submit small singles or large unlimited multi-pet bundles together inside one tracked request.',
  },
  {
    q: 'Does Bloxistar ever ask for my Roblox password or cookies?',
    a: 'Never. Bloxistar only asks for your public Roblox username so our team can identify your submission, plus how you prefer to receive ticket updates. Keep your account credentials private at all times.',
  },
  {
    q: 'What payment methods can I choose?',
    a: 'Crypto, PayPal, Cash App, Venmo, Robux or another method. The team confirms the details in your private ticket. Note that Roblox rules do not allow selling items for real money, so your account could be at risk.',
  },
  {
    q: 'Can I reopen a closed or resolved support ticket?',
    a: 'Yes. If you have a follow-up question about a resolved or closed submission, open the ticket in your dashboard and click Reopen Ticket to move it back to In Discussion.',
  },
];

export const COMMUNITY_HIGHLIGHTS: {
  title: string;
  category: string;
  description: string;
  accent: 'blue' | 'yellow';
}[] = [
  {
    title: 'Direct to Bloxistar Team',
    category: 'Business Model',
    description:
      'Every request goes straight to our team for review—no third-party listings, no waiting for random buyers, and one clear workflow.',
    accent: 'blue',
  },
  {
    title: 'Unlimited Multi-Pet Submissions',
    category: 'Submission Studio',
    description: `Choose from ${DEFAULT_PETS.length} Adopt Me pets across as many 3×3 grid pages as you need with F/R/N/M badges and screenshot attachments.`,
    accent: 'yellow',
  },
  {
    title: 'Private Tickets & Account Safety',
    category: 'Account Safety',
    description:
      'Every submission gets a BLX request paired with a private TKT support thread. Contact details stay isolated and passwords are never requested.',
    accent: 'blue',
  },
];
