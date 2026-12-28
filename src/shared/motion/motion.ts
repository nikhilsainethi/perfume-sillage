// One curve, a few durations. Nothing overshoots.
import type { Transition } from 'framer-motion';

const curve = [0.22, 1, 0.36, 1] as const;

export const ease = { enter: curve, move: curve };

export const spring = {
  card: { duration: 0.45, ease: curve } as Transition,
  panel: { duration: 0.42, ease: curve } as Transition,
  chip: { duration: 0.2, ease: curve } as Transition,
  hover: { duration: 0.16, ease: curve } as Transition,
};

export const stagger = { notes: 0.03, connectors: 0.05 };
