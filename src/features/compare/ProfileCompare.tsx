import type { RadarAxis } from '@/domain/types';

/** Two markers on one scale per trait: the gap between them is the difference. */
export function ProfileCompare({ axes, names }: { axes: RadarAxis[]; names: [string, string] }) {
  const pct = (v: number) => `${Math.max(0, Math.min(1, v)) * 100}%`;
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-x-6 gap-y-1 text-[14px] text-ink">
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-ink" />
          {names[0]}
        </span>
        <span className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full border-[3px] border-accent bg-page" />
          {names[1]}
        </span>
      </div>
      {axes.map((a) => (
        <div key={a.axis} className="grid h-9 grid-cols-[104px_1fr] items-center gap-4 border-t border-line">
          <span className="text-[14px] text-ink">{a.axis}</span>
          <span
            className="relative mx-1.5 block h-px bg-[var(--line-strong)]"
            role="img"
            aria-label={`${names[0]} ${Math.round(a.original * 10)} of 10, ${names[1]} ${Math.round(a.clone * 10)} of 10`}
          >
            <span
              className="absolute top-[-1px] h-[3px] bg-[var(--line-strong)]"
              style={{ left: pct(Math.min(a.original, a.clone)), width: pct(Math.abs(a.original - a.clone)) }}
            />
            <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-ink" style={{ left: pct(a.original) }} />
            <span
              className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-accent bg-page"
              style={{ left: pct(a.clone) }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}
