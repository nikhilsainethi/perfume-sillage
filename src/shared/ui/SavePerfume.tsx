import { useBookmarks } from '@/store/bookmarks';
import { Icon } from './Icon';

export function SavePerfume({ id }: { id: string }) {
  const saved = useBookmarks((s) => s.ids.includes(id));
  const toggle = useBookmarks((s) => s.toggle);
  const label = saved ? 'Remove from my shelf' : 'Save to my shelf';
  return (
    <button type="button" className="round-control" aria-label={label} title={label}
      aria-pressed={saved} onClick={() => toggle(id)}>
      <Icon name="bookmark" className={saved ? 'fill-current' : ''} />
    </button>
  );
}
