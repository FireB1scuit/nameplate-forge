import { writeFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, newSymbol, mark, PLAIN_END, PLAIN_RIM, type Design, type Detail, type Profile, type EdgeCut, type EndShape, type Stud } from '../design';
import { buildPlate, type Built } from './build';
import { detailDefaults } from './ornaments';
import { loadEngine, openEdges, picture, testAssets } from './testkit';

let M: ManifoldToplevel;
beforeAll(async () => {
  M = await loadEngine();
});
const look = process.env.LOOK;
const bevel = { profile: 'bevel', width: 0.5, height: 0.35 } as const;
const base = (): Design => ({
  ...newDesign(), base: newBase('round', [60, 60]),
  lines: [newLine('Name', { size: 2 })],
  plate: { ...newDesign().plate, height: 5, fit: 'fixed', width: 18 },
  top: { ...PLAIN_RIM, ...bevel }, bottom: { ...PLAIN_RIM, ...bevel }, left: { ...PLAIN_END, ...bevel }, right: { ...PLAIN_END, ...bevel },
});
function check(d: Design): Built {
  const b = buildPlate(M, d, 'fine', testAssets);
  expect(openEdges(b)).toBe(0);
  expect(b.volume).toBeGreaterThan(10);
  expect(b.warnings.filter((w) => w.code === 'loose')).toEqual([]);
  return b;
}
const save = (name: string, list: Built[]) => look && writeFileSync(`${look}/${name}.png`, picture(list, 22));

it('every trim', () => {
  const profiles: Profile[] = ['flat', 'bevel', 'round', 'stepped', 'channel', 'double', 'rope', 'chain'];
  save('profiles', profiles.map((profile, i) => {
    const t = { profile, width: 0.9, height: 0.4, edge: (['straight', 'crenel', 'teeth', 'scallop'] as EdgeCut[])[i % 4] };
    return check({ ...base(), corners: (['joined', 'rims', 'ends'] as const)[i % 3], top: { ...PLAIN_RIM, ...t }, bottom: { ...PLAIN_RIM, ...t, block: i % 2 > 0 }, left: { ...PLAIN_END, ...t }, right: { ...PLAIN_END, ...t, shape: 'chamfer' } });
  }));
});

const DETAILS: Detail[] = [
  'rivets', 'bolts', 'spikes', 'squares', 'diamonds', 'straps', 'skulls', 'icon',
  'beads', 'notches', 'panels', 'zigzag', 'chevrons', 'hazard', 'wave', 'leaves', 'meander', 'runes',
];
/** A plate as people really make them, 4.3 mm tall, with one decoration all round at its own starting sizes. */
const small = (detail: Detail, over: Partial<Design> = {}, shape: EndShape = 'square'): Design => {
  const t = { profile: 'bevel' as Profile, height: 0.3, detail };
  const rim = { ...PLAIN_RIM, ...t, ...detailDefaults(detail, 0.42) };
  const end = { ...PLAIN_END, ...t, shape, ...detailDefaults(detail, 0.42, 'end') };
  return { ...base(), plate: { ...newDesign().plate, height: 4.3, fit: 'fixed', width: 20 }, lines: [newLine('Dante')], top: rim, bottom: rim, left: end, right: end, ...over };
};

it('every decoration', () => {
  const all = ['rims', 'joined', 'ends'] as const;
  const out = DETAILS.map((detail, i) => {
    const stud = (['none', 'rivets', 'bolts', 'spikes', 'squares', 'diamonds', 'skulls', 'icon'] as Stud[])[i % 8];
    const d = small(detail, { corners: all[i % 3], symbols: [newSymbol(mark('cross'), { hold: 'middle', x: 9, size: 1.6 })] });
    return check({ ...d, right: { ...PLAIN_END, stud, studAt: i % 2 ? 'middle' : 'corners' } });
  });
  save('details-1', out.slice(0, 9));
  save('details-2', out.slice(9));
});

/** Where a plate has decoration: anywhere on the grid, and counting only what lies on one edge of the plate. */
function onEdge(b: Built, which: 'top' | 'left' | 'right') {
  const { a, nu, nv, step, x0, y0 } = b.zones;
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < nu && j < nv && a[(j * nu + i) * 4 + 3] > 127 && a[(j * nu + i) * 4] > 60;
  const half = b.info.W / 2;
  const on = (i: number, j: number) => {
    const [x, y] = [x0 + i * step, y0 + j * step];
    if (Math.abs(x) > half || y > b.info.y1 || y < 0) return false; // the grid runs a little past the plate
    return at(i, j) && (which === 'top' ? y > b.info.y1 - 1 && Math.abs(x) < half - 1.4 : which === 'left' ? x < 1 - half : x > half - 1);
  };
  return { at, on, nu, nv, step };
}

it.each(DETAILS)('%s suits a plate this small', (detail) => {
  const b = buildPlate(M, small(detail), 'print', testAssets);
  expect(b.info.lines[0].size).toBeGreaterThan(1.1); // the name still has room
  expect(b.warnings.filter((w) => w.code === 'bare')).toEqual([]);
  for (const edge of ['top', 'left', 'right'] as const) {
    const { at, on, nu, nv, step } = onEdge(b, edge);
    let all = 0;
    let bold = 0;
    let same = 0;
    // a disc 0.12 mm across must fit almost everywhere inside the shapes, so nothing is a hairline
    const r = 0.06 / step;
    const disc: [number, number][] = [];
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (Math.hypot(x, y) <= r + 0.01) disc.push([x, y]);
    const known = new Map<number, boolean>();
    const fits = (i: number, j: number) => {
      const k = j * nu + i;
      if (!known.has(k)) known.set(k, disc.every(([x, y]) => at(i + x, j + y)));
      return known.get(k)!;
    };
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        if (!on(i, j)) continue;
        all++;
        if (disc.some(([x, y]) => fits(i + x, j + y))) bold++;
        const [m, n] = edge === 'top' ? [nu - 1 - i, j] : [i, nv - 1 - j];
        if (at(m, n) || at(m + 1, n) || at(m - 1, n) || at(m, n + 1) || at(m, n - 1)) same++;
      }
    expect(all, `${edge}: there is some`).toBeGreaterThan(30);
    expect(bold / all, `${edge}: no hairlines`).toBeGreaterThan(0.93);
    // letters, slanted stripes and upright skulls have no mirror image; everything else is even about its middle
    if (!['runes', 'hazard'].includes(detail) && !(detail === 'skulls' && edge !== 'top')) expect(same / all, `${edge}: both halves match`).toBeGreaterThan(0.9);
  }
});

it('decorations cope with every end', () => {
  const shapes: EndShape[] = ['round', 'chamfer', 'notch', 'scoop', 'shoulder', 'point', 'swallow', 'slant', 'bracket', 'tab', 'fang', 'gear', 'wave', 'torn', 'scroll'];
  save('details-ends', shapes.map((shape, i) => check(small(DETAILS[(i * 5) % DETAILS.length], {}, shape))));
});
