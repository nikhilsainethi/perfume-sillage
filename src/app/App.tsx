import { Suspense, lazy, useLayoutEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Providers } from './providers';
import { HomePage } from '@/pages/HomePage';
import { LibraryPage } from '@/pages/LibraryPage';
import { NavBar } from '@/shared/ui/NavBar';
import { ErrorBoundary } from '@/shared/ui/ErrorBoundary';
import { ease } from '@/shared/motion/motion';
import { MorphFilter } from '@/shared/motion/MorphText';
import { SmoothCursor } from '@/components/ui/smooth-cursor';

const AtelierPage = lazy(() =>
  import('@/features/atelier/AtelierPage').then((m) => ({ default: m.AtelierPage })),
);
const ShelfPage = lazy(() =>
  import('@/features/shelf/ShelfPage').then((m) => ({ default: m.ShelfPage })),
);
const SharedCreationPage = lazy(() =>
  import('@/features/share/SharedCreationPage').then((m) => ({
    default: m.SharedCreationPage,
  })),
);
const HousesPage = lazy(() =>
  import('@/features/houses/HousesPage').then((m) => ({ default: m.HousesPage })),
);
const FinderPage = lazy(() =>
  import('@/features/finder/FinderPage').then((m) => ({ default: m.FinderPage })),
);
const BannerPage = lazy(() =>
  import('@/pages/BannerPage').then((m) => ({ default: m.BannerPage })),
);
const CreditsPage = lazy(() =>
  import('@/pages/CreditsPage').then((m) => ({ default: m.CreditsPage })),
);
const DiscoverPage = lazy(() =>
  import('@/pages/DiscoverPage').then((m) => ({ default: m.DiscoverPage })),
);
const NotePage = lazy(() =>
  import('@/features/notes/NotePage').then((m) => ({ default: m.NotePage })),
);

function RouteFallback() {
  return <div data-route-pending className="min-h-[70vh]" aria-busy="true" />;
}

/** Scrolls to top when a NEW page mounts (not on atlas ↔ /s/<id> swaps). */
function ScrollRestorer() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  return null;
}

function AnimatedRoutes() {
  const location = useLocation();
  const reduce = useReducedMotion() ?? false;
  // /library and /s/<id> are ONE surface: opening a scent must not remount
  // the page (the panel slides over the grid, scroll position intact).
  const isLibrary =
    location.pathname === '/library' || location.pathname.startsWith('/s/');
  const pageKey = isLibrary ? 'library' : location.pathname;

  // Home holds a sticky scene, which a transformed ancestor would break
  const slide = !reduce && location.pathname !== '/' && !document.documentElement.hasAttribute('data-page-turn');

  // No AnimatePresence: mode="wait" ties mounting the next page to the old
  // page's exit callback, which can fail to fire and leave the route stuck.
  return (
    <motion.div
      key={pageKey}
      data-route={location.pathname}
      initial={slide ? { opacity: 0, y: 16 } : false}
      animate={slide ? { opacity: 1, y: 0 } : { opacity: 1 }}
      transition={{ duration: reduce ? 0.12 : 0.3, ease: ease.enter }}
    >
      <ScrollRestorer />
      <Suspense fallback={<RouteFallback />}>
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/s/:scentId" element={<LibraryPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/banner" element={<BannerPage />} />
          <Route path="/credits" element={<CreditsPage />} />
          <Route path="/finder" element={<FinderPage />} />
          <Route path="/n/:noteId" element={<NotePage />} />
          <Route path="/houses" element={<HousesPage mode="maisons" />} />
          <Route path="/perfumers" element={<HousesPage mode="noses" />} />
          <Route path="/atelier" element={<AtelierPage />} />
          <Route path="/shelf" element={<ShelfPage />} />
          <Route path="/c/:code" element={<SharedCreationPage />} />
        </Routes>
      </Suspense>
    </motion.div>
  );
}

/** The banner page is embedded elsewhere, so it carries no navigation. */
function Chrome() {
  return useLocation().pathname === '/banner' ? null : <><NavBar /><SmoothCursor /></>;
}

export default function App() {
  return (
    <Providers>
      <HashRouter>
        <div className="relative min-h-screen">
          <MorphFilter />
          <Chrome />
          <ErrorBoundary>
            <AnimatedRoutes />
          </ErrorBoundary>
        </div>
      </HashRouter>
    </Providers>
  );
}
