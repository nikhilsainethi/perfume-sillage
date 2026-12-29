import { describe, expect, it } from 'vitest';
import { LINES } from '../../data/lines';
import { MERGED_INTO } from '../../data/importFixes';
import { PERFUMES, PERFUME_BY_ID } from '../../data/perfumes';

describe('catalog names', () => {
  it('starts every name with a capital or a number', () => {
    expect(PERFUMES.filter((p) => !/^[\p{Lu}\d]/u.test(p.name)).map((p) => p.name)).toEqual([]);
  });

  it('lists no house and name twice', () => {
    const keys = PERFUMES.map((p) => `${p.brand}|${p.name}`.toLowerCase());
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it('puts back what the import dropped', () => {
    expect(PERFUME_BY_ID['hermes-faubourg'].name).toBe('24, Faubourg');
    expect(PERFUME_BY_ID['paco-rabanne-million-lucky'].name).toBe('1 Million Lucky');
    expect(PERFUME_BY_ID['hermes-bel-ami'].gender).toBe('masculine');
  });

  it('drops repeats and keeps where they went', () => {
    for (const [from, to] of Object.entries(MERGED_INTO)) {
      expect(PERFUME_BY_ID[from]).toBeUndefined();
      expect(PERFUME_BY_ID[to]).toBeDefined();
    }
  });

  it('groups flankers with their parent once the names are whole', () => {
    const line = (id: string) => LINES.get(id)?.memberIds ?? [];
    expect(line('1-million')).toContain('paco-rabanne-million-elixir');
    expect(line('terre-dhermes')).toContain('hermes-terre-d-eau-tres-fraiche');
    expect(line('miss-dior')).toContain('dior-miss-blooming-bouquet');
  });
});
