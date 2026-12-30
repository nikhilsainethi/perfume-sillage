import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { PanInfo } from 'framer-motion';
import type { Perfume } from '@/domain/types';
import { useDiscovery } from '@/store/discoveryStore';
import { useIsDesktop, useIsTablet } from '@/shared/hooks/useMediaQuery';
import { PerfumeFanCard } from './PerfumeFanCard';
import { CarouselControls } from './CarouselControls';

const DRAG_THRESHOLD = 130; // px per index step

export function FanningCarousel({ perfumes, onOpen }: { perfumes: Perfume[]; onOpen: (id: string) => void }) {
  const activeIndex = useDiscovery((s) => s.activeIndex);
  const setActiveIndex = useDiscovery((s) => s.setActiveIndex);
  const next = useDiscovery((s) => s.next);
  const prev = useDiscovery((s) => s.prev);

  const reduce = useReducedMotion() ?? false;
  const isDesktop = useIsDesktop();
  const isTablet = useIsTablet();
  const maxVisible = isDesktop ? 4 : isTablet ? 2 : 1;
  const variant: 'fan' | 'flat' = reduce || (!isDesktop && !isTablet) ? 'flat' : 'fan';

  const total = perfumes.length;
  const clamp = (i: number) => Math.max(0, Math.min(i, total - 1));

  // Safety: keep activeIndex inside range when the result set shrinks.
  useEffect(() => {
    if (total > 0 && activeIndex > total - 1) setActiveIndex(total - 1);
  }, [total, activeIndex, setActiveIndex]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (total === 0) return;
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault();
        setActiveIndex(clamp(activeIndex + 1));
        break;
      case 'ArrowLeft':
        e.preventDefault();
        setActiveIndex(clamp(activeIndex - 1));
        break;
      case 'Home':
        e.preventDefault();
        setActiveIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setActiveIndex(total - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        onOpen(perfumes[activeIndex].id);
        break;
    }
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const distance = -info.offset.x - info.velocity.x * 0.08;
    const step = Math.round(distance / DRAG_THRESHOLD);
    if (step !== 0) setActiveIndex(clamp(activeIndex + step));
  };

  // trackpad horizontal scroll → step through the fan (ignores vertical so
  // the page still scrolls normally past the carousel)
  const wheelTs = useRef(0);
  const onWheel = (e: React.WheelEvent) => {
    if (total <= 1) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    const now = Date.now();
    if (now - wheelTs.current < 200) return;
    wheelTs.current = now;
    setActiveIndex(clamp(activeIndex + (e.deltaX > 0 ? 1 : -1)));
  };

  const active = perfumes[activeIndex];

  return (
    <div aria-roledescription="carousel" aria-label="Perfumes, one at a time" className="relative w-full overflow-hidden">
      <div
        role="listbox"
        aria-label="Matching perfumes"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onWheel={onWheel}
        className="relative h-[clamp(400px,112vw,500px)] w-full select-none sm:h-[clamp(500px,66vh,620px)]"
        style={{ perspective: 2000 }}
      >
        <motion.div
          className="relative h-full w-full"
          style={{ transformStyle: 'preserve-3d' }}
          drag={total > 1 ? 'x' : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.14}
          onDragEnd={onDragEnd}
        >
          {perfumes.map((p, i) =>
            // only cards near the active one are visible, so only those mount
            Math.abs(i - activeIndex) <= maxVisible + 3 ? (
              <PerfumeFanCard
                key={p.id}
                perfume={p}
                offset={i - activeIndex}
                isActive={i === activeIndex}
                variant={variant}
                maxVisible={maxVisible}
                reduce={reduce}
                onSelect={() => (i === activeIndex ? onOpen(p.id) : setActiveIndex(i))}
              />
            ) : null,
          )}
        </motion.div>
      </div>
      <CarouselControls total={total} activeIndex={activeIndex} onPrev={prev} onNext={next} onJump={setActiveIndex} />
      <p className="sr-only" aria-live="polite">
        {active ? `${active.name} by ${active.brand}, ${activeIndex + 1} of ${total}` : 'No perfumes match'}
      </p>
    </div>
  );
}
