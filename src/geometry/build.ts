// Builds a finished nameplate: lays it out, sculpts its height map, turns that into a solid
// wrapped onto the base, and cuts it to its exact outline.
import type { CrossSection, Manifold, ManifoldToplevel } from 'manifold-3d';
import { artKey, slopeOf, type Art, type Design } from '../design';
import { baseSolid, type PlateSurface } from './basemap';
import type { Vec2, Vec3 } from './conemap';
import { areaOf, contours, section } from './contour';
import { MIN_LINE, artDist, backDist, lay, sculpt, type Grid, type Heights, type Zones } from './heights';
import { planInfo, planPlate, type Plan, type PlanInfo, type Warning } from './layout';
import { loopOf } from './outline';
import type { ArtField } from './relief';
import type { LoadedFont } from './text';

export type Quality = 'draft' | 'fine' | 'print';
/** Finest grid step for each quality, and the most points it may use. */
const GRID: Record<Quality, [number, number]> = { draft: [0.075, 60e3], fine: [0.042, 260e3], print: [0.025, 900e3] };

export interface Assets {
  font: (id: string) => LoadedFont | undefined;
  field: (a: Art) => ArtField | undefined;
}
export interface Zoned extends Grid, Zones {
  /** which way the front faces at each grid point: along and up the plate, as half floats */
  tilt: Uint16Array;
  /** height of the front at each grid point, mm, as the plate's own flat layout has it */
  height: Float32Array;
  /** height of the plate's back, where the first layer is laid, mm */
  back: number;
}

/**
 * Numbers stored for each point: place; place on the flat plate; the directions along the plate and
 * out of it; and 1 on the sculpted front, whose shading comes from the height map.
 */
export const STRIDE = 13;
export interface Solid {
  vertices: Float32Array;
  triangles: Uint32Array;
  mergeFrom: Uint32Array;
  mergeTo: Uint32Array;
}
export interface Built extends Solid {
  zones: Zoned;
  volume: number;
  size: Vec3;
  info: PlanInfo;
  warnings: Warning[];
}

/** How far the letters and trims may stand above the plate, for the cutter's reach. */
const REACH = 14;
/** How deep a plate sinks into its base when both are printed as one. */
const SINK = 0.35;

/** Height of the plate's back above the base. */
const backOf = (d: Design, fused: boolean) => (d.base.shape === 'flat' ? 0 : fused ? -SINK : d.plate.gap);

function gridFor(box: [number, number, number, number], q: Quality): Grid {
  const [least, most] = GRID[q];
  let step = least;
  const count = (s: number) => ((box[2] - box[0]) / s + 8) * ((box[3] - box[1]) / s + 8);
  if (count(step) > most) step = Math.sqrt(((box[2] - box[0]) * (box[3] - box[1])) / most) * 1.02;
  while (count(step) > most) step *= 1.02;
  const nu = Math.ceil((box[2] - box[0]) / step) + 7;
  const nv = Math.ceil((box[3] - box[1]) / step) + 7;
  return { nu, nv, step, x0: (box[0] + box[2]) / 2 - ((nu - 1) * step) / 2, y0: (box[1] + box[3]) / 2 - ((nv - 1) * step) / 2 };
}

/** The exact outline, with any symbols that stand out past it added on. */
function silhouette(M: ManifoldToplevel, d: Design, plan: Plan, assets: Assets, q: Quality): CrossSection {
  let cs = section(M, [loopOf(plan.outline)]);
  const step = q === 'draft' ? 0.08 : 0.045;
  const floor = d.base.shape === 'flat' ? -1e3 : 0;
  for (const s of plan.symbols) {
    const l = s.layer;
    const f = l.proud && assets.field(l.art);
    if (!f) continue;
    const p = lay(s, f);
    const n = Math.ceil((p.reach + step) / step) * 2 + 1;
    const at = (i: number) => (i - (n - 1) / 2) * step;
    const v = new Float32Array(n * n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = at(i) * p.cos - at(j) * p.sin;
        const b = at(i) * p.sin + at(j) * p.cos;
        // a hair wider than the art, so its edge keeps some plate behind it
        v[j * n + i] = i && j && i < n - 1 && j < n - 1 ? Math.max(artDist(p, a, b) + 0.06, l.back === 'none' ? -1 : backDist(l.back, a, b, (l.size / 2) * l.backSize) + 0.06) : -1;
      }
    // openings inside the art stay backed by plate
    const loops = contours((i, j) => v[j * n + i], n, n)
      .filter((c) => areaOf(c) > 0.02)
      .map((c) => c.map(([i, j]): Vec2 => [s.x + at(i), Math.max(floor, s.y + at(j))]));
    if (!loops.length) continue;
    const add = section(M, loops);
    const both = cs.add(add);
    cs.delete();
    add.delete();
    cs = both;
  }
  return cs;
}

/** Keep only the biggest piece of an outline. */
function largest(cs: CrossSection): { cs: CrossSection; lost: number } {
  const parts = cs.decompose();
  if (parts.length < 2) {
    parts.forEach((p) => p.delete());
    return { cs, lost: 0 };
  }
  const best = parts.reduce((a, b) => (a.area() > b.area() ? a : b));
  const lost = cs.area() - best.area();
  for (const p of parts) if (p !== best) p.delete();
  cs.delete();
  return { cs: best, lost };
}

/** The same height map with only every nth row and column. */
function thinned(g: Grid, h: Float32Array, n: number): { grid: Grid; front: Float32Array } {
  const nu = Math.ceil((g.nu - 1) / n) + 1;
  const nv = Math.ceil((g.nv - 1) / n) + 1;
  const front = new Float32Array(nu * nv);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) front[j * nu + i] = h[Math.min(g.nv - 1, j * n) * g.nu + Math.min(g.nu - 1, i * n)];
  return { grid: { ...g, nu, nv, step: g.step * n }, front };
}

/** The height map as a closed block, front and back, wrapped onto the base. */
function block(M: ManifoldToplevel, d: Design, surf: PlateSurface, g: Grid, front: Float32Array, back: number, id: number): Manifold {
  const { nu, nv, step } = g;
  // the back needs few rows, except where the base curves both ways
  const rows = d.base.shape === 'oval' ? 9 : 2;
  const F = nu * nv;
  const st = 6;
  const v = new Float32Array((F + nu * rows) * st);
  const put = (i: number, x: number, y: number, w: number) => {
    const p = surf.at(x, y, w);
    const o = i * st;
    v[o] = p[0];
    v[o + 1] = p[1];
    v[o + 2] = p[2];
    v[o + 3] = x;
    v[o + 4] = y;
    v[o + 5] = w;
  };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) put(j * nu + i, g.x0 + i * step, g.y0 + j * step, front[j * nu + i]);
  for (let j = 0; j < rows; j++) for (let i = 0; i < nu; i++) put(F + j * nu + i, g.x0 + i * step, g.y0 + ((nv - 1) * step * j) / (rows - 1), back);
  const t: number[] = [];
  const tris = new Uint32Array(6 * (nu - 1) * (nv - 1));
  let k = 0;
  for (let j = 0; j < nv - 1; j++)
    for (let i = 0; i < nu - 1; i++) {
      const a = j * nu + i;
      const b = a + 1;
      const c = a + nu;
      const e = c + 1;
      // split each square along its flatter diagonal, so slanted walls stay smooth
      if (Math.abs(front[a] - front[e]) <= Math.abs(front[b] - front[c])) tris.set([a, b, e, a, e, c], k);
      else tris.set([a, b, c, b, e, c], k);
      k += 6;
    }
  const B = (j: number, i: number) => F + j * nu + i;
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < nu - 1; i++) t.push(B(j, i), B(j + 1, i), B(j, i + 1), B(j, i + 1), B(j + 1, i), B(j + 1, i + 1));
  for (let i = 0; i < nu - 1; i++) {
    t.push(i, B(0, i), i + 1, i + 1, B(0, i), B(0, i + 1));
    const u = (nv - 1) * nu + i;
    t.push(u, u + 1, B(rows - 1, i), u + 1, B(rows - 1, i + 1), B(rows - 1, i));
  }
  for (const side of [0, nu - 1]) { // the two short sides join many front points to a few at the back
    let r = 0;
    const tri = (a: number, b: number, c: number) => (side ? t.push(a, c, b) : t.push(a, b, c));
    for (let j = 0; j < nv - 1; j++) {
      while (r < rows - 1 && (r + 0.5) / (rows - 1) <= j / (nv - 1)) {
        tri(j * nu + side, B(r + 1, side), B(r, side));
        r++;
      }
      tri(j * nu + side, (j + 1) * nu + side, B(r, side));
    }
    while (r < rows - 1) {
      tri((nv - 1) * nu + side, B(r + 1, side), B(r, side));
      r++;
    }
  }
  const all = new Uint32Array(tris.length + t.length);
  all.set(tris);
  all.set(t, tris.length);
  return new M.Manifold(new M.Mesh({ numProp: st, vertProperties: v, triVerts: all, runIndex: Uint32Array.of(0, all.length), runOriginalID: Uint32Array.of(id) }));
}

/** A flat outline pushed through the plate from w0 to w1, following the base. */
function prism(cs: CrossSection, surf: PlateSurface, w0: number, w1: number, piece = 0.45): Manifold {
  const flat = cs.extrude(w1 - w0).translate(0, 0, w0);
  const fine = flat.refineToLength(piece);
  const named = fine.setProperties(3, (now: number[], p: Vec3) => {
    now[0] = p[0];
    now[1] = p[1];
    now[2] = p[2];
  });
  const bent = named.warp((p: Vec3) => {
    const q = surf.at(p[0], p[1], p[2]);
    p[0] = q[0];
    p[1] = q[1];
    p[2] = q[2];
  });
  flat.delete();
  fine.delete();
  named.delete();
  return bent;
}

/** A tongue that hooks over the top of the base. */
function lipSolid(M: ManifoldToplevel, d: Design, plan: Plan, back: number): Manifold | null {
  const { plate, base } = d;
  if (!plate.lip || base.shape === 'flat') return null;
  const { surf } = plan;
  const top = slopeOf(d.base);
  if (plan.y1 < top + 0.3) return null; // the plate stops below the top of the base, so there is nothing to hook with
  const n = Math.max(12, Math.ceil(plan.W / 0.5));
  const L = plan.outline.left;
  const R = plan.outline.right;
  const x0 = Math.max(...L.map((p) => p[0])) + 0.2;
  const x1 = Math.min(...R.map((p) => p[0])) - 0.2;
  if (x1 - x0 < 1) return null;
  const rise = Math.min(plate.lipHeight, plan.y1 - top - 0.05);
  const v: number[] = [];
  const t: number[] = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const edge = surf.at(x, top, 0);
    const f = surf.frame(x, top);
    const l = Math.hypot(f.n[0], f.n[1]) || 1;
    const out: Vec2 = [f.n[0] / l, f.n[1] / l];
    const z = base.height + Math.max(0, back) * 0.5;
    const a = plate.lipDepth;
    const b = Math.max(0, back) + plate.thickness * 0.6;
    for (const [r, zz] of [[-a, z], [b, z], [b, z + rise], [-a, z + rise * 0.55]]) v.push(edge[0] + out[0] * r, edge[1] + out[1] * r, zz, x, top + (zz - z), r);
  }
  const at = (i: number, k: number) => i * 4 + (k % 4);
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) t.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1));
  t.push(at(0, 0), at(0, 2), at(0, 1), at(0, 0), at(0, 3), at(0, 2), at(n, 0), at(n, 1), at(n, 2), at(n, 0), at(n, 2), at(n, 3));
  const make = (tris: number[]) => new M.Manifold(new M.Mesh({ numProp: 6, vertProperties: Float32Array.from(v), triVerts: Uint32Array.from(tris) }));
  let m = make(t);
  if (m.volume() < 0) {
    m.delete();
    for (let i = 0; i < t.length; i += 3) [t[i], t[i + 1]] = [t[i + 1], t[i]];
    m = make(t);
  }
  return m;
}

const biggest = (m: Manifold): { m: Manifold; lost: number } => {
  const parts = m.decompose();
  if (parts.length < 2) {
    parts.forEach((p) => p.delete());
    return { m, lost: 0 };
  }
  const best = parts.reduce((a, b) => (a.volume() > b.volume() ? a : b));
  const lost = m.volume() - best.volume();
  for (const p of parts) if (p !== best) p.delete();
  m.delete();
  return { m: best, lost };
};

/** Lines in the letters thinner than a resin print can hold. */
function thinLetters(M: ManifoldToplevel, plan: Plan): Warning[] {
  for (const pl of plan.lines) {
    if (pl.line.through) continue;
    const grow = pl.line.weight;
    const cs = section(M, pl.glyphs.flatMap((g) => g.contours));
    const r = MIN_LINE / 2 - grow;
    let lost = 0;
    const area = cs.area();
    if (r > 0.005 && area > 0) {
      const thin = cs.offset(-r, 'Round');
      const back = thin.offset(r * 1.02, 'Round');
      lost = (area - back.area()) / area;
      thin.delete();
      back.delete();
    }
    cs.delete();
    if (lost > 0.22) return [{ code: 'thin', text: `Some strokes in “${pl.line.text}” are thinner than ${MIN_LINE} mm and may not print. Use bolder or larger letters.` }];
  }
  return [];
}

interface Parts {
  plan: Plan;
  grid: Grid;
  heights: Heights;
  front: Float32Array;
  body: Manifold;
  back: number;
  /** marks the triangles that came from the height map */
  skin: number;
  warnings: Warning[];
}

function make(M: ManifoldToplevel, d: Design, q: Quality, assets: Assets, fused: boolean): Parts {
  const plan = planPlate(d, assets.font, (l) => assets.field(l.art));
  const { surf } = plan;
  let shape = silhouette(M, d, plan, assets, q);
  const bb = shape.bounds();
  const grid = gridFor([bb.min[0], bb.min[1], bb.max[0], bb.max[1]], q);
  const heights = sculpt(M, d, plan, grid, assets.field);
  const warnings = [...plan.warnings, ...heights.warnings];
  const first = largest(shape);
  shape = first.cs;
  if (first.lost > 0.02) warnings.push({ code: 'loose', text: 'A symbol does not touch the plate, so it was left out. Move it closer.' });
  if (heights.through.length) {
    const holes = section(M, heights.through);
    const cut = shape.subtract(holes);
    shape.delete();
    holes.delete();
    const kept = largest(cut);
    shape = kept.cs;
    if (kept.lost > 0.01) warnings.push({ code: 'islands', text: 'Cutting letters right through drops the middles out of letters such as A and O. A stencil font keeps them.' });
  }

  const back = backOf(d, fused);
  const T = d.plate.thickness;
  const lift = d.base.shape === 'flat' ? 0 : d.plate.gap;
  const front = heights.h.map((v) => lift + T + v);
  if (d.plate.blend) {
    const ease = blendMap(shape, grid, T);
    for (let o = 0; o < front.length; o++) front[o] = lift + 0.1 + (front[o] - lift - 0.1) * ease[o];
  }
  const skin = M.Manifold.reserveIDs(1);
  // while a slider moves, every other row will do: the shading comes from the full map, not from the mesh
  const mesh = q === 'draft' ? thinned(grid, front, 2) : { grid, front };
  const raw = block(M, d, surf, mesh.grid, mesh.front, back, skin);
  let status = raw.status();
  if (status !== 'NoError') throw new Error(`The plate could not be made solid (${status}).`);
  const peak = front.reduce((a, b) => Math.max(a, b), 0);
  const cutter = prism(shape, surf, back - 0.4, peak + 0.4, q === 'draft' ? 0.9 : 0.45);
  shape.delete();
  let body = raw.intersect(cutter);
  raw.delete();
  cutter.delete();
  const lip = lipSolid(M, d, plan, back);
  if (lip) {
    const both = body.add(lip);
    body.delete();
    lip.delete();
    body = both;
  }
  status = body.status();
  if (status !== 'NoError') throw new Error(`The plate could not be cut to shape (${status}).`);
  const one = biggest(body);
  body = one.m;
  if (body.isEmpty()) throw new Error('There is nothing left of the plate with these settings.');
  return { plan, grid, heights, front, body, back, skin, warnings };
}

/** 0 at the outline rising to 1 further in, so a blended plate thins out to nothing. */
function blendMap(shape: CrossSection, g: Grid, T: number): Float32Array {
  const polys = shape.toPolygons() as Vec2[][];
  const wide = Math.max(0.5, T * 1.1);
  const out = new Float32Array(g.nu * g.nv);
  const segs: [Vec2, Vec2][] = polys.flatMap((p) => p.map((a, i): [Vec2, Vec2] => [a, p[(i + 1) % p.length]]));
  // rough distances are enough for a slope this gentle: march inwards from the outline
  const best = new Float32Array(g.nu * g.nv).fill(wide);
  for (const [a, b] of segs) {
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - wide - g.x0) / g.step));
    const i1 = Math.min(g.nu - 1, Math.ceil((Math.max(a[0], b[0]) + wide - g.x0) / g.step));
    const j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - wide - g.y0) / g.step));
    const j1 = Math.min(g.nv - 1, Math.ceil((Math.max(a[1], b[1]) + wide - g.y0) / g.step));
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy || 1e-9;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const px = g.x0 + i * g.step - a[0];
        const py = g.y0 + j * g.step - a[1];
        const k = Math.min(1, Math.max(0, (px * dx + py * dy) / l2));
        const q = Math.hypot(px - k * dx, py - k * dy);
        const o = j * g.nu + i;
        if (q < best[o]) best[o] = q;
      }
  }
  for (let o = 0; o < out.length; o++) {
    const k = best[o] / wide;
    out[o] = Math.sqrt(1 - (1 - k) ** 2);
  }
  return out;
}

/** Points and directions, ready for the screen. */
function meshOf({ body, plan: { surf }, back, skin }: Parts): Solid {
  const mesh = body.getMesh();
  const n = mesh.numVert;
  const st = mesh.numProp;
  const src = mesh.vertProperties;
  const v = new Float32Array(n * STRIDE);
  // the plate's own directions only change along its length, so work them out once per column
  const cols = new Map<number, ReturnType<PlateSurface['frame']>>();
  const skew = surf.design.base.shape === 'oval';
  for (let i = 0; i < n; i++) {
    const o = i * STRIDE;
    const s = i * st;
    for (let k = 0; k < 6; k++) v[o + k] = src[s + k];
    const x = src[s + 3];
    const key = Math.round(x * 20) + (skew ? Math.round(src[s + 4] * 4) * 1e5 : 0);
    let f = cols.get(key);
    if (!f) cols.set(key, (f = surf.frame(x, skew ? src[s + 4] : surf.mid)));
    for (let k = 0; k < 3; k++) {
      v[o + 6 + k] = f.t[k];
      v[o + 9 + k] = f.n[k];
    }
  }
  const tri = mesh.triVerts;
  const ids = mesh.runOriginalID;
  const at = mesh.runIndex;
  for (let r = 0; r < ids.length; r++)
    if (ids[r] === skin) for (let k = at[r]; k < at[r + 1]; k++) if (src[tri[k] * st + 5] > back + 0.02) v[tri[k] * STRIDE + 12] = 1;
  return {
    vertices: v,
    triangles: tri.slice(),
    mergeFrom: mesh.mergeFromVert?.slice() ?? new Uint32Array(),
    mergeTo: mesh.mergeToVert?.slice() ?? new Uint32Array(),
  };
}

const f32 = new Float32Array(1);
const u32 = new Uint32Array(f32.buffer);
/** A number between about -2 and 2 as a 16-bit float. */
function half(x: number): number {
  f32[0] = x;
  const b = u32[0];
  const e = ((b >>> 23) & 255) - 112;
  return e <= 0 ? (b >>> 16) & 0x8000 : ((b >>> 16) & 0x8000) | (e << 10) | ((b >>> 13) & 0x3ff);
}
/** How the front leans at each grid point. */
function tiltOf(g: Grid, w: Float32Array): Uint16Array {
  const { nu, nv, step } = g;
  const out = new Uint16Array(nu * nv * 2);
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const o = j * nu + i;
      const dx = (w[o - (i ? 1 : 0)] - w[o + (i < nu - 1 ? 1 : 0)]) / (2 * step);
      const dy = (w[o - (j ? nu : 0)] - w[o + (j < nv - 1 ? nu : 0)]) / (2 * step);
      const l = Math.hypot(dx, dy, 1);
      out[o * 2] = half(dx / l);
      out[o * 2 + 1] = half(dy / l);
    }
  return out;
}

const unique = (w: Warning[]) => w.filter((x, i) => w.findIndex((y) => y.text === x.text) === i);

export function buildPlate(M: ManifoldToplevel, d: Design, q: Quality, assets: Assets): Built {
  const p = make(M, d, q, assets, false);
  const bb = p.body.boundingBox();
  const out: Built = {
    ...meshOf(p),
    zones: { ...p.grid, ...p.heights.zones, tilt: tiltOf(p.grid, p.front), height: p.front, back: p.back },
    volume: p.body.volume(),
    size: [bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]],
    info: planInfo(p.plan, (l) => assets.field(l.art)),
    warnings: unique([...p.warnings, ...(q === 'draft' ? [] : thinLetters(M, p.plan))]),
  };
  p.body.delete();
  return out;
}

export interface FilePart {
  name: string;
  positions: Float32Array;
  indices: Uint32Array;
}
export interface FileOptions {
  /** laid on its back, ready for the print bed */
  lay: boolean;
  /** the base too, joined to the plate */
  base: boolean;
  /** the letters as a part of their own, for printing in another colour */
  split: boolean;
}

function partOf(m: Manifold, name: string): FilePart {
  const mesh = m.getMesh();
  const st = mesh.numProp;
  const to = new Uint32Array(mesh.numVert).map((_, i) => i);
  // points that share a place but not a normal become one again, so the file is watertight
  mesh.mergeFromVert?.forEach((a: number, i: number) => (to[a] = mesh.mergeToVert![i]));
  const root = (i: number): number => (to[i] === i ? i : (to[i] = root(to[i])));
  const id = new Int32Array(mesh.numVert).fill(-1);
  const pos: number[] = [];
  const indices = new Uint32Array(mesh.triVerts.length);
  mesh.triVerts.forEach((a: number, k: number) => {
    const r = root(a);
    if (id[r] < 0) {
      id[r] = pos.length / 3;
      pos.push(mesh.vertProperties[r * st], mesh.vertProperties[r * st + 1], mesh.vertProperties[r * st + 2]);
    }
    indices[k] = id[r];
  });
  return { name, positions: Float32Array.from(pos), indices };
}

/** The finished pieces for a print file, and the direction the plate faces. */
export function filePlate(M: ManifoldToplevel, d: Design, assets: Assets, o: FileOptions, q: Quality = 'print'): { parts: FilePart[]; normal: Vec3; volume: number } {
  const fused = o.base && d.base.shape !== 'flat';
  const p = make(M, d, q, assets, fused);
  const { surf } = p.plan;
  const normal = surf.frame(0, surf.mid).n;
  const slim = (m: Manifold) => {
    // drop points that make no visible difference, for a smaller file
    const s = m.setProperties(0, () => {}).simplify(0.002);
    m.delete();
    return s;
  };
  let body = slim(p.body);
  const parts: FilePart[] = [];
  if (o.split) {
    const raised = p.plan.lines.filter((l) => l.line.height > 0 && !l.line.through);
    if (raised.length) {
      const cs = section(M, raised.flatMap((l) => l.glyphs.flatMap((g) => g.contours)));
      const grown = cs.offset(Math.max(0, ...raised.map((l) => l.line.weight)) + 0.05, 'Round');
      const lift = d.base.shape === 'flat' ? 0 : d.plate.gap;
      const tool = prism(grown, surf, lift + d.plate.thickness, REACH).setProperties(0, () => {});
      const letters = body.intersect(tool);
      const rest = body.subtract(tool);
      for (const m of [cs, grown, tool, body]) m.delete();
      body = rest;
      if (!letters.isEmpty()) parts.push(partOf(letters, 'Name'));
      letters.delete();
    }
  }
  if (fused) {
    const base = baseSolid(M, d.base);
    const both = body.add(base);
    // the plate is sunk into the base to join it, which pushes its back edge a hair below the table
    const flush = both.trimByPlane([0, 0, 1], 0);
    for (const m of [body, base, both]) m.delete();
    body = flush;
  }
  parts.unshift(partOf(body, 'Nameplate'));
  const volume = body.volume();
  body.delete();
  return { parts, normal, volume };
}

/** Which artwork a build still needs. */
export const missingArt = (arts: Art[], has: (key: string) => boolean) => arts.filter((a) => !has(artKey(a)));
