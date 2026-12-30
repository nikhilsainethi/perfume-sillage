import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { art, channels, editions } from './editions';
import type { Pose, SceneInput } from './liquid';

interface Props extends Pose {
  playing: boolean;
  visible: boolean;
  input: React.RefObject<SceneInput>;
}

/** The SVG colour transfer matches the two rows used by the shader.
 * Keep it behind the canvas so the first paint, paused scene and WebGL
 * fallback are always complete, including during graphics context loss. */
export function LightPlate({ index, at, playing, visible, input }: Props) {
  const id = useId().replace(/[^a-z0-9]/gi, '');
  const [r, g, b] = channels(editions[index].dye).map((values) => values.join(' '));
  const canvas = useRef<HTMLCanvasElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const pose = useRef({ index, at });
  useLayoutEffect(() => { pose.current = { index, at }; }, [index, at]);

  useEffect(() => {
    if (!playing || !visible || !window.WebGL2RenderingContext || navigator.hardwareConcurrency <= 2) return;
    const plate = image.current!;
    const layer = canvas.current!;
    let disposed = false;
    let stop: (() => void) | undefined;
    const load = async () => {
      try {
        const [{ lightLiquid }] = await Promise.all([import('./liquid'), plate.decode()]);
        if (!disposed) stop = lightLiquid(layer, plate, pose, input);
      } catch { /* The image is the complete fallback. */ }
    };
    const lost = (event: Event) => {
      event.preventDefault();
      stop?.();
    };
    layer.addEventListener('webglcontextlost', lost);
    layer.addEventListener('webglcontextrestored', load);
    void load();
    return () => {
      disposed = true;
      layer.removeEventListener('webglcontextlost', lost);
      layer.removeEventListener('webglcontextrestored', load);
      stop?.();
    };
  }, [playing, visible, input]);

  return (
    <div className="landing-light" aria-hidden="true">
      <svg width="0" height="0" role="presentation">
        <filter id={id} colorInterpolationFilters="sRGB">
          <feComponentTransfer>
            <feFuncR type="table" tableValues={r} />
            <feFuncG type="table" tableValues={g} />
            <feFuncB type="table" tableValues={b} />
          </feComponentTransfer>
        </filter>
      </svg>
      <img src={art('tide')} ref={image} draggable={false} alt="" fetchPriority="high" style={{ filter: 'url(#' + id + ')' }} />
      <canvas ref={canvas} />
    </div>
  );
}
