// The name must never disappear. Random plates, wild ones included, are built and searched for their letters.
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { FONTS } from '../data/fonts';
import { SHAPES } from '../data/bases';
import { PRESETS, firstDesign } from '../presets';
import { newLine, newSymbol, mark, reviveDesign, type Design, type EndShape, type Field, type Skyline } from '../design';
import { buildPlate } from './build';
import { areaOf, section } from './contour';
import { crown } from './outline';
import { planPlate } from './layout';
import { loadEngine, openEdges, testAssets } from './testkit';

let M: ManifoldToplevel;
beforeAll(async () => {
  M = await loadEngine();
});

/** Any plate someone could make by pushing the sliders about. */
function anyPlate(seed: number): Design {
  let n = seed * 48271 + 11;
  const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
  const pick = <T,>(l: readonly T[]): T => l[Math.floor(r() * l.length)];
  const between = (a: number, b: number) => a + r() * (b - a);
  const names = ['Artemis', 'Watch Captain Artemis', 'Bo', 'The Lord Commissar of Vraks'];
  const d = pick(PRESETS).apply({ ...firstDesign(), lines: [newLine(pick(names)), ...(r() < 0.35 ? [newLine('Third squad')] : [])] });
  const shape = pick(SHAPES)[0];
  const w = between(20, 160);
  return {
    ...d,
    base: { shape, size: [w, shape === 'oval' || shape === 'rect' ? between(20, 160) : w], height: between(2, 12), inset: between(0, 10), sides: Math.floor(between(3, 13)) },
    lines: d.lines.map((l) => ({
      ...l, size: between(0.8, 8), spacing: between(-0.1, 1), font: r() < 0.5 ? pick(FONTS).id : l.font, align: pick(['left', 'middle', 'right'] as const),
      x: r() < 0.5 ? between(-100, 100) : 0, y: r() < 0.5 ? between(-30, 30) : 0, height: pick([0.4, 1, -0.3]),
    })),
    plate: {
      ...d.plate, fit: pick(['name', 'fixed'] as const), width: between(8, 120), height: between(2.5, 16), thickness: between(0.5, 3), padding: between(0, 6),
      angle: between(-180, 180), shift: r() < 0.5 ? between(-60, 60) : 0, lift: r() < 0.4 ? between(-4, 8) : 0, blend: r() < 0.15,
    },
    top: { ...d.top, skyline: pick(['straight', 'arch', 'gable', 'battlement', 'spikes', 'torn'] as Skyline[]), rise: between(0.1, 2) },
    left: { ...d.left, shape: pick(['square', 'round', 'point', 'swallow', 'scroll', 'fang', 'slant'] as EndShape[]), cut: between(0.2, 3) },
    field: { ...d.field, shape: pick(['none', 'none', 'bar', 'ribbon'] as Field['shape'][]) },
    symbols: [...d.symbols, newSymbol(mark('cross'), { hold: 'middle', x: between(-90, 90), y: between(-30, 30) })],
  };
}

describe('the name stays on the plate', () => {
  it('whatever the base, size, place and lettering', () => {
    const bad: string[] = [];
    for (let seed = 1; seed <= 1500; seed++) {
      const d = anyPlate(seed);
      const p = planPlate(d, testAssets.font, (l) => testAssets.field(l.art));
      const say = (what: string) => bad.push(`${seed}: ${what}`);
      if (p.lines.length !== d.lines.length) say('a line is missing');
      for (const l of p.lines) {
        if (!l.box.every(Number.isFinite)) say('a line is nowhere');
        const [x0, y0, x1, y1] = l.box;
        if (x0 < -p.W / 2 - 0.01 || x1 > p.W / 2 + 0.01) say(`“${l.line.text}” runs off the side: ${x0.toFixed(1)}..${x1.toFixed(1)} on ${p.W.toFixed(1)}`);
        if (p.lines.length === 1 && (y0 < p.y0 - 0.01 || y1 > p.y1 + crown(d.top) + 0.01)) say(`“${l.line.text}” runs off the top or bottom`);
      }
      for (const s of p.symbols) if (Math.abs(s.x) > p.W / 2 + 0.01 || s.y < p.y0 - 0.01 || s.y > p.y1 + crown(d.top) + 0.01) say('a symbol has left the plate');
    }
    expect(bad).toEqual([]);
  });

  it.each([0, 1, 2, 3])('and is really carved (set %i)', (set) => {
    for (let seed = set * 14 + 1; seed <= set * 14 + 14; seed++) {
      const d = anyPlate(seed);
      const b = buildPlate(M, d, 'draft', testAssets);
      const p = planPlate(d, testAssets.font, (l) => testAssets.field(l.art));
      expect(openEdges(b), `plate ${seed} is watertight`).toBe(0);
      p.lines.forEach((l, i) => {
        const cs = section(M, l.glyphs.flatMap((g) => g.contours));
        const ink = (cs.toPolygons() as [number, number][][]).reduce((s, q) => s + areaOf(q), 0);
        cs.delete();
        const z = b.zones;
        let seen = 0;
        for (let o = i ? 1 : 0; o < z.b.length; o += 4) if (z.b[o] > 127) seen++;
        // strokes thinner than a draft's grid come and go, so only ask for half of them
        expect(seen * z.step ** 2, `plate ${seed}, “${l.line.text}” ${l.size.toFixed(1)} mm`).toBeGreaterThan(ink * 0.5 * (p.lines.length > 2 ? 0 : 1));
      });
    }
  });

  it('and one dragged off an older plate comes back', () => {
    const d = firstDesign();
    const lost = { ...d, lines: [{ ...d.lines[0], x: 17, y: 11 }] };
    expect(reviveDesign(JSON.parse(JSON.stringify(lost))).lines[0]).toMatchObject({ x: 0, y: 0 });
  });
});
