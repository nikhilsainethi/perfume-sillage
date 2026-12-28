import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Perfume } from '@/domain/types';
import { PERFUMES } from '@/data/perfumes';
import { useDiscovery } from '@/store/discoveryStore';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Footer } from '@/shared/ui/Footer';
import { Segmented } from '@/shared/ui/Segmented';

export type IndexMode = 'maisons' | 'noses';

interface Entry {
  name: string;
  meta: string;
  perfumes: Perfume[];
}

/** Photographed bottles lead, then the oldest. */
const forShelf = (a: Perfume, b: Perfume) =>
  Number(Boolean(b.photo)) - Number(Boolean(a.photo)) || (a.year ?? 9999) - (b.year ?? 9999);

const bySize = (a: Entry, b: Entry) => b.perfumes.length - a.perfumes.length || a.name.localeCompare(b.name);

function group(keysOf: (p: Perfume) => string[]) {
  const map = new Map<string, Perfume[]>();
  for (const p of PERFUMES) for (const k of keysOf(p)) map.set(k, [...(map.get(k) ?? []), p]);
  return [...map.entries()];
}

function buildHouses(): Entry[] {
  return group((p) => [p.brand])
    .map(([name, perfumes]) => {
      const years = perfumes.flatMap((p) => (p.year ? [p.year] : []));
      const [from, to] = [Math.min(...years), Math.max(...years)];
      return {
        name,
        meta: years.length ? (from === to ? `${from}` : `${from} to ${to}`) : '',
        perfumes: [...perfumes].sort(forShelf),
      };
    })
    .sort(bySize);
}

function buildPerfumers(): Entry[] {
  return group((p) => (p.perfumer ?? '').split(/,|&/).map((s) => s.trim()).filter((s) => s.length >= 3))
    .filter(([, perfumes]) => perfumes.length >= 2) // single credits live on the perfume itself
    .map(([name, perfumes]) => {
      const houses = [...new Set(perfumes.map((p) => p.brand))];
      return {
        name,
        meta: houses.slice(0, 2).join(', ') + (houses.length > 2 ? ` and ${houses.length - 2} more` : ''),
        perfumes: [...perfumes].sort(forShelf),
      };
    })
    .sort(bySize);
}

/** Three bottles on one unbroken bench: every picture shares the same set. */
function Shelf({ perfumes }: { perfumes: Perfume[] }) {
  const three = perfumes.slice(0, 3);
  return (
    <span className="flex aspect-[12/5] overflow-hidden rounded-card bg-stage">
      {three.map((p) => (
        <span key={p.id} className="h-full w-1/3">
          <BottleVisual perfume={p} sizes="160px" />
        </span>
      ))}
    </span>
  );
}

export function HousesPage({ mode = 'maisons' }: { mode?: IndexMode }) {
  const isHouses = mode === 'maisons';
  const entries = useMemo(() => (isHouses ? buildHouses() : buildPerfumers()), [isHouses]);
  const showOnly = useDiscovery((s) => s.showOnly);
  const navigate = useNavigate();

  const open = (name: string) => {
    showOnly({ search: name });
    navigate('/library');
  };

  return (
    <>
      <main className="shell pt-10 sm:pt-12">
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h1 className="h-page">{isHouses ? `${entries.length} houses` : `${entries.length} perfumers`}</h1>
            <p className="mt-3 max-w-[56ch] text-[17px] leading-7 text-ink-2">
              {isHouses
                ? 'Open a house to see everything it has in the library'
                : 'People credited with at least two perfumes here. Open one to see all of them'}
            </p>
          </div>
          <Segmented<IndexMode>
            label="Browse by"
            value={mode}
            onChange={(v) => navigate(v === 'maisons' ? '/houses' : '/perfumers')}
            options={[
              { value: 'maisons', label: 'Houses' },
              { value: 'noses', label: 'Perfumers' },
            ]}
          />
        </header>

        <ul className="mt-10 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <li key={e.name} className="min-w-0">
              <button type="button" onClick={() => open(e.name)} className="group block w-full rounded-card text-left">
                <Shelf perfumes={e.perfumes} />
                <span className="mt-3 flex items-baseline justify-between gap-4">
                  <span className="truncate font-display text-[22px] leading-7 text-ink transition-colors group-hover:text-accent">
                    {e.name}
                  </span>
                  <span className="shrink-0 text-[14px] tabular-nums text-ink-2">
                    {e.perfumes.length} {e.perfumes.length === 1 ? 'perfume' : 'perfumes'}
                  </span>
                </span>
                <span className="block truncate text-[14px] leading-5 tabular-nums text-muted">{e.meta}</span>
              </button>
            </li>
          ))}
        </ul>
      </main>
      <Footer />
    </>
  );
}
