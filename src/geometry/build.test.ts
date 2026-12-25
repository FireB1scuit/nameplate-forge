import { appendFileSync, writeFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { newBase, newDesign, newLine, newSymbol, gear, mark, PLAIN_END, PLAIN_RIM, type Design } from '../design';
import { buildPlate, filePlate, type Built } from './build';
import { loadEngine, openEdges, picture, testAssets } from './testkit';

let M: ManifoldToplevel;
beforeAll(async () => {
  M = await loadEngine();
});
const look = process.env.LOOK; // set to a folder to see what the tests built
export const fancy = (): Design => ({
  ...newDesign(),
  lines: [newLine('Artemis'), newLine('Watch captain', { size: 1.4 })],
  top: { ...PLAIN_RIM, profile: 'bevel', detail: 'rivets' },
  bottom: { ...PLAIN_RIM, profile: 'bevel', detail: 'rivets' },
  left: { ...PLAIN_END, profile: 'bevel', shape: 'chamfer' },
  right: { ...PLAIN_END, profile: 'bevel', shape: 'chamfer' },
  symbols: [newSymbol(mark('cross'))],
});
const sound = (b: Built, d: Design) => {
  expect(openEdges(b)).toBe(0);
  expect(b.volume).toBeGreaterThan(5);
  expect(b.vertices.every(Number.isFinite)).toBe(true);
  expect(b.info.W).toBeGreaterThan(d.plate.height * 0.7);
};

describe('a plate is one watertight solid', () => {
  it.each([
    ['round 25', newBase('round', [25, 25])], ['round 40', newBase('round', [40, 40])], ['round 130', newBase('round', [130, 130])],
    ['oval', newBase('oval', [75, 42])], ['square', newBase('square', [25, 25])], ['rectangle', newBase('rect', [60, 35])],
    ['hexagon', newBase('polygon', [50, 50])], ['flat', newBase('flat')],
  ] as const)('on a %s base', (name, base) => {
    const d = { ...fancy(), base };
    const t = performance.now();
    const b = buildPlate(M, d, 'fine', testAssets);
    if (look) {
      writeFileSync(`${look}/base-${name}.png`, picture([b]));
      appendFileSync(`${look}/log.txt`, [name, Math.round(performance.now() - t), 'ms', b.triangles.length / 3, 'tris', b.size.map((x) => x.toFixed(2)).join(' x '), 'W', b.info.W.toFixed(1), 'k', b.info.k.toFixed(2), b.warnings.map((w) => w.text).join(' ')].join(' ') + '\n');
    }
    sound(b, d);
  });

  it('with sculpts, and in a file with its base', () => {
    const d = { ...fancy(), symbols: [newSymbol(gear('skull'), { hold: 'left' }), newSymbol(mark('cross'), { hold: 'right', proud: true, size: 6 })] };
    const b = buildPlate(M, d, 'fine', testAssets);
    if (look) writeFileSync(`${look}/sculpt.png`, picture([b]));
    sound(b, d);
    const f = filePlate(M, d, testAssets, { lay: false, base: true, split: true }, 'draft');
    expect(f.parts.map((p) => p.name)).toEqual(['Nameplate', 'Name']);
    expect(f.volume).toBeGreaterThan(3000);
    const z = f.parts.flatMap((p) => Array.from(p.positions).filter((_, i) => i % 3 === 2));
    expect(z.reduce((a, b) => Math.min(a, b))).toBeCloseTo(0, 4);
  });
});
