// Every scent has a bottle picture shot on the same plaster set. Where a
// traceable photograph of the real bottle exists we show it; everything else is
// shown in a rendered flacon, and that flacon is information: its
// shape is the concentration and its liquid is the leading scent family. The
// name is live text laid over the blank paper label in the render.

import type { AccordFamily, Perfume } from '@/domain/types';
import { LABEL, bottleSrc, fitName, flaconSrc, shapeOf, type Shape } from './bottle';

const DEFAULT_SIZES = '(min-width: 1024px) 300px, 50vw';

function Label({ shape, children }: { shape: Shape; children: string }) {
  const [left, top, width, height] = LABEL[shape];
  return (
    <span
      aria-hidden
      className="bottle-label"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
        padding: `0 ${width * 0.07}cqw`,
        fontSize: `${fitName(children, shape)}cqw`,
      }}
    >
      {children}
    </span>
  );
}

/** A flacon that is not a perfume: a note, an answer, an empty shelf. */
export function Flacon({
  shape,
  family,
  label,
  sizes = DEFAULT_SIZES,
  className,
}: {
  shape: Shape;
  family: AccordFamily;
  label: string;
  sizes?: string;
  className?: string;
}) {
  return (
    <span className={`bottle ${className ?? ''}`} aria-hidden>
      <span className="bottle-stage">
        <img
          src={flaconSrc(shape, family)}
          srcSet={`${flaconSrc(shape, family, true)} 264w, ${flaconSrc(shape, family)} 880w`}
          sizes={sizes}
          alt=""
          width={880}
          height={1100}
          draggable={false}
        />
        <Label shape={shape}>{label}</Label>
      </span>
    </span>
  );
}

export function BottleVisual({
  perfume,
  variant = 'tile',
  sizes = DEFAULT_SIZES,
  priority = false,
  className,
}: {
  perfume: Perfume;
  /** thumb: tiny, never larger than about 130px wide */
  variant?: 'tile' | 'thumb';
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const { large, small } = bottleSrc(perfume);
  const thumb = variant === 'thumb';
  return (
    <span className={`bottle ${className ?? ''}`}>
      <span className="bottle-stage">
        <img
          src={thumb ? small : large}
          srcSet={thumb ? undefined : `${small} 264w, ${large} 880w`}
          sizes={thumb ? undefined : sizes}
          alt={
            perfume.photo
              ? `Bottle of ${perfume.name} by ${perfume.brand}`
              : `${perfume.name} by ${perfume.brand}, shown in a rendered flacon`
          }
          width={880}
          height={1100}
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
        />
        {!perfume.photo && !thumb && <Label shape={shapeOf(perfume)}>{perfume.name}</Label>}
      </span>
    </span>
  );
}
