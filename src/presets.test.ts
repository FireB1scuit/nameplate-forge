import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { artsIn, newDesign, newLine, reviveDesign, type Art } from './design';
import { ARMIES, armyArt } from './art/armies';
import { GEAR } from './art/gear';
import { SHELVES, BADGE_SHELVES } from './art/library';
import { MARKS } from './art/marks';
import { FONTS } from './data/fonts';
import { BLANK, PRESETS, firstDesign, presetId } from './presets';
import { rollPlate } from './random';
import { readLink } from './storage';
import { compressToEncodedURIComponent } from 'lz-string';

const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
const badges = { ...json('src/art/factions.json'), ...json('src/art/chapters.json') } as Record<string, [string, string][]>;
const names = new Set(Object.values(badges).flatMap((l) => l.map(([n]) => n)));
const icons = new Set(Object.keys(json('node_modules/@iconify-json/game-icons/icons.json').icons));
const known = (a: Art) =>
  a.kind === 'chapter' ? names.has(a.name) : a.kind === 'icon' ? icons.has(a.name) : a.kind === 'mark' ? a.name in MARKS : a.kind === 'gear' ? GEAR.some((g) => g.name === a.name) : true;

describe('presets', () => {
  const mine = { ...newDesign(), lines: [newLine('Brother Tarn'), newLine('Third squad')] };
  it.each(PRESETS.map((p) => [p.name, p] as const))('%s', (_, p) => {
    const d = p.apply(mine);
    expect(d.lines.map((l) => l.text)).toEqual(['Brother Tarn', 'Third squad']);
    expect(d.base).toEqual(mine.base);
    expect(artsIn(d).filter((a) => !known(a))).toEqual([]);
    for (const l of d.lines) expect(FONTS.map((f) => f.id)).toContain(l.font);
    // nothing is lost when it is shared
    const back = readLink('#plate=' + compressToEncodedURIComponent(JSON.stringify(d)))!;
    const plain = (x: typeof d) => ({ ...x, lines: x.lines.map((l) => ({ ...l, id: '' })), symbols: x.symbols.map((s) => ({ ...s, id: '' })) });
    expect(plain(back)).toEqual(plain(d));
  });
  it('have names of their own', () => expect(new Set(PRESETS.map((p) => presetId(p.name))).size).toBe(PRESETS.length));
  it('include a blank one and an opening design', () => {
    expect(BLANK.apply(mine).symbols).toEqual([]);
    expect(firstDesign().preset).toBe('Deathwatch');
  });
  it('mix into random plates that keep the wording', () => {
    let n = 7;
    const rng = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 200; i++) {
      const d = rollPlate(mine, rng, { symbols: false, fonts: false });
      expect(d.lines[0].text).toBe('Brother Tarn');
      expect(artsIn(d).every(known)).toBe(true);
    }
  });
});

describe('the symbol library', () => {
  it('only lists symbols that exist', () => expect(SHELVES.flatMap((s) => s.icons).filter((n) => !icons.has(n))).toEqual([]));
  it('knows every symbol listed for an army', () => expect(ARMIES.flatMap(([, l]) => l.flatMap(([, a]) => armyArt(a))).filter((a) => !known(a))).toEqual([]));
  it('puts every badge on a shelf', () => expect(BADGE_SHELVES.flatMap(([, g]) => g).sort()).toEqual(Object.keys(badges).sort()));
});

describe('reading designs', () => {
  it('refuses anything else', () => {
    expect(() => reviveDesign(null)).toThrow();
    expect(() => reviveDesign({ version: 3 })).toThrow();
    expect(readLink('#other')).toBeNull();
  });
  it('fills in what is missing and drops what is wrong', () => {
    const d = reviveDesign({ version: 4, base: { shape: 'blob', size: ['x'], height: 1e9 }, lines: [{ text: 5, size: -3 }], plate: { height: 'tall' }, symbols: [{ art: { kind: 'nope' } }], paint: { plate: { c: 'red', f: 'matt' } } });
    expect(d.base.shape).toBe('round');
    expect(d.base.size).toEqual([40, 40]);
    expect(d.lines[0].size).toBeGreaterThan(0);
    expect(d.symbols).toEqual([]);
    expect(d.paint.plate.c).toMatch(/^#/);
  });
});
