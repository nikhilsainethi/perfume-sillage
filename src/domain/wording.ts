/** How a count of shared notes reads. Lists differ between sources, hence "listed" when none match. */
export function notesInCommon(count: number): string {
  if (count === 0) return 'no listed notes in common';
  return count === 1 ? '1 note in common' : `${count} notes in common`;
}
