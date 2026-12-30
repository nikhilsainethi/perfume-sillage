import { useState } from 'react';
import type { Perfume } from '@/domain/types';
import { NOTES } from '@/data/notes';
import { useDiscovery } from '@/store/discoveryStore';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Icon } from '@/shared/ui/Icon';
import { SavePerfume } from '@/shared/ui/SavePerfume';
import { TiltBottle } from '@/shared/ui/TiltBottle';

function highlights(p: Perfume) {
  return [p.pyramid.top, p.pyramid.heart, p.pyramid.base]
    .map((layer) => NOTES[layer[0]?.noteId]?.name)
    .filter(Boolean).join(', ');
}

export function PerfumeIndex({ perfumes, onOpen }: { perfumes: Perfume[]; onOpen: (id: string) => void }) {
  const [preview, setPreview] = useState('');
  const hasPreview = useMediaQuery('(min-width: 860px)');
  const sort = useDiscovery((s) => s.sortMode);
  const setSort = useDiscovery((s) => s.setSortMode);
  const active = perfumes.find((p) => p.id === preview) ?? perfumes[0];

  const heading = (field: 'year' | 'name', text: string) => (
    <button type="button" aria-pressed={sort === field}
      onClick={() => setSort(sort === field ? 'relevance' : field)}>
      {text}{sort === field && <Icon name="scroll" className="ml-1" />}
    </button>
  );

  return (
    <div className="perfume-index">
      <div>
        <div className="index-columns">{heading('name', 'Perfume')}<span>Notes</span>{heading('year', 'Year')}</div>
        <ul>
          {perfumes.map((p) => (
            <li key={p.id}>
              <button type="button" className="index-row"
                aria-label={`Open ${p.name} by ${p.brand}`}
                data-active={hasPreview && active.id === p.id || undefined}
                onPointerEnter={(e) => { if (hasPreview && e.pointerType === 'mouse') setPreview(p.id); }}
                onFocus={() => setPreview(p.id)}
                onClick={() => onOpen(p.id)}>
                <span className="index-perfume">
                  <span className="index-thumb" data-bottle={hasPreview ? undefined : p.id}>
                    <BottleVisual perfume={p} variant="thumb" />
                  </span>
                  <span>
                    <span className="index-name">{p.name}</span>
                    <span className="index-brand">{p.brand}{!p.photo && ' · Illustrated'}</span>
                  </span>
                </span>
                <span className="index-notes">{highlights(p)}</span>
                <span className="index-year">{p.year ?? '—'} <Icon name="open" /></span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {hasPreview && (
        <aside className="index-focus" aria-label="Perfume preview">
          <button type="button" className="index-photo" aria-label={`Open preview of ${active.name}`}
            data-bottle={active.id} onClick={() => onOpen(active.id)}>
            <TiltBottle>
              <BottleVisual key={active.id} perfume={active} sizes="(min-width: 1280px) 500px, 38vw" priority />
            </TiltBottle>
          </button>
          <div className="mt-3 flex items-center justify-between gap-4">
            <button type="button" className="index-open" onClick={() => onOpen(active.id)}>
              {active.name}<Icon name="open" />
            </button>
            <SavePerfume id={active.id} />
          </div>
        </aside>
      )}
    </div>
  );
}
