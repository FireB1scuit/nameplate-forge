// The heart of the app: everything on the plate becomes a height above its surface, at every point
// of a fine grid. Rims, ends, letters and symbols are all laid over one another here, so nothing
// can float, and turning it into a solid afterwards is always the same simple step.
// The approach comes from Pauldron Forge.
import { isCord, isGear, MATERIALS, type Art, type Design, type Detail, type End, type Field, type Rim, type SymbolLayer, type Trim } from '../design';
import type { ManifoldToplevel } from 'manifold-3d';
import type { Vec2 } from './conemap';
import { section } from './contour';
import type { PlacedSymbol, Plan, Warning } from './layout';
import { bandHeight, fitBand, fitPieces, hasBand, hasPieces, joint, ledge, legs, pieceHeight, pieceSize, sharedCorner, spotAt, type Edge, type Fit as Band } from './ornaments';
import { Path, Region } from './path';
import {
  LAYOUTS, STAMPED, chainAt, chainPeriod, cov, edgeAt, fitRuns, hash, lattice, patternAt,
  pieceAt, pieceOf, profileAt, ropeAt, ropePeriod, stamp, type Fit, type Run,
} from './patterns';
import { ART_PX, MASK_N, reliefAt, sample, type ArtField } from './relief';

/** Thinnest the plate may be left by any carving, mm. */
export const MIN_WALL = 0.3;
/** Thinnest line that survives a resin print, mm. */
export const MIN_LINE = 0.2;

export interface Grid {
  nu: number;
  nv: number;
  x0: number;
  y0: number;
  step: number;
}
/** What covers each point: picture channels, 0..255. */
export interface Zones {
  /** trim, end rather than rim, top half, small pieces and pattern */
  a: Uint8Array;
  /** name, other lines, symbol, symbol backing */
  b: Uint8Array;
  /** name panel, sculpt material (0 = none), recess and edge shading, unused */
  c: Uint8Array;
}
export interface Heights {
  h: Float32Array;
  zones: Zones;
  /** letters to cut right through */
  through: Vec2[][];
  warnings: Warning[];
}

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x);
const shaped = (t: Trim) => t.profile !== 'none' && !isCord(t.profile) && t.edge !== 'straight';

/** A trim laid along one edge, ready to be asked for its height anywhere. */
class Strip {
  readonly w: number;
  /** where its running decoration goes */
  readonly band: Band[];
  private cuts: Fit[];
  private cord: Fit[];
  constructor(
    readonly t: Trim,
    readonly path: Path,
    /** stretches a chain may use, the ones shaped edges may, and the ones its decoration may */
    run: Run[],
    edge: Run[],
    readonly free: Run[],
    private e: number,
    private side: Edge,
  ) {
    this.w = t.profile === 'none' ? 0 : t.width;
    const inside = (r: Run[]) => r.map(([a, b]): Run => [a + 0.04, b - 0.04]);
    this.band = hasBand(t) ? fitBand(t.detail, free, t.width, t.detailSize, path.total) : [];
    this.cuts = shaped(t) ? fitRuns(edge, t.edgeSize, pieceOf('edge')) : [];
    this.cord = t.profile === 'chain' ? fitRuns(inside(run), chainPeriod(t.width), pieceOf('chain')) : [];
  }
  /** height, how much it covers, how much decoration covers, and distance in from its inner edge */
  h = 0;
  cover = 0;
  deco = 0;
  inside = 1e3;
  at(x: number, y: number) {
    const { t, w, e, path } = this;
    this.h = this.cover = this.deco = 0;
    this.inside = 1e3;
    if (!w) return;
    path.near(x, y);
    const { d, s } = path;
    let lim = w;
    if (this.cuts.length) {
      const p = pieceAt(this.cuts, s, 0);
      if (p) lim += t.edgeDepth * edgeAt(t.edge, p.q, p.fit.period);
    }
    this.inside = d - lim;
    this.cover = cov(lim - d, e);
    if (d > lim + e) return;
    if (t.profile === 'chain') {
      const p = pieceAt(this.cord, s, 0);
      this.h = p ? t.height * chainAt(p.q, d - w / 2, w, p.fit.period, p.q > 0 && p.q < p.fit.last * p.fit.period) : 0;
    } else if (t.profile === 'rope') this.h = t.height * ropeAt(s, d - w / 2, w, ropePeriod(w));
    else if (this.band.length) {
      const low = ledge(t);
      this.h = t.height * low * this.cover;
      const at = spotAt(t.detail, this.band, s, d - w / 2, w, path.total);
      if (at) {
        const v = bandHeight(t.detail, at, d - w / 2, w, e, this.side) * this.cover;
        this.h += (t.detailHeight + t.height * (1 - low)) * v;
        this.deco = Math.min(1, v * (t.detail === 'beads' || t.detail === 'leaves' ? 3 : 1));
      }
    } else this.h = t.height * profileAt(t.profile, d / lim, w, e) * this.cover;
  }
}

/** Signed distance (mm, + inside) to a symbol's backing of radius r. */
export function backDist(shape: SymbolLayer['back'], a: number, b: number, r: number): number {
  switch (shape) {
    case 'circle': return r - Math.hypot(a, b);
    case 'ring': return r * 0.1 - Math.abs(Math.hypot(a, b) - r * 0.92);
    case 'square': return r * 0.9 - Math.max(Math.abs(a), Math.abs(b));
    case 'diamond': return (r * 1.3 - Math.abs(a) - Math.abs(b)) * 0.7071;
    case 'hex': return r * 0.92 - Math.max(Math.abs(b), Math.abs(b) * 0.5 + Math.abs(a) * 0.866);
    case 'shield': {
      const w = r * 0.88;
      const top = r * 0.95 - b;
      const x = Math.abs(a);
      if (b > 0) return Math.min(top, w - x);
      const R = w * 1.45;
      return Math.min(top, R - Math.hypot(x - (w - R), b));
    }
    default: return -1e3;
  }
}

/** Signed distance to the panel behind the name: half width w, half height h. */
export function fieldDist(shape: Field['shape'], x: number, y: number, w: number, h: number, seed: number): number {
  const a = Math.abs(x);
  const b = Math.abs(y);
  switch (shape) {
    case 'bar': return Math.min(w - a, h - b);
    case 'round': {
      const r = h * 0.98;
      const qx = a - (w - r);
      const qy = b - (h - r);
      return qx > 0 && qy > 0 ? r - Math.hypot(qx, qy) : Math.min(w - a, h - b);
    }
    case 'chamfer': return Math.min(w - a, h - b, (w + h - h * 0.55 - a - b) * 0.7071);
    case 'notch': {
      const c = h * 0.4;
      return Math.min(w - a, h - b, Math.max(w - c - a, h - c - b));
    }
    case 'ribbon': return Math.min(h - b, (w - h * 0.62 + b * 0.62 - a) * 0.85);
    case 'torn': {
      const rag = (hash(Math.floor(y / 0.28), x < 0 ? 3 : 4, seed) - 0.5) * 0.7;
      const nick = (0.5 + 0.5 * Math.sin(x * 1.9 + seed) * Math.sin(x * 0.7 + (y > 0 ? 2 : 0))) * 0.16;
      return Math.min(w - 0.2 + rag - a, h - nick - b);
    }
    default: return -1e3;
  }
}

/** Local artwork coordinates of a plate point, in unrotated millimetres. */
interface Lay {
  s: PlacedSymbol;
  f: ArtField;
  mm: number;
  cos: number;
  sin: number;
  reach: number;
  thick: number;
}
export function lay(s: PlacedSymbol, f: ArtField): Lay {
  const l = s.layer;
  const mm = l.size / ART_PX;
  const r = (s.rotation * Math.PI) / 180;
  const art = Math.hypot(f.halfW * l.stretch, f.halfH) * mm + Math.max(0, l.weight);
  const back = l.back === 'none' ? 0 : (l.size / 2) * l.backSize * 1.45;
  return { s, f, mm, cos: Math.cos(r), sin: Math.sin(r), reach: Math.max(art, back) + Math.max(0, l.gap) + 0.15, thick: f.thickest * mm + l.weight };
}
/** Distance to the edge of a symbol's artwork, + inside. */
export function artDist(p: Lay, a: number, b: number): number {
  const l = p.s.layer;
  const u = (p.s.flip ? -a : a) / l.stretch / p.mm + MASK_N / 2;
  return sample(p.f.dist, u, MASK_N / 2 - b / p.mm) * p.mm * Math.min(1, l.stretch) + l.weight;
}

export function sculpt(M: ManifoldToplevel, d: Design, plan: Plan, g: Grid, fields: (a: Art) => ArtField | undefined): Heights {
  const { nu, nv, step } = g;
  const N = nu * nv;
  const e = step * 2.2; // every wall is a clean ramp just over two cells wide
  const { W, y0, y1, outline: O } = plan;
  const T = d.plate.thickness;
  const deepest = -(T - MIN_WALL);
  const warnings: Warning[] = [];
  const h = new Float32Array(N);
  // coverage: trim, end, top, detail, name, sub, symbol, back, panel
  const W_ = Array.from({ length: 9 }, () => new Float32Array(N));
  const [wTrim, wEnd, wTop, wDet, wName, wSub, wSym, wBack, wField] = W_;
  const mat = new Uint8Array(N);
  const panel = new Float32Array(N).fill(1e3);
  const keep = new Float32Array(N).fill(1); // 0 where a pattern must stay away
  const stack = new Float32Array(N); // height of the solid things so far, patterns left out
  const X = (i: number) => g.x0 + i * step;
  const Y = (j: number) => g.y0 + j * step;
  const near = (x: number, y: number, r: number, fn: (o: number, a: number, b: number) => void) => {
    const i0 = Math.max(0, Math.ceil((x - r - g.x0) / step));
    const i1 = Math.min(nu - 1, Math.floor((x + r - g.x0) / step));
    const j0 = Math.max(0, Math.ceil((y - r - g.y0) / step));
    const j1 = Math.min(nv - 1, Math.floor((y + r - g.y0) / step));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(j * nu + i, X(i) - x, Y(j) - y);
  };
  const midY = (y0 + y1) / 2;

  // ------------------------------------------------ letters: distances first, so patterns can keep clear
  const letters = plan.lines.map((pl) => {
    const l = pl.line;
    const reach = Math.max(0, l.gap) + Math.abs(l.weight) + e * 2 + 0.05;
    const cs = section(M, pl.glyphs.flatMap((q) => q.contours));
    const polys = cs.toPolygons() as Vec2[][];
    cs.delete();
    const area = new Region(polys, Math.max(reach, pl.size));
    const [bx0, by0, bx1, by1] = area.box;
    const i0 = Math.max(0, Math.floor((bx0 - reach - g.x0) / step));
    const i1 = Math.min(nu - 1, Math.ceil((bx1 + reach - g.x0) / step));
    const j0 = Math.max(0, Math.floor((by0 - reach - g.y0) / step));
    const j1 = Math.min(nv - 1, Math.ceil((by1 + reach - g.y0) / step));
    const w = Math.max(0, i1 - i0 + 1);
    const dist = new Float32Array(w * Math.max(0, j1 - j0 + 1));
    let thick = 0;
    for (let j = j0; j <= j1; j++) {
      const cross = area.crossings(Y(j) + 1e-7);
      let c = 0;
      for (let i = i0; i <= i1; i++) {
        const x = X(i);
        while (c < cross.length && cross[c] <= x) c++;
        const v = area.dist(x, Y(j));
        const q = (c % 2 ? v : -Math.min(v, 99)) + l.weight;
        dist[(j - j0) * w + i - i0] = q;
        if (q > thick) thick = q;
        const k = 1 - cov(q + l.gap, e);
        const o = j * nu + i;
        if (k < keep[o]) keep[o] = k;
      }
    }
    return { pl, polys, dist, i0, i1, j0, j1, w, thick };
  });

  // ------------------------------------------------ symbols keep patterns away too
  const placed = plan.symbols.flatMap((s) => {
    const f = fields(s.layer.art);
    return f ? [lay(s, f)] : [];
  });
  const local = (p: Lay, a: number, b: number): Vec2 => [a * p.cos - b * p.sin, a * p.sin + b * p.cos];
  for (const p of placed) {
    const l = p.s.layer;
    if (l.height === 0 && l.back === 'none') continue;
    near(p.s.x, p.s.y, p.reach, (o, a0, b0) => {
      const [a, b] = local(p, a0, b0);
      let q = artDist(p, a, b);
      if (l.back !== 'none') q = Math.max(q, backDist(l.back, a, b, (l.size / 2) * l.backSize));
      const k = 1 - cov(q + l.gap, e);
      if (k < keep[o]) keep[o] = k;
    });
  }

  // ------------------------------------------------ rims and ends
  const has = (t: Trim) => t.profile !== 'none';
  const ends = { l: d.left, r: d.right };
  const block = (r: Rim, L: number): Run[] => {
    if (!r.block) return [[0, L]];
    const k = r.blockWidth / 2 + 0.12;
    return ([[0, L / 2 - k], [L / 2 + k, L]] as Run[]).filter(([a, b]) => b > a);
  };
  const first = (p: Vec2[]): Vec2 => [p[1][0] - p[0][0], p[1][1] - p[0][1]];
  const last = (p: Vec2[]): Vec2 => first([p[p.length - 1], p[p.length - 2]]);
  const AIR = 0.12; // plain trim left at each end of its decoration
  const rimStrip = (r: Rim, pts: Vec2[], end: (p: Vec2[]) => Vec2) => {
    const path = new Path(pts, !has(ends.l), !has(ends.r));
    const room = (t: End) => (d.corners === 'rims' || !has(t) ? 0 : t.width);
    const a = room(ends.l);
    const b = path.total - room(ends.r);
    const cut = (runs: Run[], a: number, b: number) => runs.map(([p, q]): Run => [Math.max(p, a), Math.min(q, b)]).filter(([p, q]) => q > p);
    const run = cut(block(r, path.total), a, b);
    const clear = (t: End, own: Vec2, edge: Vec2[]) => (room(t) ? (t.shape === 'scroll' ? t.width : joint(own, end(edge), r.width, t.width)) : 0) + AIR;
    const free = cut(block(r, path.total), clear(ends.l, first(pts), O.left), path.total - clear(ends.r, last(pts), O.right));
    return new Strip(r, path, run, run, free.flatMap((q) => legs(path, r.width, q)), e, r === d.top ? 'top' : 'bottom');
  };
  const endStrip = (t: End, pts: Vec2[], up: 1 | -1) => {
    // a scroll's roll is shaped from its outer edge alone
    const roll = t.shape === 'scroll';
    const path = new Path(roll ? pts.slice(2, 4) : pts);
    const own = d.corners === 'rims' && !roll;
    const a = own && has(d.top) ? d.top.width : 0;
    const b = path.total - (own && has(d.bottom) ? d.bottom.width : 0);
    const run: Run[] = b > a ? [[a, b]] : [];
    const e0 = Math.max(a, has(d.top) ? d.top.width : 0);
    const e1 = Math.min(b, path.total - (has(d.bottom) ? d.bottom.width : 0));
    const clear = (r: Rim, own: Vec2, rim: Vec2) => (has(r) && d.corners !== 'ends' && !roll ? joint(own, rim, t.width, r.width) : 0) + AIR;
    const out: Vec2 = [up, 0]; // along the rims, away from this end
    const free: Run = [clear(d.top, first(pts), out), path.total - clear(d.bottom, last(pts), out)];
    return new Strip(t, path, run, e1 > e0 ? [[e0, e1]] : [], free[1] > free[0] ? legs(path, t.width, free) : [], e, up > 0 ? 'left' : 'right');
  };
  const sTop = rimStrip(d.top, O.top, first);
  const sLow = rimStrip(d.bottom, O.bottom, last);
  const sL = endStrip(d.left, O.left, 1);
  const sR = endStrip(d.right, O.right, -1);
  const blockAt = (r: Rim, s: Strip, x: number, y: number) => {
    if (!r.block) return 0;
    s.path.near(x, y);
    const past = Math.max(0, s.path.d - s.w);
    const inX = r.blockWidth / 2 - Math.abs(s.path.s - s.path.total / 2) - past * 0.35;
    return cov(Math.min(inX, s.w + r.blockDrop - s.path.d), e);
  };
  for (let j = 0; j < nv; j++) {
    const y = Y(j);
    const up = y > midY;
    const R = up ? sTop : sLow;
    const rim = up ? d.top : d.bottom;
    for (let i = 0; i < nu; i++) {
      const o = j * nu + i;
      const x = X(i);
      const E = x < 0 ? sL : sR;
      R.at(x, y);
      if (E.w && Math.abs(x) > W / 2 - 60) E.at(x, y);
      else {
        E.h = E.cover = E.deco = 0;
        E.inside = 1e3;
      }
      let ch = R.cover;
      let rh = R.h;
      const bl = blockAt(rim, R, x, y);
      if (bl > 0) {
        rh = Math.max(rh, rim.blockHeight + (R.w ? rim.height : 0)) * bl + rh * (1 - bl);
        ch = Math.max(ch, bl);
      }
      // where a rim meets an end, one of them owns the corner, or they share it on a diagonal like a picture frame
      const roll = (x < 0 ? d.left : d.right).shape === 'scroll';
      let share = d.corners === 'rims' && !roll ? 1 : 0;
      if (d.corners === 'joined' && !roll && R.w && E.w && ch > 0 && E.cover > 0) {
        const turn = E.path.d / E.w - R.path.d / R.w;
        share = cov((turn * R.w * E.w) / Math.hypot(R.w, E.w), e);
      }
      const mr = ch * (1 - E.cover * (1 - share));
      const me = E.cover * (1 - ch * share);
      const v = rh * (ch > 0 ? mr / ch : 0) + E.h * (E.cover > 0 ? me / E.cover : 0);
      h[o] = stack[o] = v;
      wTrim[o] = Math.max(mr, me);
      wEnd[o] = me > mr ? 1 : 0;
      wTop[o] = up ? 1 : 0;
      wDet[o] = Math.max(R.deco * mr, E.deco * me);
      panel[o] = Math.min(R.inside, E.inside, bl > 0 ? -1 : 1e3);
    }
  }

  // ------------------------------------------------ the panel behind the name
  const F = d.field;
  if (F.shape !== 'none' && plan.lines.length) {
    const box = plan.lines.reduce((b, l) => [Math.min(b[0], l.box[0]), Math.min(b[1], l.box[1]), Math.max(b[2], l.box[2]), Math.max(b[3], l.box[3])], [1e9, 1e9, -1e9, -1e9]);
    const x0 = F.wide === 'full' ? plan.area[0] - d.plate.padding * 0.6 : box[0] - F.padX;
    const x1 = F.wide === 'full' ? plan.area[2] + d.plate.padding * 0.6 : box[2] + F.padX;
    const lo = Math.max(plan.area[1], box[1] - F.padY);
    const hi = Math.min(plan.area[3], box[3] + F.padY);
    const cx = (x0 + x1) / 2;
    const cy = (lo + hi) / 2;
    const extra = F.shape === 'ribbon' ? (hi - lo) * 0.4 : 0;
    const hw = (x1 - x0) / 2 + extra;
    const hh = (hi - lo) / 2;
    const H = Math.max(F.height, deepest);
    if (hh > 0.05)
      for (let o = 0; o < N; o++) {
        const dist = fieldDist(F.shape, X(o % nu) - cx, Y((o / nu) | 0) - cy, hw, hh, d.surface.seed);
        if (dist < -0.6) continue;
        const c = cov(dist, e);
        const clear = 1 - cov(dist + 0.08, e);
        if (clear < keep[o]) keep[o] = clear;
        const line = F.edge > 0 ? cov(dist, e) * (1 - cov(dist - F.edge, e)) : 0;
        const free = 1 - wTrim[o];
        const rise = (H * c + (H >= 0 ? 0.14 : -H + 0.12) * line) * free;
        h[o] += rise;
        stack[o] += rise;
        wField[o] = c * free * (H < 0 ? 1 - line : 1);
        if (line * free > 0.02) wBack[o] = Math.max(wBack[o], line * free);
      }
  }

  // ------------------------------------------------ surface pattern, only between the rims
  const S = d.surface;
  const carve = clamp(S.height, deepest, 2);
  const whole = LAYOUTS.has(S.pattern);
  const rot = (S.rotation * Math.PI) / 180;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  if (S.pattern !== 'smooth' && carve !== 0 && !STAMPED.has(S.pattern))
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const o = j * nu + i;
        if (panel[o] < S.margin - e || keep[o] === 0) continue;
        const x = X(i);
        const y = Y(j) - midY;
        const raw = patternAt(S.pattern, x * cr - y * sr + (whole ? 0 : 91.7), x * sr + y * cr + (whole ? 0 : 57.3), S.size, e, S.seed);
        const within = cov(panel[o] - S.margin, e) * keep[o];
        h[o] += carve * raw * within;
        // on cracked ground it is the cracks that take the pattern's colour
        wDet[o] = Math.max(wDet[o], (S.pattern === 'cracks' ? 1 - raw : raw) * within);
      }

  /** One separate piece: a rivet, a spike, a small symbol. */
  const put = (shape: (a: number, b: number) => number, x: number, y: number, r: number, height: number, art: ArtField | undefined, turn = 0, onTrim = false) => {
    const ci = clamp(Math.round((x - g.x0) / step), 0, nu - 1);
    const cj = clamp(Math.round((y - g.y0) / step), 0, nv - 1);
    const ground = h[cj * nu + ci];
    const mm = (2 * r) / ART_PX;
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    near(x, y, r * 1.55, (o, a0, b0) => {
      const a = a0 * c + b0 * s;
      const b = -a0 * s + b0 * c;
      const v = art ? reliefAt('round', sample(art.dist, a / mm + MASK_N / 2, MASK_N / 2 - b / mm) * mm, 0.6, art.thickest * mm, e) : shape(a, b);
      if (v <= 0) return;
      h[o] = height >= 0 ? Math.max(h[o], ground + height * v) : Math.min(h[o], ground + height * v);
      stack[o] = Math.max(stack[o], h[o]);
      wDet[o] = Math.max(wDet[o], Math.min(1, v * 3));
      if (onTrim) wTrim[o] = Math.max(wTrim[o], Math.min(1, v * 3)); // it may stand out over the trim's inner edge
    });
  };

  if (STAMPED.has(S.pattern) && carve !== 0) {
    const art = S.pattern === 'icon' ? fields(S.art) : undefined;
    const gap = Math.max(S.size, 0.45);
    const r = gap * (S.pattern === 'icon' ? 0.42 : S.pattern === 'rivets' ? 0.2 : 0.3);
    if (S.pattern !== 'icon' || art)
      for (const [a, b0] of lattice(gap, W, y1 - y0 + 4)) {
        const b = b0 - Math.round((y1 - y0 + 4) / 2 / (gap * 0.866)) * gap * 0.866;
        const x = a * cr + b * sr;
        const y = midY - a * sr + b * cr;
        const i = Math.round((x - g.x0) / step);
        const j = Math.round((y - g.y0) / step);
        if (i < 0 || j < 0 || i >= nu || j >= nv) continue;
        let free = panel[j * nu + i] >= S.margin + r * 0.9;
        for (let q = 0; free && q < 8; q++) { // whole pieces only: none may touch a letter or symbol
          const i2 = Math.round(i + (r / step) * Math.cos((q * Math.PI) / 4));
          const j2 = Math.round(j + (r / step) * Math.sin((q * Math.PI) / 4));
          if (i2 >= 0 && j2 >= 0 && i2 < nu && j2 < nv && keep[j2 * nu + i2] < 0.99) free = false;
        }
        if (free && keep[j * nu + i] > 0.99) put((a, b) => stamp(S.pattern, a, b, r), x, y, r, carve, art);
      }
  }

  // ------------------------------------------------ rivets and other pieces along the trims
  const fix = (s: Strip, kind: 'rim' | 'end') => {
    const t = s.t;
    if (!hasPieces(t)) return;
    const art = t.detail === 'icon' ? fields(t.detailArt) : undefined;
    if (t.detail === 'icon' && !art) return;
    const { r, at } = pieceSize(t);
    const total = s.path.total;
    let spots: number[];
    const [from, to]: [Trim, Trim] = kind === 'rim' ? [d.left, d.right] : [d.top, d.bottom];
    const shares = (x: Trim) => (kind === 'rim' ? sharedCorner(t as Rim, x as End) : sharedCorner(x as Rim, t as End));
    if (shares(from) && shares(to) && !(t as Rim).block && s.free.length === 1) {
      // a frame: one in each corner, which the ends put there, and the rest evenly between
      const a = Math.max(from.width / 2, pieceSize(from).at);
      const b = total - Math.max(to.width / 2, pieceSize(to).at);
      const n = Math.max(1, Math.round((b - a) / Math.max(t.detailGap, r * 2.2)));
      spots = Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);
      if (kind === 'rim') spots = spots.slice(1, -1);
    } else spots = fitPieces(s.free, r, t.detailGap, total);
    const turned = t.detail === 'diamonds' || t.detail === 'straps' || t.detail === 'squares' || t.detail === 'spikes';
    for (const q of spots) {
      const { p, dir } = s.path.at(q);
      // step in from the edge; the inside is on the side facing the plate's centre line
      const side: Vec2 = kind === 'rim' ? (s === sTop ? [dir[1], -dir[0]] : [-dir[1], dir[0]]) : s === sL ? [-dir[1], dir[0]] : [dir[1], -dir[0]];
      const wide = t.detail === 'straps' ? Math.max(r, t.width / 2 + 0.1) : r;
      put((a, b) => pieceHeight(t.detail, a, b, r, e, t.width), p[0] + side[0] * at, p[1] + side[1] * at, wide, t.detailHeight, art, turned ? Math.atan2(dir[1], dir[0]) : 0, true);
    }
  };
  fix(sTop, 'rim');
  fix(sLow, 'rim');
  fix(sL, 'end');
  fix(sR, 'end');
  const bare = ([[sTop, 'top rim'], [sLow, 'bottom rim'], [sL, 'left end'], [sR, 'right end']] as [Strip, string][]).filter(([s]) => hasBand(s.t) && !s.band.length).map(([, n]) => n);
  if (bare.length) warnings.push({ code: 'bare', text: `The ${bare.join(' and ')} ${bare.length > 1 ? 'are' : 'is'} too short or too curved for a running decoration, so it was left plain there.` });
  for (const [t, sx] of [[d.left, -1], [d.right, 1]] as [End, 1 | -1][]) {
    if (t.stud === 'none') continue;
    const art = t.stud === 'icon' ? fields(t.studArt) : undefined;
    if (t.stud === 'icon' && !art) continue;
    const x = sx * (W / 2 - t.studIn);
    const spots = t.studAt === 'middle' || y1 - y0 < t.studIn + t.studSize * 1.1 ? [midY] : [y1 - Math.min(t.studIn, (y1 - y0) / 2), y0 + Math.min(t.studIn, (y1 - y0) / 2)];
    for (const y of spots) put((a, b) => pieceHeight(t.stud as Detail, a, b, t.studSize / 2, e), x, y, t.studSize / 2, t.studHeight, art);
  }

  // ------------------------------------------------ symbols, each lying over the ones before it
  for (const p of placed) {
    const l = p.s.layer;
    const sculpted = isGear(l.art);
    const own = l.art.kind === 'model' ? MATERIALS.indexOf(l.art.mat ?? 'steel') + 1 : 0;
    const deep = sculpted ? l.height * tallOf(l, p.f) : Math.max(l.height, deepest);
    const pr = (l.size / 2) * l.backSize;
    const soft = l.relief;
    // a raised one that lies across a rim or another symbol sits level on top of it
    let base = 0;
    if (deep > 0) {
      let over = 0;
      let all = 0;
      let top = 0;
      near(p.s.x, p.s.y, p.reach, (o, a0, b0) => {
        const [a, b] = local(p, a0, b0);
        if (artDist(p, a, b) <= 0 && (l.back === 'none' || backDist(l.back, a, b, pr) <= 0)) return;
        all++;
        if (stack[o] > 0.03) {
          over++;
          top = Math.max(top, stack[o]);
        }
      });
      if (over > all * 0.03) base = top;
    }
    near(p.s.x, p.s.y, p.reach, (o, a0, b0) => {
      const [a, b] = local(p, a0, b0);
      let cover = 0;
      let rise = 0;
      if (l.back !== 'none') {
        cover = cov(backDist(l.back, a, b, pr), e);
        rise = Math.max(l.backHeight, deepest) * cover;
        if (cover > 0) wBack[o] = Math.max(wBack[o] * (1 - cover), cover);
      }
      const dist = artDist(p, a, b);
      if (dist < -e && !cover) return;
      const on = cov(dist, e);
      let v = 0;
      if (dist >= -e) {
        const u = (p.s.flip ? -a : a) / l.stretch / p.mm + MASK_N / 2;
        const w = MASK_N / 2 - b / p.mm;
        if (p.f.lum && (sculpted || soft === 'depth')) {
          v = on * (0.06 + 0.94 * Math.max(0, sample(p.f.lum, u, w)));
          if (own && on > 0.5) mat[o] = own;
          else if (sculpted && p.f.mat && on > 0.5) mat[o] = p.f.mat[clamp(Math.round(w), 0, MASK_N - 1) * MASK_N + clamp(Math.round(u), 0, MASK_N - 1)] || 2;
          else if (sculpted && on > 0.5) mat[o] = 2;
        } else v = reliefAt(soft === 'depth' ? 'flat' : soft, dist, l.soft, p.thick, e);
      }
      cover = Math.max(cover, on);
      rise += deep * v;
      const was = stack[o];
      const now = base ? was * (1 - cover) + base * cover + rise : was + rise;
      h[o] += now - was;
      stack[o] = now;
      if (sculpted) wSym[o] *= 1 - on;
      else {
        wSym[o] = Math.max(wSym[o] * (1 - cover * (l.back === 'none' ? 0 : 1)), on);
        if (on > 0.5 || cover > 0.5) mat[o] = 0;
      }
    });
    if (l.size * Math.min(1, l.stretch) < 1.3) warnings.push({ code: 'symbol', text: 'A symbol is under 1.3 mm wide, so its detail may not print.' });
  }

  // ------------------------------------------------ letters
  const through: Vec2[][] = [];
  for (const t of letters) {
    const l = t.pl.line;
    const z = t.pl.index ? wSub : wName;
    if (l.through) {
      through.push(...t.polys);
      continue;
    }
    const deep = Math.max(l.height, deepest);
    if (l.height < deepest) warnings.push({ code: 'carve', text: `Engraving stops ${MIN_WALL} mm short of the back. Make the plate thicker to go deeper.` });
    for (let j = t.j0; j <= t.j1; j++)
      for (let i = t.i0; i <= t.i1; i++) {
        const dist = t.dist[(j - t.j0) * t.w + i - t.i0];
        if (dist < -e) continue;
        const o = j * nu + i;
        const c = cov(dist, e);
        const v = reliefAt(l.relief, dist, l.soft, t.thick, e);
        h[o] += deep * v;
        stack[o] += deep * v;
        z[o] = Math.max(z[o], l.relief === 'outline' ? v : c);
        if (c > 0.5) mat[o] = 0;
        if (c > 0) wSym[o] *= 1 - c;
      }
  }
  rules(d, plan, (x, y, hw, hh, tip) => {
    const l = plan.lines.find((q) => q.index > 0)?.line ?? plan.lines[0].line;
    const deep = clamp(l.through ? 0.3 : l.height, deepest, 2);
    near(x, y, hw + 0.2, (o, a, b) => {
      let q = Math.min(hw - Math.abs(a), hh - Math.abs(b));
      if (tip) q = Math.max(q, (hh * 2.6 - Math.abs(a - tip * hw) - Math.abs(b)) * 0.7071);
      const c = cov(q, e);
      if (c <= 0) return;
      h[o] += deep * c * (1 - wSub[o]);
      stack[o] += deep * c * (1 - wSub[o]);
      wSub[o] = Math.max(wSub[o], c);
    });
  });

  if (S.scratches || S.dents || S.bullets || S.chips) wear(d, plan, h, e, near, [sTop, sLow, sL, sR]);
  soften(h, nu, nv);
  for (let o = 0; o < N; o++) h[o] = clamp(h[o], deepest, 12);

  return { h, zones: pack(h, W_, mat, nu, nv, step), through, warnings };
}

/** How deep a sculpt is at its size, mm. */
function tallOf(l: SymbolLayer, f: ArtField): number {
  return (f.tall ?? 0.3) * l.size;
}

/** Lines that set off the smaller text: beside it, or between it and the name. */
function rules(d: Design, plan: Plan, put: (x: number, y: number, hw: number, hh: number, tip: -1 | 0 | 1) => void) {
  if (d.rule === 'none' || !plan.lines.length) return;
  const [x0, , x1] = plan.area;
  if (d.rule === 'between') {
    for (let i = 1; i < plan.lines.length; i++) {
      const a = plan.lines[i - 1].box;
      const b = plan.lines[i].box;
      put((a[0] + a[2] + b[0] + b[2]) / 4, (a[1] + b[3]) / 2, Math.max(a[2] - a[0], b[2] - b[0]) * 0.42, 0.11, 0);
    }
    return;
  }
  const l = plan.lines.find((q) => q.index > 0) ?? plan.lines[0];
  const hh = Math.max(0.1, l.size * 0.09);
  const y = (l.box[1] + l.box[3]) / 2;
  const widest = Math.max(...plan.lines.map((q) => q.box[2])) + 0.1;
  const least = Math.min(...plan.lines.map((q) => q.box[0])) - 0.1;
  const from = l.size * 0.45 + 0.25;
  const left: Run = [Math.min(Math.max(x0, least), l.box[0] - from - 1.2), l.box[0] - from];
  const right: Run = [l.box[2] + from, Math.max(Math.min(x1, widest), l.box[2] + from + 1.2)];
  const tip = d.rule === 'diamond';
  put((left[0] + left[1]) / 2, y, (left[1] - left[0]) / 2, hh, tip ? 1 : 0);
  put((right[0] + right[1]) / 2, y, (right[1] - right[0]) / 2, hh, tip ? -1 : 0);
}

/** Blend each point with its neighbours (1-2-1), so slanted walls don't look stepped. */
function soften(a: Float32Array, nu: number, nv: number) {
  const t = new Float32Array(a.length);
  for (let j = 0; j < nv; j++)
    for (let i = 0, o = j * nu; i < nu; i++, o++) t[o] = i && i < nu - 1 ? (a[o - 1] + 2 * a[o] + a[o + 1]) / 4 : a[o];
  for (let j = 0; j < nv; j++)
    for (let i = 0, o = j * nu; i < nu; i++, o++) a[o] = j && j < nv - 1 ? (t[o - nu] + 2 * t[o] + t[o + nu]) / 4 : t[o];
}

/** Running average over r cells each way. */
function blur(a: Float32Array, nu: number, nv: number, r: number) {
  const t = new Float32Array(a.length);
  const out = new Float32Array(a.length);
  const line = (src: Float32Array, dst: Float32Array, o0: number, st: number, n: number) => {
    let sum = 0;
    const at = (i: number) => src[o0 + clamp(i, 0, n - 1) * st];
    for (let i = -r; i <= r; i++) sum += at(i);
    for (let i = 0; i < n; i++) {
      dst[o0 + i * st] = sum / (2 * r + 1);
      sum += at(i + r + 1) - at(i - r);
    }
  };
  for (let j = 0; j < nv; j++) line(a, t, j * nu, 1, nu);
  for (let i = 0; i < nu; i++) line(t, out, i, nu, nv);
  return out;
}

function pack(h: Float32Array, w: Float32Array[], mat: Uint8Array, nu: number, nv: number, step: number): Zones {
  const N = nu * nv;
  const a = new Uint8Array(N * 4);
  const b = new Uint8Array(N * 4);
  const c = new Uint8Array(N * 4);
  // how far each point stands above or below what is round it: drives the painted-on wash and edge highlights
  const near = blur(h, nu, nv, Math.max(1, Math.round(0.13 / step)));
  const far = blur(near, nu, nv, Math.max(1, Math.round(0.3 / step)));
  for (let o = 0; o < N; o++) {
    const q = o * 4;
    for (let k = 0; k < 4; k++) {
      a[q + k] = w[k][o] * 255;
      b[q + k] = w[4 + k][o] * 255;
    }
    c[q] = w[8][o] * 255;
    c[q + 1] = mat[o] * 16;
    c[q + 2] = clamp(128 + (h[o] - near[o]) * 620 + (h[o] - far[o]) * 330, 0, 255);
    c[q + 3] = 255;
  }
  return { a, b, c };
}

function wear(d: Design, plan: Plan, h: Float32Array, e: number, near: (x: number, y: number, r: number, fn: (o: number, a: number, b: number) => void) => void, strips: Strip[]) {
  const S = d.surface;
  const seed = S.seed * 101;
  const { W, y0, y1 } = plan;
  const spot = (k: number, salt: number): Vec2 => [(hash(k, salt, seed) - 0.5) * W, y0 + hash(k, salt + 1, seed) * (y1 - y0)];
  for (let k = 0; k < S.dents; k++) {
    const r = 0.35 + hash(k, 12, seed) * 0.6;
    const squash = 0.6 + hash(k, 13, seed) * 0.4;
    near(...spot(k, 10), r * 1.1, (o, a, b) => {
      const q = Math.hypot(a, b / squash) / r;
      if (q < 1) h[o] -= S.wearDepth * 0.8 * (1 - q * q) ** 2;
    });
  }
  for (let k = 0; k < S.bullets; k++) {
    const r = 0.22 + hash(k, 22, seed) * 0.16;
    const ph = hash(k, 23, seed) * 6;
    near(...spot(k, 20), r * 2.4, (o, a, b) => {
      const q = Math.hypot(a, b) / (r * (1 + 0.07 * Math.sin(Math.atan2(b, a) * 3 + ph)));
      if (q < 1) h[o] -= S.wearDepth * 1.6 * Math.sqrt(1 - q * q);
      else if (q < 1.6) h[o] += S.wearDepth * 0.3 * Math.sin(((q - 1) / 0.6) * Math.PI);
    });
  }
  for (let k = 0; k < S.scratches; k++) {
    const len = 0.6 + hash(k, 32, seed) ** 2 * 2.6;
    const an = (hash(k, 33, seed) - 0.5) * 2.4 + 0.7;
    const wd = Math.max(e * 1.4, 0.05 + hash(k, 34, seed) * 0.09);
    const dep = S.wearDepth * (0.5 + 0.7 * hash(k, 35, seed));
    const c = Math.cos(an);
    const s = Math.sin(an);
    const bow = (hash(k, 36, seed) - 0.5) * 0.16;
    near(...spot(k, 30), len / 2 + 0.3, (o, a, b) => {
      const u = a * c + b * s;
      const q = 1 - (u / (len / 2)) ** 2;
      if (q <= 0) return;
      const m = Math.abs(-a * s + b * c - bow * u * u) / (wd * (0.35 + 0.65 * q));
      if (m < 1) h[o] -= dep * (1 - m) * Math.min(1, q * 1.6);
    });
  }
  const on = strips.filter((s) => s.w);
  if (!on.length) return;
  const total = on.reduce((s, x) => s + x.path.total, 0);
  for (let k = 0; k < S.chips; k++) { // bites out of the trims' inner edges
    let s = hash(k, 41, seed) * total;
    const strip = on.find((x) => (s -= x.path.total) < 0) ?? on[0];
    const { p } = strip.path.at(s + strip.path.total);
    const cy = (y0 + y1) / 2;
    const to: Vec2 = [Math.abs(p[0]) > W / 2 - 2 ? -Math.sign(p[0]) : 0, Math.sign(cy - p[1])];
    const r = 0.13 + hash(k, 42, seed) * 0.2;
    const ph = hash(k, 43, seed) * 6;
    near(p[0] + to[0] * strip.w, p[1] + to[1] * strip.w, r * 1.5, (o, a, b) => {
      const q = Math.hypot(a, b) / (r * (1 + 0.25 * Math.sin(Math.atan2(b, a) * 3 + ph)));
      if (q < 1 && h[o] > 0) h[o] = Math.max(0, h[o] - S.wearDepth * 2 * (1 - q * q));
    });
  }
}
