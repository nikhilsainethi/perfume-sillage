import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAtelier } from '@/store/atelierStore';
import { useDiscovery } from '@/store/discoveryStore';
import { Icon } from './Icon';

const LINKS = [
  { to: '/library', label: 'Library' },
  { to: '/discover', label: 'Discover' },
  { to: '/finder', label: 'Finder' },
  { to: '/houses', label: 'Houses' },
  { to: '/atelier', label: 'Atelier' },
  { to: '/shelf', label: 'My shelf' },
];

export function NavBar() {
  const count = useAtelier((s) => s.creations.length);
  const showOnly = useDiscovery((s) => s.showOnly);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" jumps to search from anywhere, unless the reader is already typing
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== '/' || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      if (!inputRef.current?.offsetParent) return;
      e.preventDefault();
      inputRef.current.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    showOnly({ search: q });
    setQuery('');
    setMenuOpen(false);
    navigate('/library');
  };

  const shelfCount = count > 0 && <span className="ml-1.5 tabular-nums text-muted">{count}</span>;

  // the library has its own, live search field
  const showSearch = !(pathname === '/library' || pathname.startsWith('/s/'));

  return (
    <header className="nav sticky top-0 z-40 border-b border-line bg-page">
      <nav aria-label="Primary" className="shell flex h-16 items-center gap-8">
        <Link to="/" onClick={() => setMenuOpen(false)} className="font-display text-[22px] leading-none tracking-[-0.01em] text-ink">
          Sillage
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `flex h-9 items-center rounded-control px-3 text-[14px] transition-colors ${
                  isActive || (l.to === '/library' && pathname.startsWith('/s/')) || (l.to === '/houses' && pathname === '/perfumers')
                    ? 'bg-raised text-ink'
                    : 'text-ink-2 hover:text-ink'
                }`
              }
            >
              {l.label}
              {l.to === '/shelf' && shelfCount}
            </NavLink>
          ))}
        </div>

        {showSearch && (
          <form onSubmit={submit} role="search" className="relative ml-auto hidden w-[260px] lg:block">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search perfumes, houses, perfumers and notes"
              placeholder="Search"
              className="field !h-9 pl-10 pr-10 text-[14px]"
            />
            <kbd className="pointer-events-none absolute right-2 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-[5px] border border-line bg-raised font-sans text-[12px] text-ink-2">
              /
            </kbd>
          </form>
        )}

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((o) => !o)}
          className="btn btn-text btn-icon -mr-2 ml-auto lg:hidden"
        >
          <Icon name={menuOpen ? 'x' : 'menu'} />
        </button>
      </nav>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="absolute inset-x-0 top-16 border-b border-line bg-page px-5 pb-6 pt-4 shadow-e2 lg:hidden"
        >
          <form onSubmit={submit} role="search" className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search perfumes, houses, perfumers and notes"
              placeholder="Search"
              className="field pl-10 !text-[16px]"
            />
          </form>
          <ul className="mt-3">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex h-12 items-center border-b border-line font-display text-[20px] ${isActive ? 'text-accent' : 'text-ink'}`
                  }
                >
                  {l.label}
                  {l.to === '/shelf' && shelfCount}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}
