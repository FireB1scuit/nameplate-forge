// Works out how big the plate is and where everything on it goes, before any 3D.
import { slopeOf, type Design, type End, type Line, type Rim, type SymbolLayer } from '../design';
import type { Vec2 } from './conemap';
import { PlateSurface } from './basemap';
import { bite, crown, endRoom, outlineOf, pinchOf, type Outline } from './outline';
import { ART_PX, type ArtField } from './relief';
import { lineGlyphs, measureLine, type LoadedFont } from './text';

export interface PlacedLine {
  line: Line;
  index: number;
  /** each letter's outlines, in plate coordinates */
  glyphs: { char: string; contours: Vec2[][] }[];
  box: [number, number, number, number];
  size: number;
  /** how far it was really moved from its own place */
  moved: Vec2;
}
export interface PlacedSymbol {
  layer: SymbolLayer;
  x: number;
  y: number;
  flip: boolean;
  rotation: number;
  /** how far it was really moved from its own place */
  moved: Vec2;
  /** -1 left copy, 1 right copy, 0 free */
  side: -1 | 0 | 1;
}
export interface Plan {
  surf: PlateSurface;
  W: number;
  y0: number;
  y1: number;
  outline: Outline;
  /** where the name may go */
  area: [number, number, number, number];
  lines: PlacedLine[];
  symbols: PlacedSymbol[];
  /** how much the letters were shrunk to fit, 1 = not at all */
  k: number;
  /** the plate height that would give the letters their full size */
  roomy: number;
  warnings: Warning[];
}
export interface Warning {
  code: 'small' | 'long' | 'tall' | 'glyphs' | 'thin' | 'wide' | 'carve' | 'islands' | 'loose' | 'symbol';
  text: string;
}
/** What the page needs to know about a plan. */
export interface PlanInfo {
  W: number;
  y0: number;
  y1: number;
  k: number;
  roomy: number;
  degrees: number;
  area: Plan['area'];
  /** how far it is really slid along the edge */
  shift: number;
  lines: { id: string; box: PlacedLine['box']; size: number; moved: Vec2 }[];
  symbols: { id: string; x: number; y: number; moved: Vec2; rotation: number; side: -1 | 0 | 1; w: number; h: number }[];
}

const rimDepth = (r: Rim) => (r.profile === 'none' ? 0 : r.width + (r.edge === 'straight' ? 0 : r.edgeDepth)) + bite(r);
export const endDepth = (e: End, h: number) => {
  const trim = e.profile === 'none' ? 0 : e.width + (e.edge === 'straight' ? 0 : e.edgeDepth);
  // a scroll's roll is its trim, so the two are not added up
  const shape = e.shape === 'scroll' && trim ? 0 : endRoom(e, h);
  const stud = e.stud === 'none' ? 0 : e.studIn + e.studSize / 2;
  return Math.max(shape + trim, stud);
};

/** Half the width and height of a symbol as it lies, backing included. */
export function halfSize(l: SymbolLayer, f: ArtField | undefined): Vec2 {
  const mm = l.size / ART_PX;
  const w = (f ? f.halfW * mm : l.size / 2) * l.stretch + Math.max(0, l.weight);
  const h = (f ? f.halfH * mm : l.size / 2) + Math.max(0, l.weight);
  const r = (l.rotation * Math.PI) / 180;
  const c = Math.abs(Math.cos(r));
  const s = Math.abs(Math.sin(r));
  const b = l.back === 'none' ? 0 : (l.size / 2) * l.backSize;
  return [Math.max(w * c + h * s, b), Math.max(w * s + h * c, b)];
}

/** Moves something by the amount asked for, but never past the plate's edges, so it can't be lost.
 * Anything already past them on its own account may stay there. */
const clamp = (v: number, lo: number, hi: number) => Math.max(Math.min(lo, hi), Math.min(Math.max(lo, hi), v));
const nudge = (at: number, by: number, lo: number, hi: number) => Math.max(Math.min(lo, hi, at), Math.min(Math.max(lo, hi, at), at + by));

export function planPlate(d: Design, fonts: (id: string) => LoadedFont | undefined, fields: (l: SymbolLayer) => ArtField | undefined): Plan {
  const { plate } = d;
  const warnings: Warning[] = [];
  const flat = d.base.shape === 'flat';
  const h = plate.height;
  const slope = flat ? h : slopeOf(d.base);
  // never below the table: a plate taller than the base's edge stands up above it instead
  const y0 = flat ? 0 : Math.max(0, slope / 2 + plate.lift - h / 2);
  const y1 = y0 + h;
  const surf = new PlateSurface(d, y0, y1);
  const pinch = pinchOf(d, h);

  // ---- letters at full size, each measured by its ink rather than its spacing
  const tidy = (l: Line) => (l.caps ? l.text.toUpperCase() : l.text).trim();
  for (const l of d.lines) if (tidy(l) && !fonts(l.font)) warnings.push({ code: 'glyphs', text: `The font for “${l.text}” could not be loaded, so it is missing from the plate. Pick another under Fonts.` });
  const raw = d.lines
    .map((line, index) => ({ line, index, text: tidy(line), font: fonts(line.font) }))
    .filter((x) => x.text && x.font)
    .map(({ line, index, text, font }) => {
      const m = measureLine(font!, text);
      if (m.missing.length) warnings.push({ code: 'glyphs', text: `This font has no ${[...new Set(m.missing)].join(' ')}. Pick another font for “${line.text}”.` });
      const chars = [...text];
      const glyphs = lineGlyphs(font!, m, line.size, line.spacing).map((g) => ({ char: chars[g.index] ?? '?', contours: g.contours }));
      const box: [number, number, number, number] = [Infinity, 0, -Infinity, line.size];
      for (const g of glyphs)
        for (const c of g.contours)
          for (const [x, y] of c) {
            box[0] = Math.min(box[0], x);
            box[1] = Math.min(box[1], y);
            box[2] = Math.max(box[2], x);
            box[3] = Math.max(box[3], y);
          }
      const grow = Math.max(0, line.weight);
      if (glyphs.length) for (const i of [0, 1, 2, 3]) box[i] += i < 2 ? -grow : grow;
      return { line, index, glyphs, box, w: Math.max(0, box[2] - box[0]), h: box[3] - box[1] };
    })
    .filter((x) => x.glyphs.length);

  // ---- room the ends and rims need
  const held = d.symbols.filter((s) => !s.hidden && s.hold !== 'middle');
  const halves = new Map(d.symbols.map((s) => [s.id, halfSize(s, fields(s))]));
  const inner = { left: endDepth(d.left, h - 2 * pinch), right: endDepth(d.right, h - 2 * pinch) };
  const HUG = 0.3;
  const reserve = (side: 'left' | 'right') => {
    const wide = held.filter((s) => s.hold === side || s.hold === 'both').map((s) => {
      const hw = halves.get(s.id)![0];
      return 2 * hw + HUG + Math.max(0, Math.min(s.x, hw)); // moved in a little, it takes the name along; further, it lies over it
    });
    return inner[side] + Math.max(0, ...wide) + plate.padding;
  };
  const padF = d.field.shape === 'none' ? 0 : d.field.padX;
  const resL = reserve('left') + (d.field.wide === 'name' ? padF : 0);
  const resR = reserve('right') + (d.field.wide === 'name' ? padF : 0);
  const clear = 0.12;
  const yLow = y0 + pinch + rimDepth(d.bottom) + clear;
  const yHigh = y1 - pinch - rimDepth(d.top) - clear;

  // ---- the plate's width
  const { map, mid } = surf;
  const longest = map.maxArc(Math.max(y1, mid));
  const cap = plate.fit === 'fixed' || map.kind === 'plane' ? longest : Math.min(longest, map.arcForDeg(200, mid));
  const textW = Math.max(0, ...raw.map((x) => x.w));
  const gaps = Math.max(0, raw.length - 1) * (plate.leading + (d.rule === 'between' ? 0.35 : 0));
  const textH = raw.reduce((s, x) => s + x.h, 0);
  const roomH = Math.max(0.3, yHigh - yLow - gaps - (d.field.shape === 'none' ? 0 : 2 * Math.max(0, d.field.padY)));
  let k = plate.shrink && raw.length ? Math.min(1, roomH / textH) : 1;
  const least = Math.max(resL + resR + 0.5, h * 0.8);
  let W = plate.fit === 'fixed' ? plate.width : Math.max(least, resL + resR + textW * k);
  if (W > cap) {
    if (plate.fit === 'fixed') warnings.push({ code: 'wide', text: `This base has room for a plate up to ${cap.toFixed(0)} mm wide, so it was trimmed.` });
    W = cap;
  }
  const roomW = Math.max(0.5, W - resL - resR);
  if (plate.shrink) k = Math.min(k, roomW / Math.max(textW, 0.01));
  if (raw.length) {
    if (textW * k > roomW + 0.01) warnings.push({ code: 'long', text: 'The name is too long for this plate. Shorten it, or make the plate wider.' });
    if (textH * k > roomH + 0.01) warnings.push({ code: 'tall', text: 'The letters are taller than the space between the rims. Make the plate taller or the letters smaller.' });
  }

  // on a flat side there is only so far to slide before the plate hangs off the corner
  if (map.kind === 'plane') {
    const slack = Math.max(0, (longest - W) / 2);
    surf.shift = Math.max(-slack, Math.min(slack, plate.shift));
  }

  // ---- place the lines, stacked in the middle of what is left
  const area: Plan['area'] = [-W / 2 + resL, yLow, W / 2 - resR, yHigh];
  const midX = (area[0] + area[2]) / 2;
  let y = (yLow + yHigh) / 2 + (textH * k + gaps) / 2;
  const lines = raw.map((r): PlacedLine => {
    const w = r.w * k;
    const slack = Math.max(0, (area[2] - area[0] - w) / 2);
    const cx0 = midX + (r.line.align === 'left' ? -slack : r.line.align === 'right' ? slack : 0);
    const cx = clamp(cx0 + r.line.x, w / 2 - W / 2, W / 2 - w / 2);
    const top = nudge(y, r.line.y, y0 + pinch + r.h * k, y1 - pinch + crown(d.top));
    const moved: Vec2 = [cx - cx0, top - y];
    y -= r.h * k + plate.leading + (d.rule === 'between' ? 0.35 : 0);
    const dx = cx - ((r.box[0] + r.box[2]) / 2) * k;
    const dy = top - r.box[3] * k;
    const put = ([a, b]: Vec2): Vec2 => [a * k + dx, b * k + dy];
    const size = r.line.size * k;
    if (size < 1.2) warnings.push({ code: 'small', text: `“${r.line.text}” is only ${size.toFixed(1)} mm tall. It will be hard to read once printed.` });
    return {
      line: r.line, index: r.index, size, moved,
      glyphs: r.glyphs.map((g) => ({ char: g.char, contours: g.contours.map((c) => c.map(put)) })),
      box: [cx - w / 2, top - r.h * k, cx + w / 2, top],
    };
  });

  // ---- symbols
  const midY = (yLow + yHigh) / 2;
  const symbols = d.symbols.flatMap((layer): PlacedSymbol[] => {
    if (layer.hidden) return [];
    const hw = halves.get(layer.id)![0];
    const at = (side: -1 | 0 | 1): PlacedSymbol => {
      const other = side === 1 && layer.hold === 'both' && layer.mirror;
      const home = side === 0 ? 0 : side * (W / 2 - inner[side < 0 ? 'left' : 'right'] - HUG - hw);
      const x = clamp(home + (side === 0 ? layer.x : -side * layer.x), -W / 2, W / 2);
      const y = nudge(midY, layer.y, y0, y1 + crown(d.top));
      return { layer, x, y, moved: [side === 0 ? x : side * (home - x), y - midY], flip: other ? !layer.flip : layer.flip, rotation: other ? -layer.rotation : layer.rotation, side };
    };
    if (layer.hold === 'middle') return [at(0)];
    if (layer.hold === 'left') return [at(-1)];
    if (layer.hold === 'right') return [at(1)];
    return [at(-1), at(1)];
  });

  return { surf, W, y0, y1, outline: outlineOf(d, W, y0, y1), area, lines, symbols, k, roomy: h + Math.max(0, textH - roomH), warnings };
}

export function planInfo(p: Plan, fields: (l: SymbolLayer) => ArtField | undefined): PlanInfo {
  return {
    W: p.W, y0: p.y0, y1: p.y1, k: p.k, roomy: p.roomy, area: p.area,
    degrees: p.surf.map.kind === 'plane' ? 0 : p.surf.map.arcToDeg(p.W, p.surf.mid),
    shift: p.surf.shift,
    lines: p.lines.map((l) => ({ id: l.line.id, box: l.box, size: l.size, moved: l.moved })),
    symbols: p.symbols.map((s) => {
      const f = fields(s.layer);
      const mm = s.layer.size / ART_PX;
      return {
        id: s.layer.id, x: s.x, y: s.y, moved: s.moved, rotation: s.rotation, side: s.side,
        w: (f ? f.halfW * mm : s.layer.size / 2) * s.layer.stretch, h: f ? f.halfH * mm : s.layer.size / 2,
      };
    }),
  };
}
/** The highest a plan reaches. */
export const topOf = (d: Design, p: Plan) => p.y1 + crown(d.top);
