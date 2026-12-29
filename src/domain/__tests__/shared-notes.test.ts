import { describe, expect, it } from 'vitest';
import { closestTo, compare, sharedNotes } from '../comparison.ts';
import { notesInCommon } from '../wording.ts';
import { NOTES } from '../../data/notes';
import { PERFUMES, PERFUME_BY_ID } from '../../data/perfumes';
import { RELATIONSHIPS } from '../../data/relationships';

const pair = (a: string, b: string) => compare(PERFUME_BY_ID[a], PERFUME_BY_ID[b], NOTES);
const noteIds = (id: string) => {
  const { top, heart, base } = PERFUME_BY_ID[id].pyramid;
  return new Set([...top, ...heart, ...base].map((n) => n.noteId));
};

describe('shared notes', () => {
  it('counts a note both perfumes list even when it sits in different layers', () => {
    const { shared } = pair('grand-soir', 'lattafa-eternal-oud');
    expect(shared.ids).toHaveLength(5);
    expect(shared.moved).toHaveLength(4);
  });

  it('lists every note once and only notes both perfumes have', () => {
    for (const r of RELATIONSHIPS) {
      const a = noteIds(r.originalId);
      const b = noteIds(r.cloneId);
      expect(new Set(r.sharedNoteIds)).toEqual(new Set([...a].filter((id) => b.has(id))));
      expect(new Set(r.sharedNoteIds).size).toBe(r.sharedNoteIds.length);
    }
  });

  it('splits into layers that add up to the total', () => {
    const from = PERFUME_BY_ID['aventus'];
    for (const p of PERFUMES) {
      const s = sharedNotes(from.pyramid, p.pyramid);
      expect(s.top.length + s.heart.length + s.base.length + s.moved.length).toBe(s.ids.length);
    }
  });

  it('is the same whichever perfume comes first', () => {
    for (const r of RELATIONSHIPS) {
      const back = pair(r.cloneId, r.originalId).shared;
      expect(new Set(back.ids)).toEqual(new Set(r.sharedNoteIds));
    }
  });

  it('never says the original lacks a note it lists in another layer', () => {
    for (const r of RELATIONSHIPS) {
      for (const line of pair(r.originalId, r.cloneId).keyDifferences) {
        expect(line).not.toMatch(/never carries|goes missing/);
      }
    }
  });
});

describe('closest perfumes', () => {
  it('finds a perfume whose shared notes sit in other layers', () => {
    const near = closestTo(PERFUME_BY_ID['lattafa-eternal-oud'], PERFUMES, NOTES, 5);
    expect(near.map((n) => n.perfume.id)).toContain('grand-soir');
  });

  it('is ordered by the count shown and leaves out the perfume itself', () => {
    for (const p of PERFUMES.slice(0, 60)) {
      const near = closestTo(p, PERFUMES, NOTES, 5);
      expect(near).toHaveLength(5);
      expect(near.some((n) => n.perfume.id === p.id)).toBe(false);
      near.slice(1).forEach((n, i) => expect(n.shared).toBeLessThanOrEqual(near[i].shared));
    }
  });
});

describe('wording', () => {
  it('reads naturally for none, one and many', () => {
    expect(notesInCommon(0)).toBe('no listed notes in common');
    expect(notesInCommon(1)).toBe('1 note in common');
    expect(notesInCommon(9)).toBe('9 notes in common');
  });
});
