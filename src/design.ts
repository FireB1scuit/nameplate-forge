import { gearInfo } from './art/gear';
import { BASES, INSET, usualHeight, type Base, type BaseShape } from './data/bases';
import { DEFAULT_FONT } from './data/fonts';

// The design document: everything needed to rebuild a nameplate. Sizes are millimetres.
// On the plate, x runs along the base's edge (0 = the middle) and y up its slope (0 = the table).

/** Where a symbol's artwork comes from. */
export type Art =
  | { kind: 'icon'; name: string } // game-icons.net
  | { kind: 'mark'; name: string } // simple shapes drawn for this app
  | { kind: 'chapter'; name: string } // faction and chapter badges
  | { kind: 'text'; text: string; font: string }
  | { kind: 'gear'; name: string } // a small sculpt, stored as a height map
  | { kind: 'model'; id: string; name: string; data: string; tall: number; thumb: string }
  | {
      kind: 'image';
      id: string;
      name: string;
      data: string;
      invert: boolean;
      threshold: number;
      depth: boolean;
    };

export type Relief = 'flat' | 'bevel' | 'round' | 'chisel' | 'outline' | 'depth';
export type BackShape = 'none' | 'circle' | 'ring' | 'shield' | 'square' | 'diamond' | 'hex';
/** Where a symbol is held: free of the ends, or keeping its distance from one or both of them. */
export type Hold = 'middle' | 'left' | 'right' | 'both';

export interface SymbolLayer {
  id: string;
  art: Art;
  hold: Hold;
  x: number; // from the middle; or, when held to an end, how far it has moved in from its place there
  y: number; // up from the plate's middle
  size: number;
  stretch: number; // width multiplier
  rotation: number; // degrees, clockwise
  flip: boolean;
  mirror: boolean; // held to both ends: the right one faces the other way
  relief: Relief;
  height: number; // negative = carved in; for sculpts, 1 = as deep as it was sculpted
  soft: number; // 0..1, how far a bevel or rounding reaches in
  weight: number; // thicken (+) or thin (-) the artwork, mm
  gap: number; // clear space kept around it, mm
  back: BackShape;
  backSize: number; // relative to the symbol
  backHeight: number;
  proud: boolean; // stands out past the plate's edge instead of being trimmed to it
  hidden: boolean;
}
export const isGear = (a: Art) => a.kind === 'gear' || a.kind === 'model';

export interface Line {
  id: string;
  text: string;
  font: string;
  caps: boolean;
  size: number; // height of a capital, mm
  spacing: number; // extra room between letters, mm
  align: 'left' | 'middle' | 'right';
  x: number; // moved from where it would sit by itself
  y: number;
  relief: Exclude<Relief, 'depth'>;
  height: number; // negative = engraved
  soft: number;
  weight: number;
  gap: number;
  through: boolean; // cut right through the plate
}

/** A raised or sunken field behind the name. */
export interface Field {
  shape: 'none' | 'bar' | 'round' | 'chamfer' | 'notch' | 'ribbon' | 'torn';
  wide: 'name' | 'full';
  padX: number;
  padY: number;
  height: number; // negative = sunken
  edge: number; // width of a raised line round it, 0 = none
}

export type Rule = 'none' | 'beside' | 'between' | 'diamond';

export type Profile = 'none' | 'flat' | 'bevel' | 'round' | 'stepped' | 'channel' | 'double' | 'rope' | 'chain';
export type EdgeCut = 'straight' | 'crenel' | 'teeth' | 'scallop';
export type Detail =
  | 'none' | 'rivets' | 'bolts' | 'spikes' | 'squares' | 'diamonds' | 'icon'
  | 'hazard' | 'chevrons' | 'meander' | 'runes' | 'notches' | 'beads' | 'wave';

/** A chain or rope is a shape of its own, so nothing else can decorate it. */
export const isCord = (p: Profile) => p === 'chain' || p === 'rope';

export interface Trim {
  profile: Profile;
  width: number;
  height: number;
  edge: EdgeCut; // the edge facing the name
  edgeSize: number;
  edgeDepth: number;
  detail: Detail;
  detailSize: number;
  detailGap: number; // spacing, centre to centre
  detailHeight: number; // negative = carved in
  detailArt: Art;
}

/** The plate's own outline along one long edge. */
export type Skyline =
  | 'straight' | 'arch' | 'gable' | 'step' | 'steps' | 'dome'
  | 'battlement' | 'spikes' | 'scallop' | 'wave' | 'torn';
export const CENTRED = new Set<Skyline>(['arch', 'gable', 'step', 'steps', 'dome']);

export interface Rim extends Trim {
  skyline: Skyline;
  rise: number; // how far the outline moves
  span: number; // share of the edge a centred shape takes up
  pitch: number; // length of one repeat
  block: boolean; // raised plate in the middle
  blockWidth: number;
  blockDrop: number; // how far it reaches past the rim, towards the name
  blockHeight: number;
}

export type EndShape =
  | 'square' | 'round' | 'chamfer' | 'notch' | 'scoop' | 'shoulder'
  | 'point' | 'swallow' | 'slant' | 'bracket' | 'tab' | 'fang' | 'gear' | 'wave' | 'torn' | 'scroll';
/** Shapes cut from the corners themselves; the others remake the whole end. */
export const CORNERED = new Set<EndShape>(['round', 'chamfer', 'notch', 'scoop', 'shoulder']);
export type Stud = 'none' | 'rivets' | 'bolts' | 'spikes' | 'squares' | 'diamonds' | 'icon';

export interface End extends Trim {
  shape: EndShape;
  cut: number;
  which: 'both' | 'top' | 'bottom';
  stud: Stud; // separate pieces, such as screws
  studAt: 'corners' | 'middle';
  studSize: number;
  studIn: number; // how far in from the corner
  studHeight: number;
  studArt: Art;
}

export type Pattern =
  | 'smooth' | 'studs' | 'spikes' | 'rivets' | 'icon'
  | 'hammered' | 'stone' | 'planks' | 'parchment' | 'pitted' | 'brushed'
  | 'scales' | 'feathers' | 'chainmail' | 'hex' | 'quilt' | 'plates' | 'weave' | 'ribs' | 'bands'
  | 'tread' | 'grille' | 'hazard' | 'checker'
  | 'circuit' | 'greeble' | 'glyphs' | 'runes' | 'cracks' | 'chitin' | 'sinew' | 'flow'
  | 'halved' | 'quartered' | 'pale' | 'bend' | 'saltire' | 'chevron';

export interface Surface {
  pattern: Pattern;
  size: number;
  height: number; // negative = carved in
  rotation: number;
  margin: number; // plain gap next to the rims
  art: Art;
  scratches: number;
  dents: number;
  bullets: number;
  chips: number;
  wearDepth: number;
  seed: number;
}

export interface Plate {
  fit: 'name' | 'fixed';
  width: number; // when fixed
  height: number;
  thickness: number;
  padding: number; // room either side of the name
  leading: number; // room between lines
  shrink: boolean; // make the letters smaller when they do not fit
  angle: number; // where round the base, degrees; 0 = front
  shift: number; // along the edge
  lift: number; // up the slope from the middle of the rim
  gap: number; // room for glue behind it
  blend: boolean; // thins out to nothing at its edges
  lip: boolean; // hooks over the top of the base
  lipDepth: number;
  lipHeight: number;
}

/** The areas that can be painted. */
export type Material = 'bone' | 'steel' | 'brass' | 'leather' | 'paper' | 'wax' | 'fur';
export const MATERIALS: Material[] = ['bone', 'steel', 'brass', 'leather', 'paper', 'wax', 'fur'];
export type Zone =
  | 'plate' | 'pattern' | 'top' | 'bottom' | 'ends' | 'detail'
  | 'field' | 'name' | 'sub' | 'symbol' | 'back' | 'rim' | 'ground'
  | Material;
export const ZONES: Zone[] = [
  'plate', 'pattern', 'top', 'bottom', 'ends', 'detail',
  'field', 'name', 'sub', 'symbol', 'back', 'rim', 'ground',
  ...MATERIALS,
];
export type Finish = 'matt' | 'satin' | 'gloss' | 'metal' | 'glow';
export interface Coat {
  c: string;
  f: Finish;
}
/** Preview colours. Prints have none. A zone set to another zone's name follows it. */
export type Paint = Record<Zone, Coat> & {
  /** zones that take their coat from another */
  follow: Partial<Record<Zone, Zone>>;
  wash: number; // 0..1 darker recesses
  edge: number; // 0..1 lighter edges
};

export interface Design {
  version: 4;
  preset: string; // what it was started from
  base: Base;
  plate: Plate;
  lines: Line[];
  field: Field;
  rule: Rule;
  surface: Surface;
  top: Rim;
  bottom: Rim;
  left: End;
  right: End;
  corners: 'joined' | 'rims' | 'ends'; // who owns the corners when rims meet ends
  symbols: SymbolLayer[];
  paint: Paint;
}

/** Whether two designs have the same shape, whatever their colours. */
export const sameShape = (a: Design, b: Design) =>
  (Object.keys(a) as (keyof Design)[]).every((k) => k === 'preset' || k === 'paint' || a[k] === b[k]);

export const icon = (name: string): Art => ({ kind: 'icon', name });
export const mark = (name: string): Art => ({ kind: 'mark', name });
export const badge = (name: string): Art => ({ kind: 'chapter', name });
export const gear = (name: string): Art => ({ kind: 'gear', name });

let counter = 0;
export const newId = () => `s${Date.now().toString(36)}${(counter++).toString(36)}`;

// ------------------------------------------------------------------ defaults

const PLAIN_TRIM: Trim = {
  profile: 'none', width: 0.5, height: 0.35,
  edge: 'straight', edgeSize: 1, edgeDepth: 0.25,
  detail: 'none', detailSize: 0.4, detailGap: 1.6, detailHeight: 0.2, detailArt: mark('diamond'),
};
export const PLAIN_RIM: Rim = {
  ...PLAIN_TRIM,
  skyline: 'straight', rise: 0.8, span: 0.4, pitch: 1.8,
  block: false, blockWidth: 4, blockDrop: 0.3, blockHeight: 0.3,
};
export const PLAIN_END: End = {
  ...PLAIN_TRIM,
  shape: 'square', cut: 0.8, which: 'both',
  stud: 'none', studAt: 'corners', studSize: 0.9, studIn: 0.8, studHeight: 0.3, studArt: mark('diamond'),
};
export const PLAIN_FIELD: Field = {
  shape: 'none', wide: 'name', padX: 0.9, padY: 0.35, height: 0.25, edge: 0,
};
export const PLAIN_SURFACE: Surface = {
  pattern: 'smooth', size: 1.4, height: 0.12, rotation: 0, margin: 0.1, art: mark('diamond'),
  scratches: 0, dents: 0, bullets: 0, chips: 0, wearDepth: 0.12, seed: 1,
};
export const PLAIN_PLATE: Plate = {
  fit: 'name', width: 40, height: 4.3, thickness: 0.8, padding: 1, leading: 0.55, shrink: true,
  angle: 0, shift: 0, lift: 0, gap: 0.1, blend: false, lip: false, lipDepth: 1.2, lipHeight: 0.6,
};

export function newLine(text: string, over: Partial<Line> = {}): Line {
  return {
    id: newId(), text, font: DEFAULT_FONT, caps: true, size: 2.6, spacing: 0.2, align: 'middle', x: 0, y: 0,
    relief: 'flat', height: 0.4, soft: 0.5, weight: 0.03, gap: 0.2, through: false, ...over,
  };
}
export function newSymbol(art: Art, over: Partial<SymbolLayer> = {}): SymbolLayer {
  return {
    id: newId(), art, hold: 'both', x: 0, y: 0, size: 2.8, stretch: 1, rotation: 0, flip: false, mirror: true,
    relief: 'flat', height: 0.4, soft: 0.35, weight: 0, gap: 0.2, back: 'none', backSize: 1.25, backHeight: 0.2,
    proud: false, hidden: false, ...(isGear(art) ? gearDefaults(art) : {}), ...over,
  };
}
/** A sculpt at a size its finest parts survive, laid fairly flat. */
export function gearDefaults(art: Art): Partial<SymbolLayer> {
  const g = art.kind === 'gear' ? gearInfo(art.name) : undefined;
  const tall = art.kind === 'model' ? art.tall * 4 : (g?.tall ?? 1);
  return {
    size: g ? Math.round(g.size * 0.85 * 10) / 10 : 4,
    height: Math.round(Math.min(1, Math.max(0.35, 1 / Math.max(tall, 0.3))) * 20) / 20,
    gap: 0.1,
    relief: 'depth',
  };
}

export function newBase(shape: BaseShape = 'round', size?: [number, number]): Base {
  const s = size ?? (shape === 'flat' ? [60, 10] : BASES[shape][Math.min(4, BASES[shape].length - 1)].size);
  return { shape, size: [...s], inset: INSET, height: usualHeight(s), sides: 6 };
}
/** How far it is up the slope of the base's edge, mm. */
export const slopeOf = (b: Base) => Math.hypot(b.inset / 2, b.height);

const coat = (c: string, f: Finish = 'satin'): Coat => ({ c, f });
export const PAINT: Paint = {
  plate: coat('#2b2f36', 'satin'), pattern: coat('#2b2f36'), top: coat('#b08a3e', 'metal'), bottom: coat('#b08a3e', 'metal'),
  ends: coat('#b08a3e', 'metal'), detail: coat('#c7cdd1', 'metal'), field: coat('#e4d7b4', 'matt'), name: coat('#d9b45b', 'metal'),
  sub: coat('#d9b45b', 'metal'), symbol: coat('#c7cdd1', 'metal'), back: coat('#7a1417'), rim: coat('#17191b'), ground: coat('#6e5b45', 'matt'),
  bone: coat('#ddd0ab'), steel: coat('#a3abb1', 'metal'), brass: coat('#c99a3e', 'metal'), leather: coat('#6b4328'),
  paper: coat('#e6d5a4', 'matt'), wax: coat('#a3181c', 'gloss'), fur: coat('#7f7a74', 'matt'),
  follow: { pattern: 'plate', bottom: 'top', ends: 'top', sub: 'name' },
  wash: 0.55, edge: 0.35,
};
/** The coat a zone ends up with, after following. */
export function coatOf(p: Paint, z: Zone): Coat {
  const to = p.follow[z];
  return to && to !== z ? p[p.follow[to] ? (p.follow[to] as Zone) : to] : p[z];
}

export function newDesign(): Design {
  return {
    version: 4, preset: 'Blank',
    base: newBase('round', [40, 40]), plate: { ...PLAIN_PLATE },
    lines: [newLine('Your name'), newLine('', { size: 1.5, height: 0.3 })],
    field: { ...PLAIN_FIELD }, rule: 'none', surface: { ...PLAIN_SURFACE },
    top: { ...PLAIN_RIM }, bottom: { ...PLAIN_RIM }, left: { ...PLAIN_END }, right: { ...PLAIN_END },
    corners: 'joined', symbols: [], paint: PAINT,
  };
}

/** Good starting sizes for a surface pattern. */
export function patternDefaults(p: Pattern): Pick<Surface, 'size' | 'height'> {
  const own: Partial<Record<Pattern, [number, number]>> = {
    studs: [1.1, 0.25], spikes: [1.2, 0.35], rivets: [1.2, 0.2], icon: [1.6, 0.2],
    hammered: [0.9, 0.1], stone: [1, 0.12], planks: [1.4, 0.12], parchment: [1.6, 0.08], pitted: [0.8, 0.1], brushed: [0.5, 0.06],
    chainmail: [1, 0.2], hex: [1.1, 0.14], weave: [0.9, 0.16], tread: [1.2, 0.18], grille: [0.9, 0.2],
    circuit: [0.9, 0.13], greeble: [1.6, 0.2], glyphs: [1.3, 0.13], runes: [1.1, 0.13], cracks: [1.5, 0.14],
    chitin: [1.7, 0.24], sinew: [1.2, 0.2], flow: [1.5, 0.12], feathers: [1.2, 0.18], scales: [1.1, 0.18], pale: [6, 0.1], bend: [2, 0.1], saltire: [1.2, 0.1], chevron: [1.4, 0.1],
  };
  const [size, height] = own[p] ?? [1.2, 0.14];
  return { size, height };
}

const BANDS = new Set<Detail>(['hazard', 'chevrons', 'meander', 'runes', 'notches', 'wave']);
/** Good starting sizes for a trim's decoration: single pieces, or a band of pattern. */
export function detailDefaults(d: Detail, width: number): Pick<Trim, 'detailSize' | 'detailGap' | 'detailHeight'> {
  const r = (n: number) => Math.round(n * 100) / 100;
  if (BANDS.has(d)) return { detailSize: r(Math.max(0.5, width * 0.95)), detailGap: 1.6, detailHeight: 0.14 };
  return {
    detailSize: r(Math.min(width * 0.9, Math.max(0.35, width * 0.75))),
    detailGap: d === 'beads' ? r(Math.max(0.5, width)) : r(Math.max(1.2, width * 3)),
    detailHeight: 0.2,
  };
}

/** Only the fields every trim has, for copying one to another. */
export const trimOf = ({ profile, width, height, edge, edgeSize, edgeDepth, detail, detailSize, detailGap, detailHeight, detailArt }: Trim): Trim =>
  ({ profile, width, height, edge, edgeSize, edgeDepth, detail, detailSize, detailGap, detailHeight, detailArt });

/** Key under which an artwork's prepared mask is kept. */
export function artKey(a: Art): string {
  switch (a.kind) {
    case 'model': return `model:${a.id}`;
    case 'image': return `image:${a.id}:${a.invert}:${a.threshold}:${a.depth}`;
    case 'text': return `text:${a.font}:${a.text}`;
    default: return `${a.kind}:${a.name}`;
  }
}

/** Every artwork a design needs before it can be built. */
export function artsIn(d: Design): Art[] {
  const out = d.symbols.filter((s) => !s.hidden).map((s) => s.art);
  if (d.surface.pattern === 'icon') out.push(d.surface.art);
  for (const t of [d.top, d.bottom, d.left, d.right]) if (t.profile !== 'none' && !isCord(t.profile) && t.detail === 'icon') out.push(t.detailArt);
  for (const t of [d.left, d.right]) if (t.stud === 'icon') out.push(t.studArt);
  return out;
}
export const fontsIn = (d: Design) => [...new Set(d.lines.filter((l) => l.text.trim()).map((l) => l.font))];

/** Something to call the file. */
export const titleOf = (d: Design) => d.lines.find((l) => l.text.trim())?.text.trim() || 'Nameplate';

// ------------------------------------------------------------------ reading designs from elsewhere

/** Take only known fields, and only when they have the right type. */
function fill<T extends object>(def: T, got: unknown): T {
  const out = { ...def } as Record<string, unknown>;
  const g = (got && typeof got === 'object' ? got : {}) as Record<string, unknown>;
  for (const k of Object.keys(out)) {
    const v = g[k];
    if (typeof v === typeof out[k] && v !== null && Array.isArray(v) === Array.isArray(out[k]) && (typeof v !== 'number' || (Number.isFinite(v) && Math.abs(v) < 1000))) out[k] = v;
  }
  return out as T;
}
const ART_KINDS = ['icon', 'mark', 'chapter', 'text', 'gear', 'model', 'image'];
const goodArt = (a: unknown): a is Art => {
  const x = a as Art | null;
  return !!x && ART_KINDS.includes(x.kind) && (x.kind !== 'gear' || !!gearInfo(x.name));
};
const withArt = <T extends object>(t: T, keys: (keyof T)[], def: T): T => {
  const out = { ...t };
  for (const k of keys) if (!goodArt(out[k])) out[k] = def[k];
  return out;
};

/** Accept a design from a file or link, filling in anything missing. */
export function reviveDesign(raw: unknown): Design {
  const r = raw as Partial<Design> | null;
  if (!r || typeof r !== 'object' || r.version !== 4 || !r.base || !Array.isArray(r.lines)) throw new Error('That does not look like a Nameplate Forge design.');
  const d = newDesign();
  const base = fill(d.base, r.base);
  if (!(base.shape in BASES)) base.shape = 'round';
  const size = (Array.isArray(base.size) ? base.size : []).map((n) => (Number.isFinite(n) ? Math.min(400, Math.max(5, n)) : 40));
  base.size = [size[0] ?? 40, size[1] ?? size[0] ?? 40];
  base.height = Math.min(60, Math.max(1, base.height));
  base.inset = Math.min(base.inset, Math.min(...base.size) - 2);
  base.sides = Math.round(Math.min(12, Math.max(3, base.sides)));
  const plate = fill(d.plate, r.plate);
  plate.height = Math.min(60, Math.max(1.5, plate.height));
  plate.thickness = Math.min(6, Math.max(0.4, plate.thickness));
  plate.width = Math.min(500, Math.max(4, plate.width));
  const rim = (x: unknown) => withArt(fill(PLAIN_RIM, x), ['detailArt'], PLAIN_RIM);
  const end = (x: unknown) => withArt(fill(PLAIN_END, x), ['detailArt', 'studArt'], PLAIN_END);
  const paint: Paint = { ...PAINT, follow: {} };
  const p = (r.paint ?? PAINT) as Partial<Paint>;
  for (const z of ZONES) {
    const c = p[z];
    if (c && /^#[0-9a-f]{6}$/i.test(c.c) && ['matt', 'satin', 'gloss', 'metal', 'glow'].includes(c.f)) paint[z] = { c: c.c, f: c.f };
    const f = p.follow?.[z];
    if (f && ZONES.includes(f) && f !== z) paint.follow[z] = f;
  }
  for (const k of ['wash', 'edge'] as const) if (typeof p[k] === 'number') paint[k] = Math.min(1, Math.max(0, p[k]));
  const lines = r.lines.slice(0, 6).map((l) => {
    const x = fill(newLine(''), l);
    // plates saved before names were kept on the plate may have lost theirs over the edge
    const lost = Math.abs(x.y) >= plate.height;
    return { ...x, ...(lost ? { x: 0, y: 0 } : {}), id: newId(), text: x.text.slice(0, 80), size: Math.min(30, Math.max(0.5, x.size)) };
  });
  return {
    version: 4,
    preset: typeof r.preset === 'string' ? r.preset.slice(0, 60) : '',
    base, plate,
    lines: lines.length ? lines : d.lines,
    field: fill(PLAIN_FIELD, r.field),
    rule: (['none', 'beside', 'between', 'diamond'] as Rule[]).find((x) => x === r.rule) ?? 'none',
    surface: withArt(fill(PLAIN_SURFACE, r.surface), ['art'], PLAIN_SURFACE),
    top: rim(r.top), bottom: rim(r.bottom), left: end(r.left), right: end(r.right),
    corners: (['joined', 'rims', 'ends'] as const).find((x) => x === r.corners) ?? 'joined',
    symbols: (Array.isArray(r.symbols) ? r.symbols : []).filter((s) => goodArt(s?.art)).slice(0, 40).map((s) => ({ ...fill(newSymbol(s.art), s), id: newId() })),
    paint,
  };
}
