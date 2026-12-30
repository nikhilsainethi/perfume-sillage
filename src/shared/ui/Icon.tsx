import {
  ArrowDown, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpRight, Bookmark,
  Check, ChevronDown, ChevronLeft, ChevronRight, Link2, Menu, MoveHorizontal, Pause, Play, Plus,
  Orbit, RotateCcw, Search, SlidersHorizontal, X,
} from 'lucide-react';

const icons = {
  search: Search, x: X, right: ArrowRight, left: ArrowLeft, open: ArrowUpRight,
  prev: ChevronLeft, next: ChevronRight, down: ChevronDown, menu: Menu, swap: ArrowLeftRight,
  link: Link2, check: Check, plus: Plus, play: Play, pause: Pause, sliders: SlidersHorizontal,
  bookmark: Bookmark, scroll: ArrowDown, drag: MoveHorizontal, orbit: Orbit, replay: RotateCcw,
};

export function Icon({ name, className }: { name: keyof typeof icons; className?: string }) {
  const Glyph = icons[name];
  return <Glyph aria-hidden size={18} strokeWidth={1.6} className={`shrink-0 ${className ?? ''}`} />;
}
