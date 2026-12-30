import { describe, expect, it } from 'vitest';
import { featuredFirst, photographed } from './featured';
import { PERFUMES, PERFUME_BY_ID } from './perfumes';
import { PHOTO_CREDITS } from './photoCredits';
import { BOTTLE_LINKS, PRODUCT_IMAGES } from './productImages';

describe('photographic gallery and perfume index', () => {
  it('features each credited photograph once', () => {
    const photos = PERFUMES.filter((p) => p.photo).map((p) => p.id);
    expect([...photographed].sort()).toEqual(photos.sort());
    for (const id of photographed) expect(PHOTO_CREDITS[id]?.source).toBeTruthy();
  });

  it('preserves every catalog entry and the gallery order when browsing without filters', () => {
    expect(featuredFirst.slice(0, photographed.length)).toEqual(photographed.map((id) => PERFUME_BY_ID[id]));
    expect(featuredFirst.map((p) => p.id).sort()).toEqual(PERFUMES.map((p) => p.id).sort());
  });

  it('only leaves unconfirmed listings without a photo or product link', () => {
    const unresolved = PERFUMES.filter((p) => !p.photo && !BOTTLE_LINKS[p.id]);
    expect(unresolved.map((p) => p.id).sort()).toEqual(['lazuli-homme', 'santalum-31', 'tobacco-honey']);
    for (const p of unresolved) expect(p.description).toMatch(/^Unconfirmed listing/);
    for (const [id, file] of Object.entries(PRODUCT_IMAGES)) {
      expect(PERFUME_BY_ID[id].photo).toMatch('/bottles/catalog/' + file);
    }
  });
});
