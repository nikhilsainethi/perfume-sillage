import { motion } from 'framer-motion';
import type { SimilarityScore } from '@/domain/types';
import { ease } from '@/shared/motion/motion';

export function SimilarityReadout({ score }: { score: SimilarityScore }) {
  const layers = [
    { label: 'Top', value: score.byLayer.top },
    { label: 'Heart', value: score.byLayer.heart },
    { label: 'Base', value: score.byLayer.base },
  ];
  return (
    <div>
      <p className="font-display text-[64px] leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[88px]">
        {Math.round(score.overall)}%
      </p>
      <p className="mt-2 text-[17px] text-ink-2">alike overall</p>
      <ul className="mt-6 max-w-[380px]">
        {layers.map((l) => (
          <li key={l.label} className="grid h-10 grid-cols-[56px_1fr_44px] items-center gap-3 border-t border-line text-[15px]">
            <span className="text-ink-2">{l.label}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-[3px] bg-raised">
              <motion.span
                className="block h-full origin-left rounded-[3px] bg-ink"
                initial={{ scaleX: 0 }}
                animate={{ scaleX: l.value }}
                transition={{ duration: 0.45, ease: ease.enter }}
              />
            </span>
            <span className="text-right tabular-nums text-ink">{Math.round(l.value * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
