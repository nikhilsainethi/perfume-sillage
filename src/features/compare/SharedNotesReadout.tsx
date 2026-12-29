import { motion } from 'framer-motion';
import type { SharedNotes } from '@/domain/types';
import { ease } from '@/shared/motion/motion';

/** How many notes two perfumes both list, and where they sit. The rows add up to the total. */
export function SharedNotesReadout({ shared }: { shared: SharedNotes }) {
  const total = shared.ids.length;
  const rows = [
    { label: 'Top', count: shared.top.length },
    { label: 'Heart', count: shared.heart.length },
    { label: 'Base', count: shared.base.length },
    { label: 'Different layers', count: shared.moved.length },
  ];
  return (
    <div>
      <p className="font-display text-[64px] leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[88px]">
        {total}
      </p>
      <p className="mt-2 text-[17px] text-ink-2">{total === 1 ? 'note in common' : 'notes in common'}</p>
      <ul className="mt-6 max-w-[380px]">
        {rows.map((r) => (
          <li key={r.label} className="grid h-10 grid-cols-[112px_1fr_24px] items-center gap-3 border-t border-line text-[15px]">
            <span className="text-ink-2">{r.label}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-[3px] bg-raised">
              <motion.span
                className="block h-full origin-left rounded-[3px] bg-ink"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: total ? r.count / total : 0 }}
                transition={{ duration: 0.45, ease: ease.enter }}
              />
            </span>
            <span className="text-right tabular-nums text-ink">{r.count}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 max-w-[380px] text-[14px] leading-5 text-muted">
        Counted from published note lists. Two perfumes can smell close and still list different notes
      </p>
    </div>
  );
}
