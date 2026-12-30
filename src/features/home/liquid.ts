import { editions } from './editions';
import { pressTime, clamp } from './atomizer';

export interface SceneInput {
  x: number;
  y: number;
  drag: number;
  drift: number;
  pointerX: number;
  pointerY: number;
  touched: number;
  originX: number;
  originY: number;
}

export interface Pose {
  index: number;
  at: number;
}

const vertex = `#version 300 es
out vec2 uv;
void main() {
  vec2 p = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  uv = vec2(p.x, 1.-p.y);
  gl_Position = vec4(2.*p-1., 0., 1.);
}`;

// The monochrome plate supplies all the optical detail. The shader moves
// two surfaces at different depths and grades the transmitted light using
// two rows of a 10-stop colour table. Row 2 advances with the wavefront.
const fragment = `#version 300 es
precision highp float;
uniform sampler2D plate;
uniform sampler2D dye;
uniform float t;
uniform float aspect;
uniform vec3 playhead;
uniform vec2 offset;
uniform vec3 touchPoint;
in vec2 uv;
out vec4 color;
void main() {
  vec2 p = uv;
  float pool = smoothstep(.71, .88, p.y);
  float light = smoothstep(.27, .77, p.x);
  float swell = sin(p.y*9. + t*1.17 + p.x*4.);
  float crest = cos(p.x*13. + p.y*4. - t*.93);
  float ring = length((p-vec2(.748,.847)) * vec2(1.,3.5));
  float flow = sin(ring*32.-t*3.2);
  vec2 q = .5 + (p-.5)*.975;
  q += offset * (.006 + light*.012);
  q.x += (.006*swell + .003*crest) * (.45+light);
  q.y += (1.-pool) * (.006*crest+.004*swell) + pool * .0035*flow;

  // An expanding wake follows real pointer movement. Keep the phase
  // continuous when new events arrive in quick succession.
  vec2 d = (p-touchPoint.xy)*vec2(aspect,1.);
  float dist = length(d);
  float wake = (1.-smoothstep(.0,.28,dist)) * touchPoint.z;
  q += d / max(dist,.001) * (.009*wake*sin(88.*dist-6.4*t));

  // Light bends around a pressure wave expanding from the actual nozzle.
  // The second, slower crest separates the glass from the background.
  float progress = playhead.z;
  vec2 radial = (p-playhead.xy)*vec2(aspect,1.);
  float radius = length(radial);
  vec2 normal = radial / max(.0001,radius);
  float travel = progress*(.96 + progress*.88);
  float edge = radius - travel + .029*swell + .018*crest;
  float energy = smoothstep(.0,.10,progress) * (1.-smoothstep(.48,1.,progress));
  float lens = (1.-smoothstep(.0,.15,abs(edge))) * energy;
  float rim = (1.-smoothstep(.0,.032,abs(edge))) * energy;
  float trail = (1.-smoothstep(.0,.09,abs(edge+.165))) * energy;
  vec2 bend = normal / vec2(aspect,1.) * (lens*.078-trail*.037);
  q += bend + .056 * (p-playhead.xy) * energy;
  q = mix(p,q,smoothstep(vec2(.0),vec2(.16),min(p,1.-p)));
  float value = texture(plate,q).r;
  float shine = sin(8.*p.x - 4.*p.y - t*.78);
  value += (.024*shine+.012*crest)*light + .038*lens + rim*.098+trail*.045 + .048*wake;
  float u = .05+.9*clamp(value,0.,1.);
  float blend = mix(1.-smoothstep(-.13,.10,edge),progress,smoothstep(.5,.98,progress));
  blend *= smoothstep(.0,.12,progress);
  color = vec4(texture(dye,vec2(u,.25+.5*blend)).rgb,1.);
}`;

function shader(gl: WebGL2RenderingContext, type: number, code: string) {
  const part = gl.createShader(type);
  if (!part) throw new Error('Shader unavailable');
  gl.shaderSource(part, code);
  gl.compileShader(part);
  return part;
}

function bindTexture(gl: WebGL2RenderingContext, slot: number) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + slot);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

const ramps = editions.map(({ dye }) =>
  dye.flatMap((hex) => [0, 2, 4].map((n) => parseInt(hex.slice(n, n + 2), 16)).concat(255)),
);

export function lightLiquid(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  scene: React.RefObject<Pose>,
  input: React.RefObject<SceneInput>,
) {
  const gl = canvas.getContext('webgl2', {
    alpha: false, antialias: false, depth: false, powerPreference: 'low-power',
  });
  if (!gl) return;
  const program = gl.createProgram();
  for (const part of [shader(gl, gl.VERTEX_SHADER, vertex), shader(gl, gl.FRAGMENT_SHADER, fragment)]) {
    gl.attachShader(program, part);
    gl.deleteShader(part);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const clock = uniform('t');
  const offset = uniform('offset');
  const touch = uniform('touchPoint');
  const playhead = uniform('playhead');
  const aspect = uniform('aspect');
  const plate = bindTexture(gl, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.uniform1i(uniform('plate'), 0);
  const dye = bindTexture(gl, 1);
  gl.uniform1i(uniform('dye'), 1);
  const recolor = (from: number, to: number) => {
    const pixels = new Uint8Array([...ramps[from], ...ramps[to]]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 10, 2, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  };

  let w = 0, h = 0, left = 0, top = 0;
  let last = 0, frame = 0, start = -Infinity;
  let active = scene.current.index;
  let source = active;
  recolor(active, active);
  const resize = () => {
    // Distortion is very slight. More pixels than this cost battery life
    // without improving type or glass detail, which have separate layers.
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    left = canvas.offsetLeft;
    top = canvas.offsetTop;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(2200000 / (w * h)));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(aspect, w / h);
    last = 0;
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  const tick = (now: number) => {
    if (gl.isContextLost()) {
      canvas.removeAttribute('data-ready');
      return;
    }
    frame = requestAnimationFrame(tick);
    const { index, at } = scene.current;
    if (active !== index) {
      if (now - start > 245) source = active;
      recolor(source, index);
      active = index;
      start = at + pressTime;
    }
    const v = input.current;
    const age = Math.max(0, now - v.touched);
    const progress = clamp((now - start) / 945);
    const idle = progress === 1 && age > 1150 && Math.abs(v.drag) < .01;
    if (!w || !h || now - last < (idle ? 31 : 15)) return;
    last = now;
    gl.uniform1f(clock, (now % 3600000) / 1000);
    gl.uniform3f(playhead, (v.originX-left)/w, (v.originY-top)/h, progress);
    gl.uniform2f(offset, -v.x + 1.8*v.drag, -v.y + 1.7*v.drift);
    gl.uniform3f(touch, (v.pointerX-left)/w, (v.pointerY-top)/h, v.touched ? Math.exp(-age/440) : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!canvas.hasAttribute('data-ready')) canvas.setAttribute('data-ready', '');
  };
  frame = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    gl.deleteTexture(plate);
    gl.deleteTexture(dye);
    gl.deleteProgram(program);
    canvas.removeAttribute('data-ready');
  };
}
