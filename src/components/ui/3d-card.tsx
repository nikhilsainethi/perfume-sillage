// Adapted from Aceternity UI's free 3D Card by Manu Arora.
// https://ui.aceternity.com/components/3d-card-effect
import { createContext, useContext, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

const MouseEnterContext = createContext(false);
const HOVER = '(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)';

type CardProps = { children: ReactNode; className?: string };

// The pointer plane stays flat. Moving the hit target itself creates feedback
// near its corners and makes the bottle jitter when a card is clicked.
export function CardContainer({ children, className }: CardProps) {
  const container = useRef<HTMLSpanElement>(null);
  const [entered, setEntered] = useState(false);

  function move(e: PointerEvent<HTMLSpanElement>) {
    const el = container.current;
    if (!el || e.pointerType === 'touch' || e.buttons || !matchMedia(HOVER).matches) return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width - 0.5) * 8;
    const y = (0.5 - (e.clientY - top) / height) * 7;
    if (!entered) setEntered(true);
    el.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
  }

  function reset() {
    setEntered(false);
    if (container.current) container.current.style.transform = '';
  }

  return (
    <MouseEnterContext.Provider value={entered}>
      <span
        className={cn('block h-full w-full [perspective:1000px]', className)}
        onPointerMove={move}
        onPointerLeave={reset}
        onPointerDown={reset}
        onPointerCancel={reset}
      >
        <span ref={container} className="card-tilt block h-full w-full [transform-style:preserve-3d]">
          {children}
        </span>
      </span>
    </MouseEnterContext.Provider>
  );
}

export function CardBody({ children, className }: CardProps) {
  return (
    <span className={cn('block h-full w-full [transform-style:preserve-3d]', className)}>
      {children}
    </span>
  );
}

export function CardItem({ children, className, translateZ = 0 }: CardProps & { translateZ?: number }) {
  const entered = useContext(MouseEnterContext);
  return (
    <span
      className={cn('card-tilt block h-full w-full', className)}
      style={{ transform: entered ? `translateZ(${translateZ}px)` : undefined }}
    >
      {children}
    </span>
  );
}
