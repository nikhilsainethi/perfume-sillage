import { describe, expect, it } from 'vitest';
import { FAMILY_COLOR } from '@/data/notes';
import { PERFUMES, PERFUME_BY_ID } from '@/data/perfumes';
import { profileShares } from './profile';
import { makeTrail, projectParticle } from './trail';

describe('the journal scent profile', () => {
  it('apportions rounding fairly and handles an empty blend', () => {
    expect(profileShares([])).toEqual([]);
    expect(profileShares([
      { family: 'amber', weight: .3 }, { family: 'citrus', weight: .3 }, { family: 'woody', weight: .3 },
    ]).map((s) => s.percent)).toEqual([34, 33, 33]);
  });

  it('represents every displayed family in the same proportions in all 382 trails', () => {
    for (const perfume of PERFUMES) {
      const shares = profileShares(perfume.accords);
      expect(shares.reduce((sum, a) => sum + a.percent, 0)).toBe(100);
      const points = makeTrail(perfume, 2);
      expect(points).toHaveLength(200);
      for (const { family, percent } of shares) {
        expect(percent).toBeGreaterThan(0);
        expect(points.filter((p) => p.color === FAMILY_COLOR[family])).toHaveLength(percent * 2);
      }
    }
  });

  it('projects moving points in front and behind the bottle, then completely fades', () => {
    const p = PERFUME_BY_ID.sauvage;
    const points = makeTrail(p, 2);
    expect(makeTrail(p, 2)).toEqual(points);
    const view = points.map((point) => projectParticle(point, .45));
    expect(view.some((point) => point.z < 0 && point.alpha > 0)).toBe(true);
    expect(view.some((point) => point.z > 0 && point.alpha > 0)).toBe(true);
    expect(view.every((point) => point.alpha >= 0 && point.alpha <= 1)).toBe(true);
    expect(points.every((point) => projectParticle(point, 1).alpha === 0)).toBe(true);
  });
});
