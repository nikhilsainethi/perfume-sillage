import type { EditionFamily } from './atomizer';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { RELATIONSHIP_BY_ORIGINAL } from '@/data/relationships';
import { useDiscovery } from '@/store/discoveryStore';

export const art = (file: string) => `${import.meta.env.BASE_URL}editions/${file}.webp`;

interface Edition {
  family: EditionFamily;
  title: [string, string];
  description: string;
  action: string;
  to: string;
  target?: string;
  notes: string;
  // Transfer curve from the ray-traced silver light plate into the liquid's dye.
  dye: string[];
}

export const editions: Edition[] = [
  {
    family: 'amber',
    title: ['Find your', 'signature scent.'],
    description: `Explore the notes in ${PERFUMES.length} perfumes or answer five questions to find one you’ll love.`,
    action: 'Find my scent', to: '/finder',
    notes: 'Amber · Benzoin · Musk',
    dye: ['100c09','231609','3b200f','633515','9c521e','d38132','edac58','ffdc97','fff4cd','fffefd'],
  },
  {
    family: 'fresh',
    title: ['Follow a', 'single note.'],
    description: 'Start with sea salt, then add a twist of citrus. See which perfumes carry both.',
    action: 'Explore notes', to: '/discover', target: 'discover',
    notes: 'Sea salt · Fig · Pear',
    dye: ['070f12','0a1d22','0b303b','0e4956','1b6474','338d9c','76bbc6','a8e3de','e1faf2','ffffff'],
  },
  {
    family: 'floral',
    title: ['Compare', 'two perfumes.'],
    description: 'Trace the notes they share, from the first spray to the dry down.',
    action: 'Compare scents', to: '/discover', target: 'compare',
    notes: 'Rose · Peony · Jasmine',
    dye: ['150c0d','241114','431c22','652332','9b384a','cf606d','ee919b','ffc6c4','ffe8dc','fffdfb'],
  },
  {
    family: 'woody',
    title: ['Blend', 'your own.'],
    description: 'Blend cedar with vetiver. Find the perfumes closest to your creation.',
    action: 'Open the atelier', to: '/atelier',
    notes: 'Cedar · Vetiver · Sandalwood',
    dye: ['080e0b','101b13','182819','2c3923','495633','6c773e','9fa569','d2cf94','f8ecc7','fffdf5'],
  },
];

const match = PERFUME_BY_ID[RELATIONSHIP_BY_ORIGINAL.sauvage.cloneId];

export function prepareAction(edition: Edition) {
  const store = useDiscovery.getState();
  if (edition.target === 'compare') {
    store.setComparisonOriginal('sauvage');
    store.setComparisonClone(match.id);
  }
  if (edition.target === 'discover') store.showOnly({});
}

export function channels(dye: string[]) {
  return [0, 2, 4].map((i) => dye.map((hex) => Number.parseInt(hex.slice(i, i + 2), 16) / 255));
}
