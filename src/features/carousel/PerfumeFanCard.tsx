import { motion } from 'framer-motion';
import type { Perfume } from '@/domain/types';
import { spring } from '@/shared/motion/motion';
import { BottleVisual } from '@/shared/ui/BottleVisual';
import { fanTransform, flatTransform, MAX_VISIBLE } from './fanTransform';

/** One card of the fan. Its place comes purely from `offset`; the parent owns the order. */
export function PerfumeFanCard({
  perfume,
  offset,
  isActive,
  variant = 'fan',
  maxVisible = MAX_VISIBLE,
  reduce = false,
  onSelect,
}: {
  perfume: Perfume;
  offset: number;
  isActive: boolean;
  variant?: 'fan' | 'flat';
  maxVisible?: number;
  reduce?: boolean;
  onSelect: () => void;
}) {
  const t = variant === 'flat' ? flatTransform(offset, maxVisible) : fanTransform(offset, maxVisible);
  const hidden = Math.abs(offset) > maxVisible;

  return (
    <motion.article
      role="option"
      aria-selected={isActive}
      aria-label={`${perfume.name} by ${perfume.brand}`}
      aria-hidden={hidden}
      tabIndex={isActive ? 0 : -1}
      className="absolute left-1/2 top-1/2 w-[clamp(240px,72vw,304px)] cursor-pointer overflow-hidden rounded-card border border-line bg-card shadow-e2"
      style={{ zIndex: t.zIndex, transformOrigin: 'bottom center', x: '-50%', y: '-50%', pointerEvents: hidden ? 'none' : 'auto' }}
      initial={false}
      animate={{
        translateX: t.x,
        translateY: t.y,
        translateZ: t.z,
        rotateY: reduce ? 0 : t.rotateY,
        rotateZ: reduce ? 0 : t.rotateZ,
        scale: t.scale,
        opacity: hidden ? 0 : 1,
      }}
      transition={reduce ? { duration: 0 } : spring.card}
      onClick={onSelect}
    >
      <div className="pointer-events-none aspect-[4/5]" data-bottle={isActive ? perfume.id : undefined}>
        <BottleVisual perfume={perfume} sizes="304px" />
      </div>
      <div className="px-4 pb-4 pt-3">
        <h3 className="truncate font-display text-[22px] leading-7 text-ink">{perfume.name}</h3>
        <p className="truncate text-[14px] leading-5 text-ink-2">
          {perfume.brand}
          {perfume.year ? <span className="tabular-nums">, {perfume.year}</span> : null}
        </p>
      </div>
    </motion.article>
  );
}
