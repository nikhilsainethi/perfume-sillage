// Catalogue bookmarks are independent of the Atelier's editable creations.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PERFUME_BY_ID } from '@/data/perfumes';

interface Bookmarks {
  ids: string[];
  toggle(id: string): void;
}

export const useBookmarks = create<Bookmarks>()(
  persist(
    (set) => ({
      ids: [],
      toggle: (id) => set(({ ids }) => ({
        ids: ids.includes(id) ? ids.filter((saved) => saved !== id) : [id, ...ids],
      })),
    }),
    {
      name: 'sillage-bookmarks',
      partialize: ({ ids }) => ({ ids }),
      merge: (saved, state) => {
        const ids = (saved as { ids?: unknown })?.ids;
        return {
          ...state,
          ids: Array.isArray(ids) ? ids.filter((id) => typeof id === 'string' && Object.hasOwn(PERFUME_BY_ID, id)) : [],
        };
      },
    },
  ),
);
