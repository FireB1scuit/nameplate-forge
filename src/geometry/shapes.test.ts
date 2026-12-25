import { writeFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, PLAIN_END, PLAIN_RIM, type Design, type EndShape, type Skyline } from '../design';
import { buildPlate, type Built } from './build';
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

it('every end shape', () => {
  const shapes: EndShape[] = ['square', 'round', 'chamfer', 'notch', 'scoop', 'shoulder', 'point', 'swallow', 'slant', 'bracket', 'tab', 'fang', 'gear', 'wave', 'torn', 'scroll'];
  const out = shapes.map((shape) => {
    const e = { ...PLAIN_END, ...bevel, shape, cut: shape === 'wave' || shape === 'torn' ? 0.5 : shape === 'point' ? 2.2 : 1.2 };
    if (shape === 'scroll') Object.assign(e, { profile: 'round', width: 1.2, height: 0.7 });
    return check({ ...base(), left: e, right: { ...e, which: 'top' as const } });
  });
  save('ends-1', out.slice(0, 8));
  save('ends-2', out.slice(8));
});

it('every skyline', () => {
  const all: Skyline[] = ['arch', 'gable', 'step', 'steps', 'dome', 'battlement', 'spikes', 'scallop', 'wave', 'torn'];
  save('skylines', all.map((skyline) => check({ ...base(), top: { ...PLAIN_RIM, ...bevel, skyline, rise: 0.7 }, bottom: { ...PLAIN_RIM, ...bevel, skyline, rise: 0.6, span: 0.6 } })));
});
