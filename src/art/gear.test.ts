import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MATERIALS } from '../design';
import { MASK_N } from '../geometry/relief';
import { GEAR, THEMES, findGear, gearGroups } from './gear';
import { packGear, unpackGear } from './gearfile';

const file = (name: string) => `src/assets/gear/${name}.bin`;

describe('sculpts', () => {
  it('has hundreds, each with its own name, label and file', () => {
    expect(GEAR.length).toBeGreaterThan(350);
    expect(new Set(GEAR.map((g) => g.name)).size).toBe(GEAR.length);
    expect(new Set(GEAR.map((g) => g.label.toLowerCase())).size).toBe(GEAR.length);
    expect(GEAR.filter((g) => !existsSync(file(g.name)))).toEqual([]);
    const known = new Set(GEAR.map((g) => `${g.name}.bin`));
    expect(readdirSync('src/assets/gear').filter((f) => !known.has(f))).toEqual([]);
  });

  it('keeps each shelf together, so the pictures and the names stay in step', () => {
    expect(gearGroups().flatMap(([, l]) => l)).toEqual(GEAR);
    expect(gearGroups().every(([, l]) => l.length >= 5)).toBe(true);
  });

  it('reads every file as a solid shape made of known materials', async () => {
    const bad: string[] = [];
    // four at a time keeps this quick without filling the memory
    const work = [...GEAR];
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let g = work.pop(); g; g = work.pop()) {
        const m = await unpackGear(readFileSync(file(g.name)) as unknown as BlobPart);
        const made = new Set<number>();
        let on = 0;
        let top = 0;
        let edge = 0;
        for (let i = 0; i < MASK_N * MASK_N; i++) {
          if (m.alpha[i] < 128) continue;
          on++;
          made.add(m.mat![i]);
          top = Math.max(top, m.height![i]);
          if (i % MASK_N < 2 || i % MASK_N > MASK_N - 3) edge++;
        }
        if (on < 6000 || top < 0.9 || edge || [...made].some((k) => k < 1 || k > MATERIALS.length)) bad.push(`${g.name}: ${on} on, ${top.toFixed(2)} tall, ${edge} at the edge, made of ${[...made]}`);
      }
    }));
    expect(bad).toEqual([]);
  }, 60000);

  it('packs an imported model without losing its height or its material', async () => {
    const n = MASK_N;
    const h = new Float32Array(n * n);
    const on = new Uint8Array(n * n);
    for (let y = 100; y < 400; y++) for (let x = 100; x < 400; x++) { on[y * n + x] = 1; h[y * n + x] = (x - 100) / 300; }
    const m = await unpackGear(Uint8Array.from(atob(await packGear(h, on, 11)), (c) => c.charCodeAt(0)));
    for (const x of [120, 250, 380]) {
      expect(m.height![250 * n + x]).toBeCloseTo((x - 100) / 300, 1);
      expect(m.mat![250 * n + x]).toBe(11);
    }
    expect(m.alpha[250 * n + 50]).toBe(0);
  });
});

describe('searching sculpts', () => {
  it('only gives themes to sculpts that exist', () => {
    const names = new Set(GEAR.map((g) => g.name));
    expect(THEMES.flatMap(([, l]) => l.split(' ')).filter((n) => !names.has(n))).toEqual([]);
  });
  it.each([['viking', 'longship'], ['star wars', 'energy-sword'], ['samurai', 'katana'], ['egypt', 'pharaoh'], ['dragon', 'dragon'], ['d20', 'd20'], ['christmas', 'santa-hat'], ['skull', 'skull'], ['blank shield', 'shield-blank'], ['tank', 'tank']])('%s finds %s', (q, name) => {
    expect(findGear(q).map((g) => g.name)).toContain(name);
  });
  it('finds nothing for nonsense', () => expect(findGear('zzqx')).toEqual([]));
});
