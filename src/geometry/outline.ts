// The plate's silhouette, as four named edges: the top and bottom run left to right,
// the ends run top to bottom and own whatever is cut from their corners.
import { CENTRED, CORNERED, type Design, type End, type Rim } from '../design';
import type { Vec2 } from './conemap';
import { hash } from './patterns';

export interface Outline {
  top: Vec2[];
  bottom: Vec2[];
  left: Vec2[];
  right: Vec2[];
}

const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 14): Vec2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const Q = Math.PI / 2;

/** How far a scroll's flat part is set in from its rolls. */
export const pinchOf = (d: Pick<Design, 'left' | 'right'>, h: number) =>
  d.left.shape === 'scroll' || d.right.shape === 'scroll' ? Math.min(0.4, h * 0.08) : 0;

/** The most an end can be cut on a plate h tall. */
export const cutLimit = (e: Pick<End, 'shape' | 'which'>, h: number) =>
  e.shape === 'square' ? 0 : CORNERED.has(e.shape) ? (e.which === 'both' ? h / 2 : h) - 0.02 : h * 2;

/** One corner cut c deep, from the long edge round to the end: x in from the end, y in from the long edge. */
function corner(shape: End['shape'], c: number): Vec2[] {
  switch (shape) {
    case 'round':
      return arc(c, c, c, -Q, -2 * Q);
    case 'chamfer':
      return [[c, 0], [0, c]];
    case 'notch':
      return [[c, 0], [c, c], [0, c]];
    case 'scoop':
      return arc(0, 0, c, 0, Q);
    case 'shoulder':
      return [[c, 0], [c, c / 2], [c / 2, c / 2], [c / 2, c], [0, c]];
    default:
      return [[0, 0]];
  }
}

/** An end from the top edge to the bottom one: x in from its furthest reach, y down from the top. */
export function endPath(e: End, h: number, pinch = 0, seed = 0): Vec2[] {
  const c = Math.max(0.02, Math.min(e.cut, cutLimit(e, h)));
  if (e.shape === 'square') return [[0, 0], [0, h]];
  if (CORNERED.has(e.shape)) {
    const top = e.which === 'bottom' ? ([[0, 0]] as Vec2[]) : corner(e.shape, c);
    const low = e.which === 'top' ? ([[0, 0]] as Vec2[]) : corner(e.shape, c);
    return clean([...top, ...low.reverse().map(([x, y]): Vec2 => [x, h - y])]);
  }
  const at = (list: [number, number][]) => list.map(([x, y]): Vec2 => [x * c, y * h]);
  switch (e.shape) {
    case 'point': // slightly full flanks, like a spearhead
      return Array.from({ length: 25 }, (_, i): Vec2 => {
        const t = i / 24;
        return [c * Math.pow(Math.abs(2 * t - 1), 1.25), t * h];
      });
    case 'swallow':
      return at([[0, 0], [1, 0.5], [0, 1]]);
    case 'slant':
      return at(e.which === 'bottom' ? [[0, 0], [1, 1]] : [[1, 0], [0, 1]]);
    case 'bracket': { // a brace: two quarter curves in, meeting at a small point
      const n = 10;
      const half = Array.from({ length: n + 1 }, (_, i): Vec2 => {
        const a = (i / n) * Q;
        return [c * (0.45 + 0.55 * Math.cos(a)), h * 0.32 * Math.sin(a)];
      });
      const tip = Array.from({ length: n + 1 }, (_, i): Vec2 => {
        const a = (i / n) * Q;
        return [c * 0.45 * (1 - Math.sin(a)) , h * (0.32 + 0.18 * (1 - Math.cos(a)))];
      });
      const top = [...half, ...tip.slice(1)];
      return [...top, ...top.slice(0, -1).reverse().map(([x, y]): Vec2 => [x, h - y])];
    }
    case 'tab':
      return at([[1, 0], [1, 0.2], [0, 0.2], [0, 0.8], [1, 0.8], [1, 1]]);
    case 'fang': { // a hooked claw, curling up
      const n = 16;
      const tip: Vec2 = [0, h * 0.06];
      const out: Vec2[] = [[c, 0]];
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        out.push([c * (1 - t) ** 1.15, h * 0.26 * Math.sin(t * Math.PI) * 0.9 + tip[1] * t]);
      }
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        out.push([c * t ** 1.9, tip[1] + (h - tip[1]) * Math.sin(t * Q) ** 1.05]);
      }
      return clean(out);
    }
    case 'gear': { // half a cog
      const teeth = 5;
      const out: Vec2[] = [];
      const point = (a: number, r: number): Vec2 => [c - c * r * Math.sin(a), h / 2 - (h / 2) * r * Math.cos(a)];
      for (let k = 0; k < teeth; k++) {
        const a = ((k + 0.5) / teeth) * Math.PI;
        const w = Math.PI / teeth / 2;
        out.push(point(a - w, 0.76), point(a - w * 0.62, 0.99), point(a + w * 0.62, 0.99), point(a + w, 0.76));
      }
      return [[c, 0], ...out, [c, h]];
    }
    case 'wave':
      return Array.from({ length: 33 }, (_, i): Vec2 => {
        const t = i / 32;
        return [c * (0.5 - 0.5 * Math.cos(t * Math.PI * 4)), t * h];
      });
    case 'torn': {
      const n = Math.max(5, Math.round(h / 0.45));
      const out: Vec2[] = [[c * 0.4, 0]];
      for (let i = 1; i < n; i++) out.push([c * hash(i, 5, seed), (h * (i + 0.5 * (hash(i, 6, seed) - 0.5))) / n]);
      return [...out, [c * 0.55, h]];
    }
    case 'scroll':
      return [[c, 0], [c, -pinch], [0, -pinch], [0, h + pinch], [c, h + pinch], [c, h]];
  }
  return [[0, 0], [0, h]];
}

/** The outline of a long edge: x along it from 0 to L, y how far out it stands. */
export function skyline(r: Rim, L: number, seed = 0): Vec2[] {
  const a = r.rise;
  if (r.skyline === 'straight' || a <= 0.01 || L < 1) return [[0, 0], [L, 0]];
  if (CENTRED.has(r.skyline)) {
    const w = Math.max(0.8, Math.min(1, r.span) * L);
    const x0 = (L - w) / 2;
    const at = (list: [number, number][]) => list.map(([u, v]): Vec2 => [x0 + u * w, v * a]);
    const side = Math.min(0.18, (a * 0.25) / w);
    let mid: Vec2[] = [];
    if (r.skyline === 'arch') mid = Array.from({ length: 49 }, (_, i): Vec2 => [x0 + (w * i) / 48, a * (1 - (i / 24 - 1) ** 2)]);
    else if (r.skyline === 'dome') mid = Array.from({ length: 49 }, (_, i): Vec2 => [x0 + (w * i) / 48, a * (0.5 - 0.5 * Math.cos((i / 48) * Math.PI * 2))]);
    else if (r.skyline === 'gable') mid = at([[0, 0], [0.5, 1], [1, 0]]);
    else if (r.skyline === 'step') mid = at([[0, 0], [side, 1], [1 - side, 1], [1, 0]]);
    else mid = at([[0, 0], [0, 0.34], [0.14, 0.34], [0.14, 0.67], [0.28, 0.67], [0.28, 1], [0.72, 1], [0.72, 0.67], [0.86, 0.67], [0.86, 0.34], [1, 0.34], [1, 0]]);
    return clean([[0, 0], ...mid, [L, 0]]);
  }
  const p = Math.max(0.3, r.pitch);
  const n = Math.max(1, Math.round(L / p));
  const out: Vec2[] = [];
  switch (r.skyline) {
    case 'battlement': {
      const q = L / (n + 0.5);
      for (let k = 0; k <= n; k++) {
        out.push([k * q, 0], [(k + 0.5) * q, 0]);
        if (k < n) out.push([(k + 0.5) * q, -a], [(k + 1) * q, -a]);
      }
      break;
    }
    case 'spikes':
      for (let k = 0; k < n; k++) out.push([(k * L) / n, 0], [((k + 0.5) * L) / n, -a]);
      out.push([L, 0]);
      break;
    case 'scallop':
      for (let i = 0; i <= n * 16; i++) {
        const f = ((i / 16 + 0.5) % 1) * 2 - 1;
        out.push([(i / (n * 16)) * L, -a + a * Math.sqrt(Math.max(0, 1 - f * f))]);
      }
      break;
    case 'wave':
      for (let i = 0; i <= n * 14; i++) out.push([(i / (n * 14)) * L, -a * (0.5 - 0.5 * Math.cos((i / 14) * Math.PI * 2))]);
      break;
    default: { // torn
      const m = Math.max(3, Math.round(L / (p * 0.35)));
      out.push([0, 0]);
      for (let i = 1; i < m; i++) out.push([(L * (i + 0.6 * (hash(i, 7, seed) - 0.5))) / m, -a * hash(i, 8, seed) ** 1.6]);
      out.push([L, 0]);
    }
  }
  return clean(out);
}

/** How far an edge can bite into the plate, and stand out of it. */
export const bite = (r: Rim) => (r.skyline === 'straight' || CENTRED.has(r.skyline) ? 0 : r.rise);
export const crown = (r: Rim) => (CENTRED.has(r.skyline) ? r.rise : 0);

function clean(p: Vec2[]): Vec2[] {
  return p.filter((q, i) => !i || Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) > 1e-4);
}

/** The whole silhouette of a plate W wide from y0 to y1, centred on x = 0. */
export function outlineOf(d: Pick<Design, 'top' | 'bottom' | 'left' | 'right' | 'surface'>, W: number, y0: number, y1: number): Outline {
  const seed = d.surface.seed;
  const pinch = pinchOf(d, y1 - y0);
  const hi = y1 - pinch;
  const lo = y0 + pinch;
  const h = hi - lo;
  const left = endPath(d.left, h, pinch, seed + 31).map(([x, y]): Vec2 => [-W / 2 + x, hi - y]);
  const right = endPath(d.right, h, pinch, seed + 57).map(([x, y]): Vec2 => [W / 2 - x, hi - y]);
  const run = (a: Vec2, b: Vec2, r: Rim, out: 1 | -1, k: number) => {
    const L = b[0] - a[0];
    const pts = skyline(r, Math.max(0.1, L), seed + k);
    return pts.map(([x, y]): Vec2 => [a[0] + x, a[1] + y * out]);
  };
  return {
    left,
    right,
    top: run(left[0], right[0], d.top, 1, 11),
    // the bottom rests on the table, so shapes in its middle are cut upwards instead
    bottom: run(left[left.length - 1], right[right.length - 1], d.bottom, CENTRED.has(d.bottom.skyline) ? 1 : -1, 23),
  };
}

/** As one closed line, anticlockwise. */
export const loopOf = (o: Outline): Vec2[] =>
  clean([...o.bottom, ...o.right.slice(0, -1).reverse(), ...o.top.slice(0, -1).reverse(), ...o.left.slice(1, -1)]);

/** Room to leave at an end so the name keeps clear of its shape. */
export function endRoom(e: End, h: number): number {
  const c = Math.min(e.cut, cutLimit(e, h));
  const k: Record<End['shape'], number> = {
    square: 0, round: 0.35, chamfer: 0.35, notch: 0.5, scoop: 0.55, shoulder: 0.5,
    point: 0.62, swallow: 1, slant: 0.75, bracket: 0.8, tab: 0.9, fang: 0.75, gear: 0.6, wave: 1, torn: 1, scroll: 1,
  };
  return Math.max(0, c) * k[e.shape];
}
