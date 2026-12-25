// Exact distances to outlines. Every query looks only at the few segments that can be nearest,
// found once per small square of the plate.
import type { Vec2 } from './conemap';

const CELL = 0.4;
const NONE = new Int32Array(0);

export class Segments {
  private cells = new Map<number, Int32Array>();
  private ax: Float64Array;
  private ay: Float64Array;
  private dx: Float64Array;
  private dy: Float64Array;
  private l2: Float64Array;
  readonly n: number;
  /** Result of the last near(): distance, segment, and share of the way along it. */
  d = Infinity;
  i = -1;
  k = 0;
  constructor(
    list: [Vec2, Vec2][],
    private reach = Infinity,
  ) {
    const n = (this.n = list.length);
    this.ax = new Float64Array(n);
    this.ay = new Float64Array(n);
    this.dx = new Float64Array(n);
    this.dy = new Float64Array(n);
    this.l2 = new Float64Array(n);
    list.forEach(([a, b], i) => {
      this.ax[i] = a[0];
      this.ay[i] = a[1];
      this.dx[i] = b[0] - a[0];
      this.dy[i] = b[1] - a[1];
      this.l2[i] = this.dx[i] ** 2 + this.dy[i] ** 2 || 1e-12;
    });
  }
  private dist2(i: number, x: number, y: number) {
    const px = x - this.ax[i];
    const py = y - this.ay[i];
    let k = (px * this.dx[i] + py * this.dy[i]) / this.l2[i];
    k = k < 0 ? 0 : k > 1 ? 1 : k;
    const ex = px - k * this.dx[i];
    const ey = py - k * this.dy[i];
    this.k = k;
    return ex * ex + ey * ey;
  }
  private cell(ci: number, cj: number): Int32Array {
    const key = ci * 100003 + cj;
    const old = this.cells.get(key);
    if (old) return old;
    const x = (ci + 0.5) * CELL;
    const y = (cj + 0.5) * CELL;
    const ds = new Float64Array(this.n);
    let best = Infinity;
    for (let i = 0; i < this.n; i++) {
      ds[i] = Math.sqrt(this.dist2(i, x, y));
      if (ds[i] < best) best = ds[i];
    }
    const lim = best + CELL * 1.4143;
    const out: number[] = [];
    if (best < this.reach + CELL * 0.7072) for (let i = 0; i < this.n; i++) if (ds[i] <= lim) out.push(i);
    const list = out.length ? Int32Array.from(out) : NONE;
    this.cells.set(key, list);
    return list;
  }
  near(x: number, y: number): number {
    if (this.n === 1) {
      this.i = 0;
      return (this.d = Math.sqrt(this.dist2(0, x, y)));
    }
    const list = this.cell(Math.floor(x / CELL), Math.floor(y / CELL));
    let best = Infinity;
    let bi = -1;
    let bk = 0;
    for (let q = 0; q < list.length; q++) {
      const d = this.dist2(list[q], x, y);
      if (d < best) {
        best = d;
        bi = list[q];
        bk = this.k;
      }
    }
    this.i = bi;
    this.k = bk;
    return (this.d = Math.sqrt(best));
  }
}

/** One edge of the plate as a line you can measure along. */
export class Path {
  readonly len: Float64Array;
  readonly total: number;
  private seg: Segments;
  private from: number;
  /** Result of the last near(): distance from the line, and how far along it. */
  d = 0;
  s = 0;
  constructor(
    readonly pts: Vec2[],
    /** carry the first or last piece straight on, for edges that nothing meets there */
    before = false,
    after = false,
  ) {
    this.len = new Float64Array(pts.length);
    for (let i = 1; i < pts.length; i++) this.len[i] = this.len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    this.total = this.len[pts.length - 1];
    const list = pts.slice(1).map((b, i): [Vec2, Vec2] => [pts[i], b]);
    const on = (a: Vec2, b: Vec2): Vec2 => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [b[0] + ((b[0] - a[0]) / l) * 40, b[1] + ((b[1] - a[1]) / l) * 40];
    };
    this.from = before ? 1 : 0;
    if (before) list.unshift([on(pts[1], pts[0]), pts[0]]);
    if (after) list.push([pts[pts.length - 1], on(pts[pts.length - 2], pts[pts.length - 1])]);
    this.seg = new Segments(list);
  }
  near(x: number, y: number) {
    this.d = this.seg.near(x, y);
    const i = this.seg.i - this.from;
    if (i < 0) this.s = -(1 - this.seg.k) * 40;
    else if (i >= this.pts.length - 1) this.s = this.total + this.seg.k * 40;
    else this.s = this.len[i] + this.seg.k * (this.len[i + 1] - this.len[i]);
  }
  /** Point at distance s, and the direction pointing in from the edge there (to the right of travel). */
  at(s: number): { p: Vec2; dir: Vec2 } {
    const { pts, len } = this;
    s = Math.max(0, Math.min(this.total, s));
    let lo = 0;
    let hi = pts.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (len[m] <= s) lo = m;
      else hi = m;
    }
    const k = (s - len[lo]) / (len[hi] - len[lo] || 1);
    const a = pts[lo];
    const b = pts[hi];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return { p: [a[0] + k * (b[0] - a[0]), a[1] + k * (b[1] - a[1])], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
  }
}

/** Signed distance (+ inside) to a set of closed, clean outlines. */
export class Region {
  private seg: Segments;
  private edges: [Vec2, Vec2][] = [];
  readonly box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
  constructor(polys: Vec2[][], reach: number) {
    for (const p of polys)
      p.forEach((a, i) => {
        this.edges.push([a, p[(i + 1) % p.length]]);
        const b = this.box;
        b[0] = Math.min(b[0], a[0]);
        b[1] = Math.min(b[1], a[1]);
        b[2] = Math.max(b[2], a[0]);
        b[3] = Math.max(b[3], a[1]);
      });
    this.seg = new Segments(this.edges, reach);
  }
  get empty() {
    return !this.edges.length;
  }
  /** Where a horizontal line at height y goes in and out, left to right. */
  crossings(y: number): number[] {
    const out: number[] = [];
    for (const [a, b] of this.edges) if (a[1] > y !== b[1] > y) out.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    return out.sort((p, q) => p - q);
  }
  dist(x: number, y: number) {
    return this.seg.near(x, y);
  }
}
