declare module 'vanta/dist/vanta.waves.min.js' {
  import type { Scene, WebGLRenderer } from 'three';

  type CreateWaves = (options: {
    el: HTMLElement;
    THREE: object;
    color: number;
    backgroundColor: number;
    shininess: number;
    waveHeight: number;
    waveSpeed: number;
    zoom: number;
    mouseControls: boolean;
    touchControls: boolean;
    gyroControls: boolean;
    scale: number;
    scaleMobile: number;
    minHeight: number;
    minWidth: number;
  }) => { scene: Scene; renderer: WebGLRenderer; destroy(): void; resize(): void };

  const waves: CreateWaves | { default: CreateWaves };
  export default waves;
}
