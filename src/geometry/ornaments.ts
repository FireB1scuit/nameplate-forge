// Trim decorations, drawn for the size they really are. A rim is about half a millimetre wide and an end
// only four tall, so each one is a few bold parts, never a shrunken copy of a large pattern: no line is
// thinner than a printer can make, the pieces are always whole, and both halves of an edge mirror each other.
import { isCord, type Detail, type End, type Rim, type Trim } from '../design';
import type { Vec2 } from './conemap';
import type { Path } from './path';
import { cov, hash } from './patterns';

/** Thinnest raised line or gap worth drawing on a trim, mm. */
export const FINE = 0.15;
const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);

interface Look {
  /** narrowest trim it reads on: along a rim, and at an end, where there is more room */
  rim: number;
  end: number;
  /** pieces: how wide one is on a trim w wide. bands: length of one repeat */
  size: (w: number) => number;
  /** pieces: middle to middle. bands: shortest repeat that still prints */
  gap: (w: number) => number;
  height: number;
}
/** Single pieces fixed to the trim. They may be larger than it and stand over its inner edge. */
const PIECE: Partial<Record<Detail, Look>> = {
  rivets: { rim: 0.4, end: 0.75, size: (w) => clamp(w * 0.9, 0.45, 0.8), gap: (w) => Math.max(2.4, w * 3), height: 0.24 },
  bolts: { rim: 0.45, end: 0.85, size: (w) => clamp(w, 0.75, 1), gap: () => 4.5, height: 0.28 },
  spikes: { rim: 0.45, end: 0.8, size: (w) => clamp(w, 0.55, 0.9), gap: (w) => Math.max(1.5, w * 2), height: 0.36 },
  squares: { rim: 0.4, end: 0.75, size: (w) => clamp(w, 0.5, 0.8), gap: (w) => Math.max(2, w * 2.6), height: 0.22 },
  diamonds: { rim: 0.45, end: 0.75, size: (w) => clamp(w, 0.5, 0.85), gap: (w) => Math.max(3, w * 3.4), height: 0.26 },
  straps: { rim: 0.4, end: 0.75, size: (w) => clamp(w * 1.1, 0.7, 1), gap: () => 5, height: 0.2 },
  skulls: { rim: 0.5, end: 0.95, size: (w) => clamp(w * 1.15, 1, 1.3), gap: () => 5, height: 0.42 },
  icon: { rim: 0.5, end: 0.95, size: (w) => clamp(w * 1.1, 0.95, 1.3), gap: () => 4.5, height: 0.26 },
};
/** Running bands. The trim itself is made level underneath, so the band is all there is to see. */
const BAND: Partial<Record<Detail, Look>> = {
  beads: { rim: 0.42, end: 0.7, size: (w) => w * 1.04, gap: (w) => Math.max(0.4, w), height: 0.16 },
  notches: { rim: 0.4, end: 0.8, size: (w) => clamp(w * 1.1, 0.6, 1), gap: () => 0.46, height: 0.2 },
  panels: { rim: 0.42, end: 0.8, size: () => 3, gap: (w) => w + 0.9, height: 0.18 },
  hazard: { rim: 0.55, end: 0.95, size: (w) => clamp(w * 1.7, 1, 1.8), gap: () => 0.85, height: 0.18 },
  chevrons: { rim: 0.55, end: 0.95, size: (w) => clamp(w * 1.25, 0.8, 1.3), gap: () => 0.62, height: 0.18 },
  zigzag: { rim: 0.5, end: 0.85, size: (w) => clamp(w * 1.2, 0.7, 1.2), gap: () => 0.55, height: 0.24 },
  wave: { rim: 0.55, end: 0.85, size: (w) => clamp(w * 2.1, 1.4, 2.6), gap: () => 1.1, height: 0.2 },
  leaves: { rim: 0.65, end: 0.95, size: (w) => clamp(w * 0.95, 0.65, 1.2), gap: (w) => w * 0.62, height: 0.26 },
  meander: { rim: 0.6, end: 0.95, size: (w) => (w < KEY ? clamp(w * 2.1, 1.2, 1.9) : w * 1.28), gap: (w) => (w < KEY ? 1 : w * 1.05), height: 0.18 },
  runes: { rim: 0.75, end: 0.95, size: (w) => w * 0.95, gap: (w) => w * 0.72, height: 0.18 },
};
/** From this width up there is room for a Greek key that turns back on itself. */
const KEY = 0.88;

export const PIECES = new Set(Object.keys(PIECE) as Detail[]);
export const BANDS = new Set(Object.keys(BAND) as Detail[]);
const decorated = (t: Trim) => t.profile !== 'none' && !isCord(t.profile);
export const hasPieces = (t: Trim) => decorated(t) && PIECES.has(t.detail) && t.detailHeight !== 0;
export const hasBand = (t: Trim) => decorated(t) && BANDS.has(t.detail) && t.detailHeight !== 0;
/** Narrowest trim a decoration still reads on. */
export const leastWidth = (d: Detail) => (PIECE[d] ?? BAND[d])?.rim ?? 0;

/** Good starting sizes for a decoration. The trim is widened if it is too narrow to carry it, never narrowed. */
export function detailDefaults(d: Detail, width: number, at: 'rim' | 'end' = 'rim'): Pick<Trim, 'width' | 'detailSize' | 'detailGap' | 'detailHeight'> {
  const r = (n: number) => Math.round(n * 100) / 100;
  const look = PIECE[d] ?? BAND[d];
  if (!look) return { width, detailSize: 0.5, detailGap: 2.4, detailHeight: 0.2 };
  const w = Math.max(width, look[at]);
  return { width: w, detailSize: r(look.size(w)), detailGap: PIECE[d] ? r(look.gap(w)) : 2.4, detailHeight: look.height };
}

// ------------------------------------------------------------------ single pieces

/** How far a piece of radius 1 reaches across the trim. */
const across = (k: Detail) => ({ diamonds: 0.95, squares: 0.92, spikes: 0.96 } as Partial<Record<Detail, number>>)[k] ?? 1;
/** Radius of a trim's pieces, and how far in from the plate's edge their middles sit: never over the outer edge. */
export function pieceSize(t: Trim): { r: number; at: number; reach: number } {
  if (t.detail === 'straps') return { r: t.detailSize / 2, at: t.width / 2, reach: t.width + 0.08 };
  const r = Math.min(t.detailSize / 2, (t.width + 0.7) / 2);
  const at = Math.max(t.width / 2, r * across(t.detail) + 0.02);
  return { r, at, reach: at + r * across(t.detail) };
}
/** How far a trim reaches in from the edge, with anything fixed to it. */
export const trimDepth = (t: Trim) =>
  t.profile === 'none' ? 0 : Math.max(t.width + (t.edge === 'straight' || isCord(t.profile) ? 0 : t.edgeDepth), hasPieces(t) ? pieceSize(t).reach : 0);

/** Height, 0..1, of one piece at (a, b) from its middle: a along the trim, b across it. r = its radius, w = the trim's width. */
export function pieceHeight(kind: Detail, a: number, b: number, r: number, e: number, w = r * 2): number {
  const x = Math.abs(a);
  const y = Math.abs(b);
  switch (kind) {
    case 'rivets': {
      const d = Math.hypot(a, b) / r;
      return d >= 1 ? 0 : 0.2 + 0.8 * Math.sqrt(1 - d * d);
    }
    case 'bolts': {
      const m = r * 0.88 - Math.max(x, x * 0.5 + y * 0.866); // six flats
      return m <= 0 ? 0 : 0.6 + 0.4 * Math.min(1, m / Math.max(e, r * 0.28));
    }
    case 'spikes': {
      const m = 1 - Math.max(x, y) / (r * 0.96);
      return m <= 0 ? 0 : 0.12 + 0.88 * m;
    }
    case 'squares': {
      const m = r * 0.92 - Math.max(x, y);
      return m <= 0 ? 0 : 0.5 + 0.5 * Math.min(1, m / Math.max(e, r * 0.3));
    }
    case 'diamonds': {
      const m = 1 - x / (r * 1.5) - y / (r * 0.95);
      return m <= 0 ? 0 : 0.25 + 0.75 * Math.min(1, m * 1.5);
    }
    case 'straps': {
      const m = Math.min(r - x, w / 2 + 0.08 - y);
      return m <= 0 ? 0 : 0.6 + 0.4 * Math.min(1, m / Math.max(e, 0.12));
    }
    case 'skulls': return skull(x / r, b / r, e / r);
    default: return 0;
  }
}
/** A skull seen from the front, about 2 tall, drawn with holes big enough to print at a millimetre. */
function skull(x: number, y: number, e: number): number {
  const dome = 1 - Math.hypot(x / 0.86, (y - 0.24) / 0.76);
  const jaw = Math.min(0.46 - x, 0.42 - Math.abs(y + 0.56)) / 0.46;
  const m = Math.max(dome, jaw);
  if (m <= 0) return 0;
  let h = 0.3 + 0.7 * Math.sqrt(Math.min(1, m * 1.9));
  h -= 0.75 * cov(0.27 - Math.hypot(x - 0.38, (y - 0.06) * 1.05), e); // eyes
  h -= 0.55 * cov(Math.min(0.13 - x, 0.13 - Math.abs(y + 0.36)), e); // nose
  if (y < -0.6) h -= 0.4 * cov(0.07 - Math.abs(x - 0.02), e); // teeth
  return Math.max(0.05, h);
}

// ------------------------------------------------------------------ running bands

type Stroke = [number, number, number, number];
/** Letters of the old runic row, on a grid 0..1 across and 0..1 up: strokes that suit a chisel. */
const RUNES: Stroke[][] = [
  [[0, 0, 0, 1], [0, 0.62, 0.8, 1], [0, 0.22, 0.8, 0.62]], // fehu
  [[0, 0, 0, 1], [0, 1, 0.8, 0.7], [0.8, 0.7, 0.8, 0]], // uruz
  [[0, 0, 0, 1], [0, 0.8, 0.7, 0.5], [0.7, 0.5, 0, 0.2]], // thurisaz
  [[0, 0, 0, 1], [0, 1, 0.8, 0.7], [0, 0.6, 0.8, 0.3]], // ansuz
  [[0, 0, 0, 1], [0, 1, 0.75, 0.75], [0.75, 0.75, 0, 0.45], [0, 0.45, 0.8, 0]], // raidho
  [[0.75, 1, 0.1, 0.5], [0.1, 0.5, 0.75, 0]], // kaunan
  [[0, 0, 0.85, 1], [0, 1, 0.85, 0]], // gebo
  [[0, 0, 0, 1], [0.85, 0, 0.85, 1], [0, 0.72, 0.85, 0.32]], // hagalaz
  [[0.42, 0, 0.42, 1], [0, 0.72, 0.85, 0.36]], // naudiz
  [[0, 0, 0, 1], [0, 1, 0.75, 0.62]], // laguz
  [[0.42, 1, 0, 0.5], [0, 0.5, 0.42, 0], [0.42, 0, 0.84, 0.5], [0.84, 0.5, 0.42, 1]], // ingwaz
  [[0, 0, 0, 1], [0.9, 0, 0.9, 1], [0, 1, 0.45, 0.62], [0.45, 0.62, 0.9, 1]], // ehwaz
  [[0, 0, 0, 1], [0.9, 0, 0.9, 1], [0, 1, 0.9, 0], [0, 0, 0.9, 1]], // dagaz
];
const near = (px: number, py: number, [ax, ay, bx, by]: Stroke, sx: number, sy: number) => {
  const dx = (bx - ax) * sx;
  const dy = (by - ay) * sy;
  const x = px - ax * sx;
  const y = py - ay * sy;
  const k = clamp((x * dx + y * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(x - k * dx, y - k * dy);
};

/** Where a point falls in a band: f from the middle of its repeat, pointing towards the middle of the edge. */
export interface Spot {
  f: number;
  period: number;
  cell: number;
  /** how many more there are behind it and ahead of it, going the way it points */
  behind: number;
  ahead: number;
}
export type Edge = 'top' | 'bottom' | 'left' | 'right';
/** Height, 0..1, of a running band. y = in from the trim's centre line, w = trim width. */
export function bandHeight(kind: Detail, { f, period: p, cell, behind, ahead }: Spot, y: number, w: number, e: number, edge: Edge = 'top'): number {
  const half = w / 2;
  const line = clamp(w * 0.2, FINE, 0.45); // a stroke's width
  const rim = Math.abs(y);
  switch (kind) {
    case 'beads': {
      const d = Math.hypot(f, y) / (Math.min(p, w) * 0.5);
      return d >= 1 ? 0 : Math.sqrt(1 - d * d);
    }
    case 'notches': return cov(p / 2 - clamp(p * 0.42, FINE, 0.4) / 2 - Math.abs(f), e);
    case 'panels': {
      const x = p / 2 - clamp(w * 0.35, 0.16, 0.4) - Math.abs(f);
      const m = Math.min(half - clamp(w * 0.18, 0.08, 0.3) - rim, x, (x + half - rim - 0.1) * 0.7071);
      return cov(m, e);
    }
    case 'hazard': return cov((p / 4 - Math.abs(f)) * 0.7071, e);
    case 'chevrons': return cov((p * 0.25 - Math.abs(f)) * 0.72, e);
    case 'zigzag': return cov((p * 0.5 * (1 - (y + half) / (w * 0.97)) - Math.abs(f)) * 0.8, e);
    case 'wave': {
      const a = half - line / 2 - 0.05;
      const k = (2 * Math.PI) / p;
      return cov(line / 2 - Math.abs(y - a * Math.cos(f * k)) / Math.hypot(1, a * k * Math.sin(f * k)), e);
    }
    case 'leaves': {
      // a laurel branch: a pair of leaves each time, growing out of the stem and on towards the middle
      let v = 0;
      for (let k = behind ? -1 : 0; k <= (ahead ? 1 : 0); k++) {
        const x = f - k * p + p * 0.62;
        const long = Math.hypot(p * 1.15, half * 0.8);
        const c = (p * 1.15) / long;
        const s = (half * 0.8) / long;
        const u = (x * c + rim * s) / long; // 0 at the stem, 1 at the tip
        if (u <= 0 || u >= 1) continue;
        const wide = half * 0.4 * Math.sin(Math.PI * u ** 0.85);
        const m = wide - Math.abs(-x * s + rim * c - half * 0.1);
        if (m > 0) v = Math.max(v, Math.min(1, 0.45 + m / (half * 0.4)));
      }
      return v;
    }
    case 'meander': {
      const a = half - line / 2 - 0.04;
      if (w < KEY) { // a square wave
        const x = Math.abs(f);
        const q = p / 4;
        const flat = x < q ? Math.max(0, Math.abs(y - a)) : Math.abs(y + a);
        const wall = rim <= a ? Math.abs(x - q) : 9;
        return cov(line / 2 - Math.min(flat, wall), e);
      }
      const u = a / 2; // five lanes: line, gap, line, gap, line
      const l: Stroke[] = [[-p / 2, -a, p / 2, -a], [-u * 1.5, -a, -u * 1.5, a], [-u * 1.5, a, u * 1.5, a], [u * 1.5, a, u * 1.5, 0], [u * 1.5, 0, 0, 0]];
      let d = 9;
      for (const s of l) d = Math.min(d, near(f, y, s, 1, 1));
      return cov(Math.min(line / 2, u * 0.5) - d, e);
    }
    case 'runes': {
      const tall = w - 0.18;
      const wide = tall * 0.72;
      const [x, v] = edge === 'top' ? [f, -y] : edge === 'bottom' ? [f, y] : [edge === 'left' ? y : -y, -f];
      const rune = RUNES[Math.floor(hash(cell, 11, edge.length) * RUNES.length)];
      const span = Math.max(...rune.map((s) => Math.max(s[0], s[2]))) + Math.min(...rune.map((s) => Math.min(s[0], s[2])));
      const pen = clamp(tall * 0.2, 0.17, 0.4) / 2;
      let d = 9;
      for (const s of rune) d = Math.min(d, near(x + (span / 2) * (wide - pen), v + tall / 2 - pen, s, wide - pen, tall - 2 * pen));
      return cov(pen - d, e);
    }
    default: return 0;
  }
}
/** Pearls hang on a thin ledge; every other band stands on the trim. */
export const ledge = (t: Trim) => (t.detail === 'beads' && t.detailHeight > 0 ? 0.4 : 1);

// ------------------------------------------------------------------ fitting them to an edge

/** A stretch of an edge, as distances along it. */
export type Run = [number, number];

/** The straight or gently curved stretches of an edge, stopping short of each sharp corner's joint and each tight curl. */
export function legs(path: Path, w: number, [from, to]: Run): Run[] {
  const { pts, len } = path;
  const out: Run[] = [];
  let a = from;
  const push = (b: number) => {
    if (Math.min(b, to) - Math.max(a, from) > 0.3) out.push([Math.max(a, from), Math.min(b, to)]);
  };
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, q, r] = [pts[i - 1], pts[i], pts[i + 1]];
    const turn = Math.abs(Math.atan2((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]), (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1])));
    const tight = turn > 0.02 && (2 * turn) / (len[i + 1] - len[i - 1]) > 1 / (0.7 * w);
    if (turn < 0.42 && !tight) continue;
    const gap = Math.min(w, w * Math.tan(Math.min(turn, 2.4) / 2)) + 0.06;
    push(len[i] - gap);
    a = len[i] + gap;
  }
  push(to);
  return out;
}

/** How much of an edge its joint with the next one takes up. u and v point away from the corner along each. */
export function joint(u: Vec2, v: Vec2, own: number, other: number): number {
  const l = Math.hypot(...u) * Math.hypot(...v) || 1;
  const cos = -(u[0] * v[0] + u[1] * v[1]) / l;
  const sin = Math.max(0.3, Math.abs(u[0] * v[1] - u[1] * v[0]) / l);
  return clamp((other - own * cos) / sin, 0, 3 * Math.max(own, other));
}

/** How far a slanted piece leans along the edge at y in from the trim's centre line. */
export function lean(kind: Detail, y: number, w: number): number {
  return kind === 'hazard' ? y : kind === 'chevrons' ? Math.abs(y) * 0.95 - w * 0.2375 : 0;
}
export interface Fit { from: number; to: number; period: number; n: number }
/** Spreads whole repeats over each stretch, an even number where the band points both ways. */
export function fitBand(kind: Detail, runs: Run[], w: number, size: number, total: number): Fit[] {
  const look = BAND[kind];
  if (!look) return [];
  const least = look.gap(w);
  // odd bits left between corners and curls stay plain
  runs = runs.filter(([a, b]) => b - a >= w * 1.1);
  if (runs.reduce((s, [a, b]) => s + b - a, 0) < total * 0.24) return [];
  const out: Fit[] = [];
  for (const run of runs) {
    // slanted pieces need room to lean, less the gap that is left over beside them
    const inset = kind === 'hazard' ? w / 2 - size * 0.22 : kind === 'chevrons' ? w * 0.2375 - size * 0.22 : 0;
    const [from, to] = [run[0] + inset, run[1] - inset];
    const L = to - from;
    if (L < least * 0.95) continue;
    const both = POINTED.has(kind) && from < total / 2 - 0.2 && to > total / 2 + 0.2;
    const most = Math.max(1, Math.floor(L / least + 0.05));
    let n = clamp(Math.round(L / Math.max(least, size)), 1, most);
    if (both && n % 2) n += n < most ? 1 : n > 1 ? -1 : 0;
    out.push({ from, to, period: L / n, n });
  }
  return out;
}
/** Bands that point somewhere: towards the middle of the edge, so its halves mirror each other. */
const POINTED = new Set<Detail>(['chevrons', 'leaves', 'meander']);
/** The piece at distance s along an edge `total` long, y in from the trim's centre line. */
export function spotAt(kind: Detail, fits: Fit[], along: number, y: number, w: number, total: number): Spot | null {
  const tilt = lean(kind, y, w);
  const s = kind === 'chevrons' && along > total / 2 ? along - tilt : along + tilt;
  for (const { from, to, period, n } of fits) {
    if (s < from || s > to) continue;
    const cell = clamp(Math.floor((s - from) / period), 0, n - 1);
    const f = s - from - (cell + 0.5) * period;
    const mid = from + (cell + 0.5) * period;
    if (!POINTED.has(kind)) return { f, period, cell, behind: cell, ahead: n - 1 - cell };
    const back = mid > total / 2 + 1e-6; // past the middle it points the other way
    const same = from < total / 2 - 0.2 && to > total / 2 + 0.2 && n > 1 ? n / 2 : n;
    const behind = back ? n - 1 - cell : cell;
    return { f: back ? -f : f, period, cell, behind, ahead: same - 1 - behind };
  }
  return null;
}

/** Where single pieces go along the stretches of an edge, evenly and from the middle out. */
export function fitPieces(runs: Run[], r: number, gap: number, total: number): number[] {
  const out: number[] = [];
  for (const [from, to] of runs) {
    const a = from + r + 0.05;
    const b = to - r - 0.05;
    if (b < a - r * 0.3) continue;
    const n = b > a ? Math.floor((b - a) / Math.max(gap, r * 2.2) + 0.35) : 0;
    if (!n) out.push((from + to) / 2);
    else for (let k = 0; k <= n; k++) out.push(a + ((b - a) * k) / n);
  }
  return out.length ? out : [total / 2]; // on a jagged edge, one in the middle
}

/** Do the pieces of a rim and an end meet in the corner, so they share one there? */
export const sharedCorner = (r: Rim, e: End) =>
  hasPieces(r) && hasPieces(e) && r.detail === e.detail && r.detail !== 'straps' && e.shape === 'square' && Math.abs(r.width - e.width) < 0.3 * Math.max(r.width, e.width);
