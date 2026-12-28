import type { Accord } from '@/domain/types';
import { FAMILY_COLOR, FAMILY_LABEL } from '@/data/notes';

/** Shares of a whole, so one stacked bar. */
export function AccordBar({ accords }: { accords: Accord[] }) {
  const sorted = [...accords].sort((a, b) => b.weight - a.weight);
  const total = sorted.reduce((s, a) => s + a.weight, 0) || 1;

  return (
    <div>
      <div className="flex h-7 gap-0.5 overflow-hidden rounded-[6px]" aria-hidden>
        {sorted.map((a) => (
          <span key={a.family} style={{ flexGrow: a.weight, flexBasis: 0, background: FAMILY_COLOR[a.family] }} />
        ))}
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[14px] leading-6">
        {sorted.map((a) => (
          <li key={a.family} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: FAMILY_COLOR[a.family] }} />
            <span className="text-ink">{FAMILY_LABEL[a.family]}</span>
            <span className="ml-auto tabular-nums text-ink-2">{Math.round((a.weight / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
