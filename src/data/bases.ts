/**
 * Bases a nameplate can sit on. Every number can be changed in the app; the presets only fill in
 * common sizes. Slope and height are typical values, not caliper measurements.
 */
export type BaseShape = 'round' | 'oval' | 'square' | 'rect' | 'polygon' | 'flat';

export interface Base {
  shape: BaseShape;
  /** width and depth at the table, mm (round, square and polygon use the first; polygon = across flats) */
  size: [number, number];
  /** how much narrower the top is than the bottom, mm; 0 = straight sides */
  inset: number;
  height: number;
  /** number of sides, for polygons */
  sides: number;
}

export interface BasePreset {
  label: string;
  size: [number, number];
  note?: string;
}

export const INSET = 3.4;
const round = (...d: (number | [number, string])[]): BasePreset[] =>
  d.map((x) => {
    const [n, note] = typeof x === 'number' ? [x, undefined] : x;
    return { label: String(n), size: [n, n], note };
  });
const pair = (...d: [number, number][]): BasePreset[] =>
  d.map((size) => ({ label: `${size[0]} × ${size[1]}`, size }));

export const BASES: Record<BaseShape, BasePreset[]> = {
  round: round(25, [27, 'Legion'], 28.5, 30, 32, 35, 40, 50, 60, 65, 70, 80, 90, 100, 130, 160),
  oval: pair([60, 35], [75, 42], [90, 52], [105, 70], [120, 92], [150, 95], [170, 105]),
  square: round(20, 25, 30, 40, 50, 60, 100),
  rect: pair([50, 25], [60, 30], [75, 50], [100, 50], [100, 60], [150, 100]),
  polygon: round(25, 32, 38, 50, 75),
  flat: [],
};

export const SHAPES: [BaseShape, string][] = [
  ['round', 'Round'],
  ['oval', 'Oval'],
  ['square', 'Square'],
  ['rect', 'Rectangle'],
  ['polygon', 'Hex and more'],
  ['flat', 'No base'],
];

/** Usual rim height for a base this big, mm. */
export const usualHeight = (size: [number, number]) => (Math.max(...size) <= 65 ? 4 : 5);

export const baseLabel = (b: Base) => {
  const s = (n: number) => String(Math.round(n * 10) / 10);
  if (b.shape === 'flat') return 'Flat plaque';
  if (b.shape === 'oval' || b.shape === 'rect')
    return `${s(b.size[0])} × ${s(b.size[1])} mm ${b.shape === 'oval' ? 'oval' : 'rectangle'}`;
  return `${s(b.size[0])} mm ${b.shape === 'polygon' ? `${b.sides}-sided` : b.shape}`;
};
