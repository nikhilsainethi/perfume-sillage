import type { Caution, Spark } from '@/domain/harmony';
import type { Perfume } from '@/domain/types';
import { AccordBar } from '@/features/detail/AccordBar';
import { PerformanceMeters } from '@/features/detail/PerformanceMeters';

/** The blend read back by the same engines the library uses. */
export function AnalysisPanel({
  perfume,
  line,
  sparks,
  cautions,
}: {
  perfume: Perfume;
  line: string;
  sparks: Spark[];
  cautions: Caution[];
}) {
  return (
    <section aria-label="How it reads">
      <h2 className="font-display text-[24px] leading-8 text-ink">How it reads</h2>
      {line && <p className="mt-2 max-w-[56ch] text-[17px] leading-7 text-ink-2">{line}</p>}
      <div className="mt-6 grid gap-10 sm:grid-cols-2">
        <AccordBar accords={perfume.accords} />
        <PerformanceMeters performance={perfume.performance} />
      </div>
      {(cautions.length > 0 || sparks.length > 0) && (
        <ul className="mt-8">
          {cautions.map((c) => (
            <li key={c.kind} className="border-t border-line py-3 text-[15px] leading-6 text-warn">
              {c.message}
            </li>
          ))}
          {sparks.map((s) => (
            <li key={`${s.a}-${s.b}`} className="border-t border-line py-3 text-[15px] leading-6 text-ink-2">
              {s.message}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
