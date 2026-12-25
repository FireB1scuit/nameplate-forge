import { describe, expect, it } from 'vitest';
import { FONTS } from '../data/fonts';
import { testFont } from './testkit';
import { lineGlyphs, measureLine } from './text';

describe('every bundled font', () => {
  it.each(FONTS.map((f) => f.id))('%s can write names, numbers and accents', (id) => {
    const font = testFont(id)!;
    for (const text of ['Watch Captain Artemis', 'OFFICE FFI', 'Shas’o T’au 3rd', 'Brother-Sergeant 42']) {
      const m = measureLine(font, text);
      const drawn = lineGlyphs(font, m, 3, 0);
      expect(m.advanceUnits).toBeGreaterThan(0);
      expect(m.missing.filter((c) => /[A-Za-z0-9]/.test(c))).toEqual([]);
      expect(drawn.filter((g) => g.contours.length).length).toBeGreaterThan(text.length * 0.6);
      for (const g of drawn) for (const c of g.contours) for (const [x, y] of c) expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    }
  });
});
