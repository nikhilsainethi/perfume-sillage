import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NOTES } from '@/data/notes';
import { useDiscovery } from '@/store/discoveryStore';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Icon } from '@/shared/ui/Icon';

const suggestions = ['bergamot', 'vanilla', 'vetiver', 'jasmine', 'leather', 'mint'];

export function NoteBand({ home = false }: { home?: boolean }) {
  const navigate = useNavigate();
  const selected = useDiscovery((s) => s.selectedNoteIds);
  const surface = useRef<HTMLDivElement>(null);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const enabled = !failed && !reduced && !saving && !!window.WebGL2RenderingContext && navigator.hardwareConcurrency > 2;

  useEffect(() => {
    const el = surface.current;
    if (!el || !enabled || paused) return;
    let visible = false;
    let disposed = false;
    let stop: (() => void) | undefined;
    const sync = async () => {
      if (!visible || document.hidden || disposed) {
        stop?.();
        stop = undefined;
        return;
      }
      try {
        const { startWaves } = await import('@/shared/webgl/waveScene');
        if (!disposed && visible && !document.hidden && !stop) stop = startWaves(el);
      } catch {
        if (disposed) return;
        el.replaceChildren();
        setFailed(true);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void sync();
    }, { rootMargin: '120px' });
    observer.observe(el);
    document.addEventListener('visibilitychange', sync);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      stop?.();
    };
  }, [enabled, paused]);

  function choose(id: string) {
    const target = !selected.includes(id) || selected.length > 1 || home
      ? 'note-results' : 'discover';
    if (home) {
      useDiscovery.getState().showOnly({ notes: [id] });
      navigate('/discover', { state: { scrollTo: target } });
    } else {
      useDiscovery.getState().toggleNote(id);
      requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: 'start' }));
    }
  }

  return (
    <section className="note-band" aria-labelledby="note-band-title">
      <div className="note-waves" ref={surface} aria-hidden />
      <div className="shell">
        <h2 id="note-band-title">Explore by note</h2>
        <div className="note-suggestions">
          {suggestions.map((id) => (
            <button key={id} type="button" aria-pressed={home ? undefined : selected.includes(id)}
              className="btn btn-quiet" onClick={() => choose(id)}>
              {NOTES[id].name}
            </button>
          ))}
        </div>
        {enabled && (
          <button type="button" className="round-control" onClick={() => setPaused(!paused)}
            aria-label={paused ? 'Play waves' : 'Pause waves'}>
            <Icon name={paused ? 'play' : 'pause'} />
          </button>
        )}
      </div>
    </section>
  );
}
