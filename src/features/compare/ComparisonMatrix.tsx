import { useDiscovery } from '@/store/discoveryStore';
import { useComparison } from '@/store/selectors';
import { notesInCommon } from '@/domain/wording';
import { PERFUME_BY_ID } from '@/data/perfumes';
import { RELATIONSHIPS } from '@/data/relationships';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { BottleCaption } from '@/shared/ui/BottleCaption';
import { Icon } from '@/shared/ui/Icon';
import { PerfumeSelector } from './PerfumeSelector';
import { PairedPyramids } from './PairedPyramids';
import { ProfileCompare } from './ProfileCompare';
import { AccordOverlap } from './AccordOverlap';
import { SharedNotesReadout } from './SharedNotesReadout';
import { KeyDifferencesList } from './KeyDifferencesList';

// Six pairs whose note lists overlap the most, so the first comparison has something to show.
const SUGGESTED = ['club-de-nuit-iconic', 'club-de-nuit-intense', 'maison-jorginho', 'lattafa-fakhar-black', 'maison-olympic', 'ma-amber-leather']
  .map((id) => RELATIONSHIPS.find((r) => r.cloneId === id))
  .filter((r) => r !== undefined);

/** Two bottles on one bench, with everything they share laid out below. */
export function ComparisonMatrix() {
  const originalId = useDiscovery((s) => s.comparison.originalId);
  const cloneId = useDiscovery((s) => s.comparison.cloneId);
  const setOriginal = useDiscovery((s) => s.setComparisonOriginal);
  const setClone = useDiscovery((s) => s.setComparisonClone);
  const swap = useDiscovery((s) => s.swapComparison);
  const openDetail = useDiscovery((s) => s.openDetail);
  const result = useComparison();

  const tile = (id: string | null) => {
    const p = id ? PERFUME_BY_ID[id] : null;
    return (
      p && (
        <figure className="min-w-0">
          <button type="button" onClick={() => openDetail(p.id)} aria-label={`Open ${p.name}`} className="block aspect-[4/5] w-full">
            <BottleVisual perfume={p} sizes="(min-width: 1024px) 440px, 50vw" />
          </button>
          <figcaption className="bg-page px-1 pt-2 text-center text-[13px] leading-5 text-ink-2">
            <span className="block break-words font-medium text-ink">{p.name}</span>
            <BottleCaption perfume={p} compact />
          </figcaption>
        </figure>
      )
    );
  };

  return (
    <section id="compare" aria-labelledby="compare-title" className="shell mt-24 sm:mt-32">
      <h2 id="compare-title" className="h-section">
        Compare two perfumes
      </h2>
      <p className="mt-2 max-w-[56ch] text-[16px] leading-6 text-ink-2">
        An original and a scent it inspired, a classic and its flanker, or any two you are choosing between
      </p>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4">
        <PerfumeSelector role="original" value={originalId} onChange={setOriginal} />
        <button type="button" onClick={swap} aria-label="Swap the two perfumes" className="btn btn-quiet btn-icon row-span-2 self-center !h-11 !w-11 sm:row-span-1 sm:mb-1 sm:self-end">
          <Icon name="swap" />
        </button>
        <PerfumeSelector role="clone" value={cloneId} onChange={setClone} />
      </div>

      {result ? (
        <div key={`${result.original.id}-${result.clone.id}`}>
          <div className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-12">
            <div className="grid grid-cols-2 overflow-hidden rounded-panel">
              {tile(originalId)}
              {tile(cloneId)}
            </div>
            <SharedNotesReadout shared={result.shared} />
          </div>

          <h3 className="mt-16 font-display text-[24px] leading-8 text-ink">Note by note</h3>
          <div className="mt-5">
            <PairedPyramids result={result} />
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="font-display text-[24px] leading-8 text-ink">Families</h3>
              <div className="mt-5">
                <AccordOverlap overlap={result.accordOverlap} names={[result.original.name, result.clone.name]} />
              </div>
            </div>
            <div>
              <h3 className="font-display text-[24px] leading-8 text-ink">On skin</h3>
              <div className="mt-5">
                <ProfileCompare axes={result.radar} names={[result.original.name, result.clone.name]} />
              </div>
            </div>
          </div>

          {result.keyDifferences.length > 0 && (
            <>
              <h3 className="mt-16 font-display text-[24px] leading-8 text-ink">Where they part</h3>
              <KeyDifferencesList items={result.keyDifferences} />
            </>
          )}
        </div>
      ) : (
        <div className="mt-8">
          <p className="label">Known pairs</p>
          <ul className="mt-3 grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {SUGGESTED.map((r) => {
              const a = PERFUME_BY_ID[r.originalId];
              const b = PERFUME_BY_ID[r.cloneId];
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setOriginal(a.id);
                      setClone(b.id);
                    }}
                    className="group block w-full rounded-card text-left"
                  >
                    <span className="flex aspect-[8/5] overflow-hidden rounded-card">
                      <span className="h-full w-1/2">
                        <BottleVisual perfume={a} sizes="220px" />
                      </span>
                      <span className="h-full w-1/2">
                        <BottleVisual perfume={b} sizes="220px" />
                      </span>
                    </span>
                    <span className="mt-3 block break-words text-[15px] leading-5 text-ink transition-colors group-hover:text-accent">
                      {a.name} and {b.name}
                    </span>
                    <span className="block text-[14px] leading-5 tabular-nums text-ink-2">
                      {notesInCommon(r.sharedNoteIds.length)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
