// A bottle on the shelf: picture first, then what it is called and who made it.
// Pointing at it lays the scent's three leading notes over the picture.

import type { Perfume } from '@/domain/types';
import { NOTES } from '@/data/notes';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { BottleVisual } from './BottleVisual';
import { TiltBottle } from './TiltBottle';
import { Blotter } from './Blotter';

function leadingNotes(p: Perfume) {
  const seen = new Set<string>();
  return [...p.pyramid.heart, ...p.pyramid.top, ...p.pyramid.base]
    .sort((a, b) => b.intensity - a.intensity)
    .filter((n) => !seen.has(n.noteId) && seen.add(n.noteId))
    .slice(0, 3);
}

export function PerfumeCard({
  perfume,
  onOpen,
  sizes,
  meta,
}: {
  perfume: Perfume;
  onOpen: (id: string) => void;
  sizes?: string;
  /** replaces the "Inspired by" line, for example how many notes match */
  meta?: React.ReactNode;
}) {
  const source = perfume.inspiredByOriginalId ? PERFUME_BY_ID[perfume.inspiredByOriginalId] : undefined;
  return (
    <button
      type="button"
      aria-label={`Open ${perfume.name} by ${perfume.brand}`}
      onClick={() => onOpen(perfume.id)}
      className="group block w-full min-w-0 rounded-card text-left"
    >
      <span data-bottle={perfume.id} className="relative block aspect-[4/5] [container-type:inline-size]">
        <TiltBottle className="overflow-hidden rounded-card">
          <BottleVisual perfume={perfume} sizes={sizes} />
        </TiltBottle>
        <span
          aria-hidden
          className="card-notes pointer-events-none absolute inset-x-2 bottom-2 hidden translate-y-1.5 flex-col gap-1.5 rounded-control bg-card p-3 text-[13px] leading-4 text-ink opacity-0 shadow-e1 transition-[opacity,transform] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 sm:flex"
        >
          {leadingNotes(perfume).map((n) => (
            <span key={n.noteId} className="flex items-center gap-2">
              <Blotter noteId={n.noteId} strength={n.intensity} />
              <span className="min-w-0 break-words">{NOTES[n.noteId]?.name ?? n.noteId}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="mt-3 block break-words font-display text-[19px] leading-6 text-ink">{perfume.name}</span>
      <span className="block break-words text-[14px] leading-5 text-ink-2">
        {perfume.brand}
        {perfume.year ? <span className="tabular-nums">, {perfume.year}</span> : null}
        {!perfume.photo && !perfume.id.startsWith('creation:') && ' · Illustrated'}
      </span>
      {(meta ?? source) && (
        <span className="block break-words text-[13px] leading-5 text-muted">
          {meta ?? `Inspired by ${source?.name}`}
        </span>
      )}
    </button>
  );
}
