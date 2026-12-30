import { useLocation, useNavigate } from 'react-router-dom';

/** Give the main navigation a moving seam between the studio and the
 * collection. Regular links still work with modifier keys, reduced motion,
 * older browsers and a slow route chunk. Bottle transitions are separate. */
export function usePageTurn() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (event: React.MouseEvent<HTMLAnchorElement>, path: string, scrollTo?: string) => {
    if (event.defaultPrevented || event.button || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
    if (path === pathname || !document.startViewTransition ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        document.querySelector('.landing[data-still],.landing[data-paused]')) return;

    const root = document.documentElement;
    if (root.hasAttribute('data-page-turn')) {
      document.activeViewTransition?.skipTransition();
      return;
    }
    event.preventDefault();
    root.dataset.pageTurn = path === '/' ? 'home' : 'collection';
    const transition = document.startViewTransition(async () => {
      navigate(path, { state: scrollTo ? { scrollTo } : undefined });
      // View transitions pause animation frames while the new DOM mounts.
      // Don't wait for network requests when the destination isn't cached.
      const until = performance.now() + 260;
      while (performance.now() < until) {
        const page = document.querySelector('[data-route="' + CSS.escape(path) + '"]');
        if (page && !page.querySelector('[data-route-pending]')) {
          if (scrollTo) document.getElementById(scrollTo)?.scrollIntoView({ behavior: 'instant' });
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 8));
      }
    });
    const release = () => root.removeAttribute('data-page-turn');
    void transition.finished.then(release, release);
  };
}
