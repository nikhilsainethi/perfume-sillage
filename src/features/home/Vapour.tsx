import { useEffect, useRef } from 'react';
import { pressTime, releasePoint, smooth, type EditionFamily } from './atomizer';
import nozzles from './nozzles.json';

// The nozzle faces the camera. Fast droplets at the front are out of focus,
// the fine mist behind them travels more slowly and catches the backlight.
function plume() {
  return Array.from({ length: 1050 }, (_, i) => {
    const angle = Math.random() * Math.PI * 2;
    const spread = Math.sqrt(Math.random());
    const speed = (.31 + .93 * Math.random()) * spread;
    const haze = i < 154;
    const near = i % 53 === 0;
    return {
      vx: Math.cos(angle) * speed * .82 - .41,
      vy: Math.sin(angle) * speed * .64 - .105,
      birth: Math.random() * .122,
      life: .34 + Math.random() * .39,
      haze, near,
      size: haze ? 24 + Math.random() * 124 : near ? 5 + Math.random() * 16 : .7 + Math.random() * 1.9,
      opacity: (.45 + Math.random() * .55) * (haze ? .092 : near ? .67 : 1),
    };
  });
}

function softness() {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const ctx = c.getContext('2d')!;
  const light = ctx.createRadialGradient(48, 48, 1, 48, 48, 48);
  light.addColorStop(0, '#fffdf5');
  light.addColorStop(.42, '#fff8df85');
  light.addColorStop(1, '#fff2ce00');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 96, 96);
  return c;
}

interface Props {
  family: EditionFamily;
  at: number;
}

export function Vapour({ family, at }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const { x, y } = releasePoint(nozzles[family]);
    const particles = plume();
    const puff = softness();
    let frame = 0, last = 0;
    const tick = (now: number) => {
      const seconds = (now - at - pressTime) / 1000;
      if (seconds < .9) frame = requestAnimationFrame(tick);
      if (seconds < 0 || now - last < 15) return;
      last = now;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fffbea';
      for (const p of particles) {
        const age = seconds - p.birth;
        if (age <= 0 || age >= p.life) continue;
        const d = 1 - Math.exp(-age * 4.25);
        const px = (x + .7) * 640 + p.vx * d * 590;
        const py = (y + .45) * 800 + p.vy * d * 560 + 150 * age * age;
        const radius = p.size * (.14 + d * 1.48);
        ctx.globalAlpha = p.opacity * smooth(0, .046, age) * (1 - smooth(.05, p.life, age));
        if (p.haze || p.near) {
          ctx.drawImage(puff, px - radius, py - radius, radius * 2, radius * 2);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, 2 * Math.PI);
          ctx.fill();
        }
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [family, at]);

  return <canvas className="vapour" aria-hidden ref={canvas} width={1536} height={1440} />;
}
