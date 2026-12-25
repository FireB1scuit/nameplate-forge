import { writeFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, newSymbol, mark, PLAIN_END, PLAIN_RIM, detailDefaults, type Design, type Detail, type Profile, type Stud, type EdgeCut } from '../design';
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

it('every trim', () => {
  const profiles: Profile[] = ['flat', 'bevel', 'round', 'stepped', 'channel', 'double', 'rope', 'chain'];
  save('profiles', profiles.map((profile, i) => {
    const t = { profile, width: 0.9, height: 0.4, edge: (['straight', 'crenel', 'teeth', 'scallop'] as EdgeCut[])[i % 4] };
    return check({ ...base(), corners: (['joined', 'rims', 'ends'] as const)[i % 3], top: { ...PLAIN_RIM, ...t }, bottom: { ...PLAIN_RIM, ...t, block: i % 2 > 0 }, left: { ...PLAIN_END, ...t }, right: { ...PLAIN_END, ...t, shape: 'chamfer' } });
  }));
});

it('every decoration', () => {
  const all: Detail[] = ['rivets', 'bolts', 'spikes', 'squares', 'diamonds', 'icon', 'hazard', 'chevrons', 'meander', 'runes', 'notches', 'beads', 'wave'];
  const out = all.map((detail, i) => {
    const t = { profile: 'flat' as Profile, width: 1, height: 0.3, detail, ...detailDefaults(detail, 1) };
    const stud = (['none', 'rivets', 'bolts', 'spikes', 'squares', 'diamonds', 'icon'] as Stud[])[i % 7];
    return check({ ...base(), corners: (['joined', 'rims', 'ends'] as const)[i % 3], top: { ...PLAIN_RIM, ...t }, bottom: { ...PLAIN_RIM, ...t }, left: { ...PLAIN_END, ...t }, right: { ...PLAIN_END, stud, studAt: i % 2 ? 'middle' : 'corners' }, symbols: [newSymbol(mark('cross'), { hold: 'middle', x: 6, size: 1.6 })] });
  });
  save('details-1', out.slice(0, 7));
  save('details-2', out.slice(7));
});
