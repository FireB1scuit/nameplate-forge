// Shared by the tests: the solid engine, real fonts, and stand-in artwork (real art needs a browser to draw it).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import Module, { type ManifoldToplevel } from 'manifold-3d';
import { FONTS } from '../data/fonts';
import type { Art, Design } from '../design';
import type { Assets, Built, Solid } from './build';
import { STRIDE } from './build';
import { MASK_N, makeField, type ArtField } from './relief';
import { parseFont, type LoadedFont } from './text';

let engine: Promise<ManifoldToplevel> | undefined;
export const loadEngine = () =>
  (engine ??= (async () => {
    const M = await Module();
    M.setup();
    return M;
  })());

const fonts = new Map<string, LoadedFont>();
export function testFont(id: string): LoadedFont | undefined {
  const f = FONTS.find((x) => x.id === id);
  if (!f) return undefined;
  if (!fonts.has(id)) {
    const b = readFileSync(join('public/fonts', f.file));
    fonts.set(id, parseFont(id, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
  }
  return fonts.get(id);
}

let cross: ArtField | undefined;
let dome: ArtField | undefined;
/** A bold cross for flat art, and a rounded dome for sculpts. */
export function testField(a: Art): ArtField {
  const n = MASK_N;
  const c = n / 2;
  if (a.kind === 'gear' || a.kind === 'model') {
    if (!dome) {
      const alpha = new Uint8Array(n * n);
      const height = new Float32Array(n * n);
      const mat = new Uint8Array(n * n).fill(2);
      for (let i = 0; i < n * n; i++) {
        const r = Math.hypot((i % n) - c, ((i / n) | 0) - c) / 200;
        if (r < 1) {
          alpha[i] = 255;
          height[i] = Math.sqrt(1 - r * r);
        }
      }
      dome = makeField({ alpha, height, mat, tall: 0.3 });
    }
    return dome;
  }
  if (!cross) {
    const alpha = new Uint8Array(n * n);
    for (let i = 0; i < n * n; i++) {
      const x = Math.abs((i % n) - c);
      const y = Math.abs(((i / n) | 0) - c);
      if ((x < 200 && y < 60) || (y < 200 && x < 60)) alpha[i] = 255;
    }
    cross = makeField({ alpha });
  }
  return cross;
}
export const testAssets: Assets = { font: testFont, field: testField };

/** Every edge must be shared by exactly two triangles that run it opposite ways. */
export function openEdges(b: Solid): number {
  const to = new Map<number, number>();
  b.mergeFrom.forEach((a, i) => to.set(a, b.mergeTo[i]));
  const root = (i: number) => {
    while (to.has(i)) i = to.get(i)!;
    return i;
  };
  const seen = new Map<number, number>();
  const n = b.vertices.length / STRIDE;
  for (let t = 0; t < b.triangles.length; t += 3)
    for (let k = 0; k < 3; k++) {
      const p = root(b.triangles[t + k]);
      const q = root(b.triangles[t + ((k + 1) % 3)]);
      const key = Math.min(p, q) * n + Math.max(p, q);
      seen.set(key, (seen.get(key) ?? 0) + (p < q ? 1 : -1));
    }
  let bad = 0;
  for (const v of seen.values()) if (v) bad++;
  return bad;
}

function png(w: number, h: number, grey: Uint8Array): Buffer {
  const crc = (b: Buffer) => {
    let c = ~0;
    for (const x of b) {
      c ^= x;
      for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    }
    return ~c >>> 0;
  };
  const chunk = (t: string, d: Buffer) => {
    const b = Buffer.concat([Buffer.from(t), d]);
    const l = Buffer.alloc(4);
    l.writeUInt32BE(d.length);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(b));
    return Buffer.concat([l, b, c]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head[8] = 8;
  const rows = Buffer.alloc((w + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(grey.buffer, grey.byteOffset + y * w, w).copy(rows, y * (w + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

const unhalf = (h: number) => (h & 0x7fff ? (h & 0x8000 ? -1 : 1) * 2 ** (((h >> 10) & 31) - 15) * (1 + (h & 1023) / 1024) : 0);

/** Draws built plates flat, one under another, lit from the top left. */
export function picture(list: Built[], perMm = 24): Buffer {
  const W = Math.ceil(Math.max(...list.map((b) => b.zones.nu * b.zones.step)) * perMm);
  const hs = list.map((b) => Math.ceil(b.zones.nv * b.zones.step * perMm) + 8);
  const H = hs.reduce((a, b) => a + b, 0);
  const out = new Uint8Array(W * H).fill(30);
  const z = new Float32Array(W * H).fill(-99);
  let top = 0;
  list.forEach((b, k) => {
    const { vertices: v, triangles: t, zones: g } = b;
    const X = (i: number) => W / 2 + v[i * STRIDE + 3] * perMm;
    const Y = (i: number) => top + hs[k] - 4 - (v[i * STRIDE + 4] - g.y0) * perMm;
    for (let q = 0; q < t.length; q += 3) {
      const [a, c, d] = [t[q], t[q + 1], t[q + 2]];
      const [ax, ay, cx, cy, dx, dy] = [X(a), Y(a), X(c), Y(c), X(d), Y(d)];
      if (!v[a * STRIDE + 12]) continue;
      const area = (cx - ax) * (dy - ay) - (cy - ay) * (dx - ax);
      if (area >= -1e-9) continue; // facing away
      for (let y = Math.max(0, Math.ceil(Math.min(ay, cy, dy))); y <= Math.min(H - 1, Math.max(ay, cy, dy)); y++)
        for (let x = Math.max(0, Math.ceil(Math.min(ax, cx, dx))); x <= Math.min(W - 1, Math.max(ax, cx, dx)); x++) {
          const s = ((cx - x) * (dy - y) - (cy - y) * (dx - x)) / area;
          const u = ((dx - x) * (ay - y) - (dy - y) * (ax - x)) / area;
          const w = 1 - s - u;
          if (s < -1e-6 || u < -1e-6 || w < -1e-6) continue;
          const at = (o: number) => s * v[a * STRIDE + o] + u * v[c * STRIDE + o] + w * v[d * STRIDE + o];
          const o = y * W + x;
          const dep = at(5);
          if (dep <= z[o]) continue;
          z[o] = dep;
          const p = 2 * (Math.min(g.nv - 1, Math.max(0, Math.round((at(4) - g.y0) / g.step))) * g.nu + Math.min(g.nu - 1, Math.max(0, Math.round((at(3) - g.x0) / g.step))));
          const nx = unhalf(g.tilt[p]);
          const ny = unhalf(g.tilt[p + 1]);
          const l = -nx * 0.5 + ny * 0.6 + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * 0.62;
          out[o] = Math.min(255, 30 + 225 * Math.max(0, l) ** 0.8);
        }
    }
    top += hs[k];
  });
  return png(W, H, out);
}
export type { Design };
