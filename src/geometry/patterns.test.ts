import { writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, patternDefaults, PLAIN_RIM, PLAIN_SURFACE, type Design, type Pattern } from '../design';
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
const ALL: Pattern[] = [
  'studs', 'spikes', 'rivets', 'icon', 'hammered', 'stone', 'planks', 'parchment', 'pitted', 'brushed',
  'scales', 'feathers', 'chainmail', 'hex', 'quilt', 'plates', 'weave', 'ribs', 'bands', 'tread',
  'grille', 'hazard', 'checker', 'circuit', 'greeble', 'glyphs', 'runes', 'cracks', 'chitin', 'sinew',
  'flow', 'halved', 'quartered', 'pale', 'bend', 'saltire', 'chevron',
];
describe('surface patterns', () => {
  it.each([0, 1, 2, 3])('set %i', (k) => {
    save(`patterns-${k}`, ALL.slice(k * 10, k * 10 + 10).map((pattern) => {
      const b = check({ ...base(), surface: { ...PLAIN_SURFACE, pattern, ...patternDefaults(pattern) } });
      const c = b.zones.a.filter((_, i) => i % 4 === 3);
      expect(c.some((v) => v > 60), pattern).toBe(true);
      return b;
    }));
  });
});
