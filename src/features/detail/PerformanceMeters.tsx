import { motion } from 'framer-motion';
import type { PerformanceProfile } from '@/domain/types';
import { ease } from '@/shared/motion/motion';

const METRICS: { key: keyof PerformanceProfile; label: string; hint: string }[] = [
  { key: 'longevity', label: 'Longevity', hint: 'how long it lasts' },
  { key: 'projection', label: 'Projection', hint: 'how far it carries' },
  { key: 'sillage', label: 'Sillage', hint: 'the trail it leaves' },
];

export function PerformanceMeters({ performance }: { performance: PerformanceProfile }) {
  return (
    <ul className="flex flex-col gap-4">
      {METRICS.map(({ key, label, hint }) => (
        <li key={key}>
          <div className="flex items-baseline gap-2 text-[14px] leading-5">
            <span className="text-ink">{label}</span>
            <span className="text-[13px] text-muted">{hint}</span>
            <span className="ml-auto tabular-nums text-ink-2">{performance[key]} of 10</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-[3px] bg-raised" aria-hidden>
            <motion.span
              className="block h-full origin-left rounded-[3px] bg-ink"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: performance[key] / 10 }}
              transition={{ duration: 0.45, ease: ease.enter }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
