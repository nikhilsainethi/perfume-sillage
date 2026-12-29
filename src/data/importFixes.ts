// Corrections laid over catalogImported.ts, which is generated and must not be
// edited by hand. The source data drops the brand and any leading number out of
// a name ("24, Faubourg" arrives as ", Faubourg"), and reads "her" in "Hermès"
// and "Héritage" as a women's scent. Names follow the house's own spelling, or
// Parfumo's where the house no longer sells it.

import type { RawPerfume } from './catalogData.ts';

export const IMPORT_FIXES: Record<string, Partial<Pick<RawPerfume, 'name' | 'conc' | 'gender'>>> = {
  'acqua-di-parma-colonia-oud-colonia-intensa-oud-c': { name: 'Colonia Oud' },
  'bvlgari-eau-ee-au-the-vert': { name: 'Eau Parfumée au Thé Vert', conc: 'edc' },
  'by-kilian-a-taste-of-heaven-absinthe-verte-perfu': { name: 'A Taste of Heaven, Absinthe Verte' },
  'by-kilian-back-to-black-aphrodisiac-perfume': { name: 'Back to Black, Aphrodisiac' },
  'by-kilian-good-girl-gone-bad-perfume': { name: 'Good Girl Gone Bad' },
  'byredo-rose-of-no-man-s-land': { gender: 'unisex' },
  'cacharel-pour-l-homme': { name: "Cacharel pour L'Homme" },
  'chanel-allure-homme-edition-blanche-concentree': { name: 'Allure Homme Édition Blanche' },
  'chanel-pour-monsieur-a-gentleman-s-for-men': { name: 'Pour Monsieur' },
  'creed-royal-mayfair-windsor': { name: 'Royal Mayfair' },
  'dior-forever-and-ever': { name: 'Forever and Ever' },
  'dior-homme-sport': { name: 'Dior Homme Sport' },
  'dior-miss-blooming-bouquet': { name: 'Miss Dior Blooming Bouquet' },
  'elizabeth-arden-green-tea-eau-ee': { name: 'Green Tea', conc: 'edt' },
  'elizabeth-arden-th-avenue': { name: '5th Avenue' },
  'giorgio-armani-emporio-armani-lei-elle-she-ella': { name: 'Emporio Armani She' },
  'giorgio-armani-emporio-armani-lui-il-he-el': { name: 'Emporio Armani He', gender: 'masculine' },
  'gucci-by-pour-homme': { name: 'Gucci by Gucci pour Homme' },
  'gucci-pour-homme-ii': { name: 'Gucci pour Homme II' },
  'guerlain-heritage': { gender: 'masculine' },
  'guerlain-l-instant-de-pour-homme': { name: "L'Instant de Guerlain pour Homme" },
  'hermes-bel-ami': { gender: 'masculine' },
  'hermes-equipage': { gender: 'masculine' },
  'hermes-faubourg': { name: '24, Faubourg' },
  'hermes-rocabar': { gender: 'masculine' },
  'hermes-terre-d-eau-tres-fraiche': { name: "Terre d'Hermès Eau Très Fraîche", gender: 'masculine' },
  'hermes-un-jardin-en-mediterranee': { gender: 'unisex' },
  'hugo-boss-boss-number-one-boss': { name: 'Boss Number One' },
  'kenzo-flower-by': { name: 'Flower by Kenzo' },
  'lalique-pour-homme-lion': { name: 'Lalique pour Homme Lion' },
  'paco-rabanne-million-elixir': { name: '1 Million Elixir' },
  'paco-rabanne-million-lucky': { name: '1 Million Lucky' },
  'paco-rabanne-million-prive': { name: '1 Million Privé' },
  'paco-rabanne-olympea': { name: 'Olympéa' },
  'rochas-eau-de-homme': { name: 'Eau de Rochas Homme' },
  'valentino-uomo-born-in-roma-coral-fantasy': { name: 'Uomo Born in Roma Coral Fantasy' },
  'valentino-uomo-born-in-roma-intense': { name: 'Uomo Born in Roma Intense' },
  'versace-pour-homme-oud-noir': { name: 'Versace pour Homme Oud Noir' },
  'yves-saint-laurent-m7-m7-oud-absolu': { name: 'M7 Oud Absolu' },
};

/** Imported entries that repeat a curated scent, and the entry each one became.
 *  Black Code was renamed Armani Code in 2005; A*Men is also sold as Angel Men. */
export const MERGED_INTO: Record<string, string> = {
  'armaf-club-de-nuit-milestone': 'club-de-nuit-milestone',
  'giorgio-armani-armani-code-black-code': 'armani-code',
  'mugler-a-men-angel-men': 'a-men',
};

/** The imported scents as the site shows them: corrected, and without the repeats. */
export const corrected = (imported: RawPerfume[]): RawPerfume[] =>
  imported.filter((p) => !MERGED_INTO[p.id]).map((p) => ({ ...p, ...IMPORT_FIXES[p.id] }));
