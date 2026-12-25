// Turns a height map's edge into outlines (marching squares), so a symbol can stand out past the plate.
import type { CrossSection, ManifoldToplevel } from 'manifold-3d';
import type { Vec2 } from './conemap';

/** Closed lines where the field crosses `level`, filled side on the left, in cell units. */
export function contours(f: (i: number, j: number) => number, nx: number, ny: number, level = 0): Vec2[][] {
  const next = new Map<number, [number, Vec2]>();
  const edge = (i: number, j: number, up: 0 | 1) => (j * nx + i) * 2 + up;
  const cut = (i: number, j: number, up: 0 | 1): Vec2 => {
    const a = f(i, j) - level;
    const b = (up ? f(i, j + 1) : f(i + 1, j)) - level;
    const k = a / (a - b);
    return up ? [i, j + k] : [i + k, j];
  };
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = f(i, j) > level;
      const b = f(i + 1, j) > level;
      const c = f(i + 1, j + 1) > level;
      const d = f(i, j + 1) > level;
      if (a === b && b === c && c === d) continue;
      const S = edge(i, j, 0);
      const E = edge(i + 1, j, 1);
      const N = edge(i, j + 1, 0);
      const W = edge(i, j, 1);
      const at: Record<number, Vec2> = {};
      if (a !== b) at[S] = cut(i, j, 0);
      if (b !== c) at[E] = cut(i + 1, j, 1);
      if (c !== d) at[N] = cut(i, j + 1, 0);
      if (d !== a) at[W] = cut(i, j, 1);
      const link = (p: number, q: number) => next.set(p, [q, at[p]]);
      const k = +a + 2 * +b + 4 * +c + 8 * +d;
      // walk with the filled side on the left
      const table: Record<number, [number, number][]> = {
        1: [[S, W]], 2: [[E, S]], 3: [[E, W]], 4: [[N, E]], 5: [[S, W], [N, E]], 6: [[N, S]], 7: [[N, W]],
        8: [[W, N]], 9: [[S, N]], 10: [[E, S], [W, N]], 11: [[E, N]], 12: [[W, E]], 13: [[S, E]], 14: [[W, S]],
      };
      for (const [p, q] of table[k]) link(p, q);
    }
  const out: Vec2[][] = [];
  while (next.size) {
    const first = next.keys().next().value as number;
    const loop: Vec2[] = [];
    for (let k = first; next.has(k); ) {
      const [to, p] = next.get(k)!;
      next.delete(k);
      loop.push(p);
      k = to;
    }
    if (loop.length > 2) out.push(loop);
  }
  return out;
}

export const areaOf = (p: Vec2[]) => p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * a[1], 0) / 2;

/** A clean outline from closed lines, whichever way round they were drawn: some fonts wind clockwise. */
export function section(M: ManifoldToplevel, polys: Vec2[][]): CrossSection {
  const net = polys.reduce((s, p) => s + areaOf(p), 0);
  return new M.CrossSection(net < 0 ? polys.map((p) => [...p].reverse()) : polys);
}
