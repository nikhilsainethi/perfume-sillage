import type { AccordFamily, Perfume } from '@/domain/types';
import { PRODUCT_IMAGES } from '@/data/productImages';

export type Shape = 'edp' | 'edt' | 'parfum' | 'edc' | 'vial' | 'atelier';

const BASE = import.meta.env.BASE_URL;

/** Paper label position in each render: left, top, width, height in percent. */
export const LABEL: Record<Shape, [number, number, number, number]> = {
  edp: [33.79, 50.06, 32.39, 22.25],
  edt: [37.08, 45.04, 25.81, 24.44],
  parfum: [33.7, 66.52, 32.58, 13.29],
  edc: [36.78, 52.8, 26.4, 24.08],
  vial: [35.07, 56.83, 29.83, 22.15],
  atelier: [35.78, 70.24, 28.43, 13.22],
};

export const SHAPE_MEANING: Record<Exclude<Shape, 'atelier'>, string> = {
  parfum: 'Parfum or extrait',
  edp: 'Eau de parfum',
  edt: 'Eau de toilette',
  edc: 'Eau de cologne',
  vial: 'Concentration not recorded',
};

export function shapeOf(p: Perfume): Shape {
  if (p.id.startsWith('creation:')) return 'atelier';
  switch (p.concentration) {
    case 'extrait':
    case 'parfum':
      return 'parfum';
    case 'edp':
    case 'edt':
    case 'edc':
      return p.concentration;
    default:
      return 'vial';
  }
}

export function flaconSrc(shape: Shape, family: AccordFamily, small = false) {
  return `${BASE}bottles/${shape}-${family}${small ? '-s' : ''}.webp`;
}

/** Large and small image URLs for a scent. */
export function bottleSrc(p: Perfume) {
  const large = p.photo ?? flaconSrc(shapeOf(p), p.accords[0]?.family ?? 'sweet');
  const product = !!PRODUCT_IMAGES[p.id];
  const small = large.replace(/\.webp$/, '-s.webp');
  return { large, small, product, srcSet: product ? undefined : `${small} 264w, ${large} 880w` };
}

const fitted = new Map<string, number>();

/** Largest type size (in percent of the picture width) at which the name wraps inside its label. */
export function fitName(name: string, shape: Shape): number {
  const key = `${shape}|${name}`;
  const hit = fitted.get(key);
  if (hit) return hit;
  const w = LABEL[shape][2] * 0.8;
  const h = LABEL[shape][3] * 1.25 * 0.82;
  const words = name.split(/\s+/);
  let size = 6;
  for (; size > 1.8; size -= 0.2) {
    const max = w / (size * 0.52);
    let lines = 1;
    let used = 0;
    let ok = true;
    for (const word of words) {
      if (word.length > max) ok = false;
      const next = used ? used + 1 + word.length : word.length;
      if (next > max) {
        lines += 1;
        used = word.length;
      } else used = next;
    }
    if (ok && lines * size * 1.06 <= h) break;
  }
  fitted.set(key, size);
  return size;
}
