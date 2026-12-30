import { useEffect, useRef, useState } from 'react';
import type { Perfume } from '@/domain/types';
import { PerfumeIndex } from './PerfumeIndex';
import { PerfumeCard } from '@/shared/ui/PerfumeCard';

const STEP = 40;

/** Every match at once, dealt out as the reader scrolls. */
export function BrowseGrid({ perfumes, onOpen, index = false }: { index?: boolean; perfumes: Perfume[]; onOpen: (id: string) => void }) {
  const [shown, setShown] = useState(STEP);
  const [list, setList] = useState(perfumes);
  if (list !== perfumes) {
    setList(perfumes);
    setShown(STEP);
  }
  const sentinel = useRef<HTMLDivElement>(null);

  const more = shown < perfumes.length;
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !more) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setShown((n) => n + STEP), {
      rootMargin: '1200px',
    });
    io.observe(el);
    return () => io.disconnect();
  }, [more, shown]);

  return (
    <>
      {index ? <PerfumeIndex perfumes={perfumes.slice(0, shown)} onOpen={onOpen} /> : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-10 xl:grid-cols-4">
          {perfumes.slice(0, shown).map((p) => (
            <li key={p.id} className="min-w-0">
              <PerfumeCard perfume={p} onOpen={onOpen} sizes="(min-width: 1280px) 250px, (min-width: 640px) 30vw, 46vw" />
            </li>
          ))}
        </ul>
      )}
      {more && (
        <div ref={sentinel} className="mt-10 flex justify-center">
          <button type="button" onClick={() => setShown((n) => n + STEP)} className="btn btn-quiet">
            Show more
          </button>
        </div>
      )}
    </>
  );
}
