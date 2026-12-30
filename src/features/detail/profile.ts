import type { Accord } from '@/domain/types';

// The catalog retains up to six main families. Apportion the displayed whole
// percentages by largest remainder so rounding always leaves a complete circle.
export function profileShares(accords: Accord[]) {
  const total = accords.reduce((sum, a) => sum + a.weight, 0);
  if (total <= 0) return [];
  const shares = accords.map(({ family, weight }) => {
    const exact = 100 * weight / total;
    return { family, exact, percent: Math.floor(exact) };
  });
  const left = 100 - shares.reduce((sum, a) => sum + a.percent, 0);
  const byRemainder = [...shares].sort((a, b) => (b.exact - b.percent) - (a.exact - a.percent));
  for (const share of byRemainder.slice(0, left)) share.percent++;
  return shares;
}
