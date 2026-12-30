import WAVES from 'vanta/dist/vanta.waves.min.js';
import {
  AmbientLight, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshPhongMaterial,
  PerspectiveCamera, PointLight, Scene, Vector3, WebGLRenderer, type WebGLRendererParameters,
} from 'three';

// Some browsers expose the WebGL API but cannot supply a context. Test the
// actual canvas before Three's constructor logs an error, and reuse it.
class WaveRenderer extends WebGLRenderer {
  constructor(params: WebGLRendererParameters) {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', { alpha: params.alpha, antialias: params.antialias });
    if (!context) throw new Error('WebGL unavailable');
    super({ ...params, canvas, context });
  }
}

// Keep this adapter in a lazy chunk. Vanta's UMD factory can arrive wrapped
// in a default export depending on how the bundler handles CommonJS.
const THREE = {
  AmbientLight, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, MeshPhongMaterial,
  PerspectiveCamera, PointLight, Scene, Vector3, WebGLRenderer: WaveRenderer,
};

export function startWaves(el: HTMLElement) {
  const create = typeof WAVES === 'function' ? WAVES : WAVES.default;
  const scale = Math.max(1, window.devicePixelRatio) * 1.25;
  const effect = create({
    el, THREE, color: 0x5369a2, backgroundColor: 0xe2e0d8,
    shininess: 26, waveHeight: 15, waveSpeed: 0.42, zoom: 1.1,
    mouseControls: false, touchControls: false, gyroControls: false,
    scale, scaleMobile: scale, minHeight: 40, minWidth: 80,
  });
  // Match Vanta's legacy point light with modern Three's lighting model.
  for (const light of effect.scene.children) {
    if (light instanceof PointLight) {
      light.decay = 0;
      light.intensity = 3;
    }
    if (light instanceof AmbientLight) light.intensity = 1.75;
  }
  const renderer = effect.renderer;
  const size = new ResizeObserver(() => effect.resize());
  size.observe(el);
  return () => {
    size.disconnect();
    effect.destroy();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
