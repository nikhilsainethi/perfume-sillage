// ============================================================
// SILLAGE — Original <-> Clone graph (derived)
// One relationship per dupe, built from its inspiredBy link.
// The shared notes come from the comparison engine, so every page
// counts them the same way.
// ============================================================

import type { CloneRelationship } from '../domain/types.ts';
import { sharedNotes } from '../domain/comparison.ts';
import { PERFUMES, PERFUME_BY_ID } from './perfumes.ts';

export const RELATIONSHIPS: CloneRelationship[] = PERFUMES.filter(
  (p) => p.type === 'clone' && p.inspiredByOriginalId,
)
  .map((clone, i): CloneRelationship | null => {
    const original = PERFUME_BY_ID[clone.inspiredByOriginalId!];
    if (!original) return null;
    return {
      id: `rel-${i + 1}`,
      originalId: original.id,
      cloneId: clone.id,
      sharedNoteIds: sharedNotes(original.pyramid, clone.pyramid).ids,
      // the dupe's own description reads as the editorial commentary
      commentary: clone.description,
    } satisfies CloneRelationship;
  })
  .filter((r): r is CloneRelationship => r !== null);

/** Quick lookups in both directions. */
export const RELATIONSHIP_BY_CLONE: Record<string, CloneRelationship> = Object.fromEntries(
  RELATIONSHIPS.map((rel) => [rel.cloneId, rel]),
);

// An original can have several interpretations; keep the first for the
// "has an interpretation" hint in the detail panel.
export const RELATIONSHIP_BY_ORIGINAL: Record<string, CloneRelationship> = {};
for (const rel of RELATIONSHIPS) {
  if (!RELATIONSHIP_BY_ORIGINAL[rel.originalId]) {
    RELATIONSHIP_BY_ORIGINAL[rel.originalId] = rel;
  }
}
