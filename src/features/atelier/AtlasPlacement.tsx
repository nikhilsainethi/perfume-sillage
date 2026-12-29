import { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import type { Perfume } from '@/domain/types';
import { compare } from '@/domain/comparison';
import { notesInCommon } from '@/domain/wording';
import { NOTES } from '@/data/notes';
import { PairedPyramids } from '@/features/compare/PairedPyramids';
import { ProfileCompare } from '@/features/compare/ProfileCompare';
import { SharedNotesReadout } from '@/features/compare/SharedNotesReadout';
import { KeyDifferencesList } from '@/features/compare/KeyDifferencesList';
import { useFocusTrap } from '@/shared/hooks/useFocusTrap';
import { ease } from '@/shared/motion/motion';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { Icon } from '@/shared/ui/Icon';
import { PerfumeCard } from '@/shared/ui/PerfumeCard';
import type { Neighbor } from './useDraftPerfume';

function CompareSheet({ real, blend, onClose }: { real: Perfume; blend: Perfume; onClose: () => void }) {
  const trapRef = useFocusTrap<HTMLDivElement>(true, onClose);
  const result = compare(real, blend, NOTES);
  const names: [string, string] = [real.name, blend.name];

  return createPortal(
    <div className="fixed inset-0 z-50">
      <button type="button" aria-label="Close" tabIndex={-1} onClick={onClose} className="absolute inset-0 cursor-default bg-[rgba(29,28,25,0.42)]" />
      <motion.div
        ref={trapRef}
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-label={`${blend.name} compared with ${real.name}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: ease.enter }}
        className="scrollbar-thin absolute inset-x-0 bottom-0 top-6 mx-auto max-w-[1080px] overflow-y-auto rounded-t-panel bg-page p-5 shadow-e3 sm:inset-x-6 sm:bottom-6 sm:rounded-panel sm:p-10"
      >
        <button type="button" onClick={onClose} aria-label="Close" className="btn btn-quiet btn-icon absolute right-4 top-4 z-10">
          <Icon name="x" />
        </button>
        <h2 className="h-section pr-14">
          {real.name} and {blend.name}
        </h2>
        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
          <div className="grid grid-cols-2 overflow-hidden rounded-card">
            {[real, blend].map((p) => (
              <div key={p.id} className="aspect-[4/5]">
                <BottleVisual perfume={p} />
              </div>
            ))}
          </div>
          <SharedNotesReadout shared={result.shared} />
        </div>
        <h3 className="mt-12 font-display text-[24px] leading-8 text-ink">Note by note</h3>
        <div className="mt-5">
          <PairedPyramids result={result} />
        </div>
        <h3 className="mt-12 font-display text-[24px] leading-8 text-ink">On skin</h3>
        <div className="mt-5 max-w-[640px]">
          <ProfileCompare axes={result.radar} names={names} />
        </div>
        <KeyDifferencesList items={result.keyDifferences} />
      </motion.div>
    </div>,
    document.body,
  );
}

/** The real perfumes the blend lands beside. */
export function AtlasPlacement({ neighbors, creation }: { neighbors: Neighbor[]; creation: Perfume }) {
  const [compareId, setCompareId] = useState<string | null>(null);
  if (neighbors.length === 0) return null;
  const comparing = neighbors.find((n) => n.perfume.id === compareId)?.perfume;

  return (
    <section aria-label="Closest real perfumes">
      <h2 className="font-display text-[24px] leading-8 text-ink">It lands beside these</h2>
      <p className="mt-1 text-[15px] text-ink-2">Open one to compare it with your blend</p>
      <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
        {neighbors.map(({ perfume, shared }) => (
          <li key={perfume.id} className="min-w-0">
            <PerfumeCard
              perfume={perfume}
              onOpen={setCompareId}
              sizes="180px"
              meta={<span className="block tabular-nums first-letter:uppercase">{notesInCommon(shared)}</span>}
            />
          </li>
        ))}
      </ul>
      {comparing && <CompareSheet real={comparing} blend={creation} onClose={() => setCompareId(null)} />}
    </section>
  );
}
