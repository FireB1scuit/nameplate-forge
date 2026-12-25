import { writeFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, newSymbol, mark, PLAIN_FIELD, PLAIN_RIM, PLAIN_SURFACE, type Design, type Field, type Line, type Relief } from '../design';
import { buildPlate, type Built } from './build';
import { loadEngine, openEdges, picture, testAssets } from './testkit';

let M: ManifoldToplevel;
beforeAll(async () => {
  M = await loadEngine();
});
const look = process.env.LOOK;
const base = (): Design => ({
  ...newDesign(), base: newBase('round', [60, 60]),
  lines: [newLine('Hex', { size: 2 })],
  plate: { ...newDesign().plate, height: 5, fit: 'fixed', width: 18 },
  top: { ...PLAIN_RIM, profile: 'flat', width: 0.4 },
});
function check(d: Design): Built {
  const b = buildPlate(M, d, 'fine', testAssets);
  expect(openEdges(b)).toBe(0);
  return b;
}
const save = (name: string, list: Built[]) => look && writeFileSync(`${look}/${name}.png`, picture(list, 22));
it('name panels, wear and letter reliefs', () => {
  const shapes: Field['shape'][] = ['bar', 'round', 'chamfer', 'notch', 'ribbon', 'torn'];
  save('fields', shapes.map((shape, i) => check({
    ...base(), field: { ...PLAIN_FIELD, shape, edge: i % 2 ? 0.12 : 0, height: i === 2 ? -0.3 : 0.25 },
    lines: [newLine('Kill', { size: 1.8, relief: (['flat', 'bevel', 'round', 'chisel', 'outline', 'flat'] as Line['relief'][])[i], height: i === 5 ? -0.3 : 0.4 })],
    surface: { ...PLAIN_SURFACE, scratches: 12, dents: 4, bullets: 3, chips: 8 },
  })));
});

it('symbols of every kind, stacked and proud', () => {
  const kinds: Relief[] = ['flat', 'bevel', 'round', 'chisel', 'outline'];
  const backs = ['none', 'circle', 'ring', 'shield', 'square', 'diamond', 'hex'] as const;
  save('symbols', backs.map((back, i) => check({
    ...base(), lines: [], symbols: [
      newSymbol(mark('cross'), { hold: 'middle', back, size: 3, relief: kinds[i % 5], rotation: i * 10 }),
      newSymbol(mark('cross'), { hold: 'both', size: 6, proud: i % 2 > 0, back: i % 3 ? 'none' : 'circle', relief: kinds[(i + 2) % 5] }),
    ],
  })));
});

it('letters cut right through keep the plate in one piece', () => {
  const b = check({ ...base(), lines: [newLine('OAK', { through: true, size: 2 })] });
  expect(b.warnings.map((w) => w.code)).toContain('islands');
  save('through', [b]);
});

it('a tall plate, a blended edge and a lip', () => {
  const d = base();
  const tall = { ...d, plate: { ...d.plate, height: 9, width: 24 } };
  const list = [check(tall), check({ ...tall, plate: { ...tall.plate, lip: true } }), check({ ...tall, plate: { ...tall.plate, blend: true } })];
  expect(list[1].volume).toBeGreaterThan(list[0].volume + 3);
  expect(list[2].volume).toBeLessThan(list[0].volume);
  save('tall', list);
});
