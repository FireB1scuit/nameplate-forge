// Ready-made looks. Each one only sets fields anyone can change afterwards; the wording and the
// base you are working on are always kept.
import {
  PAINT, PLAIN_END, PLAIN_FIELD, PLAIN_PLATE, PLAIN_RIM, PLAIN_SURFACE, ZONES,
  badge, icon, mark, newDesign, newLine, newSymbol, gear, patternDefaults, slopeOf,
  type Art, type Coat, type Design, type End, type Field, type Finish, type Line, type Paint, type Plate, type Rim, type Surface, type SymbolLayer, type Trim, type Zone,
} from './design';
import { detailDefaults } from './geometry/ornaments';

type Parts = {
  font?: string;
  sub?: string;
  main?: Partial<Line>;
  small?: Partial<Line>;
  trim?: Partial<Trim>; // every edge
  rims?: Partial<Rim>;
  top?: Partial<Rim>;
  bottom?: Partial<Rim>;
  ends?: Partial<End>;
  left?: Partial<End>;
  right?: Partial<End>;
  corners?: Design['corners'];
  field?: Partial<Field>;
  rule?: Design['rule'];
  surface?: Partial<Surface>;
  plate?: Partial<Plate>;
  symbols?: [Art, Partial<SymbolLayer>?][];
};
/** Colours by zone. A trailing * means metal, ! gloss, . matt, ~ glowing. */
type Colours = Partial<Record<Zone | 'trim', string>> & { wash?: number; edge?: number };

export interface Preset {
  name: string;
  group: string;
  /** wording for its picture */
  sample: string;
  apply: (d: Design) => Design;
  paint: Paint;
}

const FIN: Record<string, Finish> = { '*': 'metal', '!': 'gloss', '.': 'matt', '~': 'glow' };
const coat = (s: string): Coat => ({ c: s.slice(0, 7), f: FIN[s[7]] ?? 'satin' });
export function paintOf(c: Colours): Paint {
  const p: Paint = { ...PAINT, follow: { pattern: 'plate', bottom: 'top', ends: 'top', sub: 'name', field: 'plate', back: 'top' }, wash: c.wash ?? 0.55, edge: c.edge ?? 0.3 };
  const set = { ...c, ...(c.trim ? { top: c.trim } : {}) } as Record<string, string>;
  for (const z of ZONES)
    if (typeof set[z] === 'string') {
      p[z] = coat(set[z]);
      delete p.follow[z];
    }
  return p;
}

/** One preset laid over another, part by part. */
function over(a: Parts, b: Parts): Parts {
  const out: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = v && typeof v === 'object' && !Array.isArray(v) ? { ...(out[k] as object), ...v } : v;
  return out as Parts;
}

function build(name: string, p: Parts, paint: Paint, d: Design): Design {
  // a decoration comes with sizes that suit its trim, which is widened if it is too narrow for it
  const trim = (t: Partial<Trim>, at: 'rim' | 'end'): Partial<Trim> => {
    if (!t.detail || t.detail === 'none') return t;
    const q = detailDefaults(t.detail, t.width ?? 0.5, at);
    return { ...q, ...t, width: q.width };
  };
  const rim = (own?: Partial<Rim>): Rim => ({ ...PLAIN_RIM, ...trim({ ...p.trim, ...p.rims, ...own }, 'rim') });
  const end = (own?: Partial<End>): End => ({ ...PLAIN_END, ...trim({ ...p.trim, ...p.ends, ...own }, 'end') });
  const blank = newLine('');
  return {
    ...d,
    preset: name,
    lines: d.lines.map((l, i) => {
      const { id: _i, text: _t, ...plain } = blank;
      const own = i ? { size: 1.5, height: 0.32, font: p.sub ?? p.font ?? plain.font, ...p.small } : { font: p.font ?? plain.font, ...p.main };
      return { ...plain, ...own, id: l.id, text: l.text };
    }),
    // where the plate sits, and whether its size was set by hand, stay as they were
    plate: { ...d.plate, thickness: PLAIN_PLATE.thickness, padding: PLAIN_PLATE.padding, leading: PLAIN_PLATE.leading, ...p.plate },
    field: { ...PLAIN_FIELD, ...p.field },
    rule: p.rule ?? 'none',
    surface: { ...PLAIN_SURFACE, ...(p.surface?.pattern ? patternDefaults(p.surface.pattern) : {}), ...p.surface },
    top: rim(p.top), bottom: rim(p.bottom), left: end(p.left), right: end(p.right),
    corners: p.corners ?? 'joined',
    symbols: (p.symbols ?? []).map(([a, o]) => newSymbol(a, o)),
    paint,
  };
}

// ------------------------------------------------------------------ families of plate

const riveted: Parts = { font: 'cinzel', sub: 'marcellus', trim: { profile: 'bevel', width: 0.5, height: 0.32 }, rims: { detail: 'rivets' }, ends: { shape: 'chamfer', cut: 0.9, detail: 'rivets' } };
const scroll: Parts = { font: 'cinzel', sub: 'marcellus', trim: { profile: 'bevel', width: 0.42, height: 0.28 }, rims: { detail: 'rivets' }, ends: { shape: 'scroll', profile: 'round', width: 1.05, height: 0.75, cut: 1.05 } };
const relic: Parts = { font: 'grenze', sub: 'cinzel', trim: { profile: 'stepped', width: 0.55, height: 0.36 }, ends: { shape: 'scoop', cut: 1 } };
const machine: Parts = { font: 'oxanium', sub: 'barlow', trim: { profile: 'flat', width: 0.5, height: 0.28 }, rims: { detail: 'notches' }, ends: { shape: 'gear', cut: 1.2, profile: 'flat', width: 0.4 } };
const field: Parts = { font: 'blackops', sub: 'barlow', trim: { profile: 'flat', width: 0.4, height: 0.25 }, ends: { shape: 'chamfer', cut: 0.7, stud: 'bolts', studSize: 0.8, studIn: 1 } };
const spiked: Parts = { font: 'metalmania', sub: 'germania', trim: { profile: 'bevel', width: 0.45, height: 0.36 }, rims: { edge: 'teeth', edgeSize: 0.8, edgeDepth: 0.25 }, top: { skyline: 'spikes', rise: 0.45, pitch: 1.5 }, ends: { shape: 'point', cut: 1.8 } };
const elegant: Parts = { font: 'metamorphous', sub: 'marcellus', trim: { profile: 'round', width: 0.4, height: 0.3 }, ends: { shape: 'bracket', cut: 1.3 } };
const crypt: Parts = { font: 'novasquare', sub: 'oxanium', trim: { profile: 'channel', width: 0.55, height: 0.3 }, ends: { shape: 'slant', cut: 1.1 } };
const alien: Parts = { font: 'oxanium', sub: 'barlow', trim: { profile: 'flat', width: 0.36, height: 0.22 }, ends: { shape: 'round', cut: 1.4 } };
const hulk: Parts = { font: 'caesar', sub: 'barlow', trim: { profile: 'flat', width: 0.55, height: 0.34 }, rims: { detail: 'bolts' }, top: { skyline: 'torn', rise: 0.4, pitch: 2.2 }, bottom: { skyline: 'torn', rise: 0.25, pitch: 2.4 }, ends: { shape: 'torn', cut: 0.45 }, surface: { pattern: 'plates', scratches: 14, dents: 4, chips: 8 } };
const rustic: Parts = { font: 'uncial', sub: 'medieval', trim: { profile: 'round', width: 0.5, height: 0.32 }, ends: { shape: 'notch', cut: 0.7 } };

const both = (a: Art, size = 2.9, o: Partial<SymbolLayer> = {}): [Art, Partial<SymbolLayer>] => [a, { hold: 'both', size, ...o }];
const lone = (a: Art, size = 3.1, o: Partial<SymbolLayer> = {}): [Art, Partial<SymbolLayer>] => [a, { hold: 'left', size, ...o }];
const end = (a: Art, size = 2.4, o: Partial<SymbolLayer> = {}): [Art, Partial<SymbolLayer>] => [a, { hold: 'right', size, ...o }];

type Row = [name: string, sample: string, parts: Parts, own: Parts, colours: Colours];
const GOLD = '#c4973f*';
const STEEL = '#aeb6bb*';
const BRONZE = '#9a6a3c*';
const IRON = '#6a7075*';
const BONE = '#e2d7b5';
const INK = '#23262b';

const ROWS: Record<string, Row[]> = {
  'Space Marines': [
    ['Deathwatch', 'Watch Captain Artemis', scroll, { symbols: [lone(badge('Deathwatch'), 3)] }, { plate: '#24282e', trim: STEEL, name: '#dfe4e6*', symbol: STEEL, detail: GOLD }],
    ['Ultramarines', 'Calgar', riveted, { symbols: [both(badge('Ultramarines'))], ends: { shape: 'scoop' } }, { plate: '#1d4a9c', trim: GOLD, name: '#f1efe4', symbol: '#f1efe4', detail: GOLD }],
    ['Blood Angels', 'Dante', elegant, { font: 'cinzel', trim: { detail: 'none' }, ends: { shape: 'point', cut: 1.8 }, symbols: [both(badge('Blood Angels'), 3)], rims: { detail: 'icon', detailArt: mark('drop'), width: 0.55, profile: 'flat' } }, { plate: '#9c1417!', trim: GOLD, name: '#e7c465*', symbol: '#e7c465*', detail: '#6d0c10!' }],
    ['Dark Angels', 'Azrael', relic, { ends: { detail: 'diamonds' }, symbols: [both(badge('Dark Angels'), 3)] }, { plate: '#17402b', trim: BONE, name: BONE, symbol: BONE, detail: GOLD }],
    ['Space Wolves', 'Ragnar', rustic, { font: 'metamorphous', rims: { profile: 'flat', width: 0.62, detail: 'runes' }, ends: { shape: 'fang', cut: 1.3, profile: 'round' }, symbols: [both(badge('Space Wolves'), 2.7, { mirror: true })] }, { plate: '#7c93a6', trim: '#b7a27a*', name: '#f0cf4a', symbol: '#22272c', detail: '#4b2a19' }],
    ['Imperial Fists', 'Lysander', riveted, { top: { skyline: 'battlement', rise: 0.45, pitch: 1.7, detail: 'none' }, ends: { shape: 'square' }, symbols: [both(badge('Imperial Fists'))] }, { plate: '#e3ab1a', trim: INK, name: INK, symbol: INK, detail: STEEL }],
    ['Iron Hands', 'Feirros', machine, { surface: { pattern: 'circuit' }, symbols: [lone(badge('Iron Hands'))] }, { plate: '#1d2023', trim: STEEL, name: '#e9ecee', symbol: '#e9ecee', pattern: '#4a5157*' }],
    ['Salamanders', "Vulkan He'stan", riveted, { font: 'metamorphous', surface: { pattern: 'scales', size: 1 }, ends: { shape: 'shoulder', cut: 0.9 }, symbols: [both(badge('Salamanders'))] }, { plate: '#1f6b34', trim: GOLD, name: '#f0c054*', symbol: '#141715', detail: '#d8501c' }],
    ['Raven Guard', 'Shrike', elegant, { surface: { pattern: 'feathers', size: 1.1, height: 0.12 }, ends: { shape: 'point', cut: 2 }, symbols: [both(badge('Raven Guard'), 3)] }, { plate: '#1c1f24', trim: STEEL, name: '#f2f4f5', symbol: '#f2f4f5' }],
    ['White Scars', 'Khan', rustic, { font: 'almendra', rims: { profile: 'flat', width: 0.55, detail: 'chevrons' }, ends: { shape: 'swallow', cut: 1.1, profile: 'flat', width: 0.4 }, symbols: [lone(badge('White Scars'), 3)] }, { plate: '#eceae2', trim: '#a51c1c', name: '#a51c1c', symbol: '#a51c1c', detail: GOLD, wash: 0.4 }],
    ['Black Templars', 'Helbrecht', relic, { font: 'unifrakturcook', main: { caps: false, size: 2.9 }, rims: { profile: 'chain', width: 0.75, height: 0.45 }, ends: { shape: 'square', profile: 'bevel' }, corners: 'ends', symbols: [both(badge('Black Templars'), 2.8)] }, { plate: '#191b1e', trim: STEEL, name: '#efece2', symbol: '#efece2' }],
    ['Grey Knights', 'Draigo', relic, { font: 'cinzel', rims: { profile: 'flat', width: 0.6, detail: 'runes' }, ends: { shape: 'shoulder', cut: 1 }, symbols: [lone(badge('Grey Knights'), 3), end(gear('tome'), 2.8)] }, { plate: '#8f9aa2*', trim: GOLD, name: '#8f1a1c', symbol: GOLD, detail: '#3d5fa8~' }],
    ['Crimson Fists', 'Kantor', riveted, { symbols: [both(badge('Crimson Fists'))] }, { plate: '#1b3158', trim: STEEL, name: '#eceff1', symbol: '#a5181c', detail: '#a5181c' }],
    ['Flesh Tearers', 'Seth', spiked, { font: 'metalmania', surface: { scratches: 12, chips: 8 }, symbols: [lone(badge('Flesh Tearers'))] }, { plate: '#5d0f14', trim: INK, name: '#d9dcdc*', symbol: '#d9dcdc*' }],
    ['Blood Ravens', 'Gabriel Angelos', scroll, { symbols: [both(badge('Blood Ravens'), 2.8)], field: { shape: 'bar', height: -0.2 } }, { plate: '#8e1b1d', trim: BONE, name: BONE, symbol: BONE, detail: GOLD, field: '#6d1214' }],
    ['Carcharodons', 'Tyberos', spiked, { font: 'caesar', rims: { edge: 'teeth', edgeSize: 0.7, edgeDepth: 0.35 }, top: { skyline: 'straight' }, symbols: [both(badge('Carcharodons'), 2.9)] }, { plate: '#5c666d', trim: INK, name: '#eef0f0', symbol: '#eef0f0' }],
    ['Minotaurs', 'Asterion Moloc', riveted, { rims: { profile: 'flat', width: 0.75, detail: 'meander' }, ends: { shape: 'square', profile: 'flat', detail: 'meander' }, symbols: [both(badge('Minotaurs'))] }, { plate: '#8d5a2c*', trim: '#c08c46*', name: '#f1e7cf', symbol: '#a3171a', detail: '#5b3515*' }],
  ],
  Imperium: [
    ['Adepta Sororitas', 'Morvenn Vahl', relic, { font: 'pirataone', main: { size: 2.9 }, top: { skyline: 'arch', rise: 0.55, span: 0.36, block: false }, rims: { profile: 'bevel', width: 0.45, detail: 'none' }, symbols: [both(icon('fleur-de-lys'), 2.7, { relief: 'bevel' })], surface: { pattern: 'quilt', height: 0.08 } }, { plate: '#191a1e!', trim: STEEL, name: '#f0ece0', symbol: '#a9161b!', detail: GOLD }],
    ['Adeptus Custodes', 'Trajann Valoris', elegant, { font: 'cinzel', rims: { profile: 'flat', height: 0.36, detail: 'leaves' }, ends: { shape: 'bracket', cut: 1.4, profile: 'stepped' }, symbols: [both(badge('Adeptus Custodes Aquila Single Head'), 3.1, { relief: 'bevel' })], surface: { pattern: 'feathers', size: 1, height: 0.1 } }, { plate: '#c0923a*', trim: '#e0b85c*', name: '#7d1015!', symbol: '#f0d288*', pattern: '#a97a28*' }],
    ['Adeptus Mechanicus', 'Belisarius Cawl', machine, { surface: { pattern: 'circuit', size: 0.9 }, symbols: [both(badge('Opus Machina'), 3)] }, { plate: '#7d1c1a', trim: BRONZE, name: '#ece8da', symbol: '#ece8da', pattern: '#4fb5a5~', detail: IRON }],
    ['Skitarii', 'Alpha Primus', machine, { font: 'aldrich', trim: { profile: 'channel' }, rims: { detail: 'none' }, ends: { shape: 'notch', cut: 0.8, stud: 'bolts', studAt: 'middle' }, symbols: [lone(badge('Skitarii'), 3)], surface: { pattern: 'greeble', height: 0.12 } }, { plate: '#3b3f42*', trim: '#8c1f1c', name: '#4fd0b8~', symbol: '#c08a45*' }],
    ['Astra Militarum', 'Lord Solar', field, { symbols: [lone(badge('Astra Militarum'), 3), end(gear('medal'), 2.6)] }, { plate: '#4b5a34', trim: '#2f3a22', name: BONE, symbol: GOLD, detail: STEEL }],
    ['Cadian Shock Troops', 'Ursula Creed', field, { rims: { detail: 'rivets' }, symbols: [both(badge('Cadian Shock Troops'), 2.8)] }, { plate: '#7c7a52', trim: '#3f4a33', name: '#f0ebd6', symbol: '#f0ebd6', detail: IRON }],
    ['Death Korps of Krieg', 'Marshal Karis', field, { font: 'stardos', rims: { profile: 'bevel', detail: 'rivets' }, surface: { pattern: 'plates', height: -0.08, scratches: 8, dents: 5 }, symbols: [both(badge('Death Korps of Krieg'), 2.8, { mirror: false })] }, { plate: '#4d5660', trim: '#2a2d30', name: '#d3cdb8', symbol: '#a08a55*', detail: IRON, ground: '#4b3a2a.' }],
    ['Catachan', 'Sly Marbo', field, { font: 'guerrilla', trim: { profile: 'rope', width: 0.6, height: 0.42 }, ends: { shape: 'round', stud: 'none', cut: 1 }, surface: { pattern: 'planks', height: 0.1 }, symbols: [lone(badge('Catachan Jungle Fighters'), 3)] }, { plate: '#6a4a2b', trim: '#b39763.', name: '#a5181c', symbol: '#e4dcc4', ground: '#3f5a2c.' }],
    ['Officio Prefectus', 'Commissar Yarrick', scroll, { font: 'cinzel', symbols: [lone(badge('Officio Prefectus (Commissars)'), 2.9), end(gear('purity-seal'), 3.1, { y: -0.2 })] }, { plate: '#17181b', trim: GOLD, name: '#e4c25d*', symbol: '#a3161a', detail: GOLD }],
    ['Imperial Knights', 'Canis Rex', relic, { font: 'cinzel', rims: { profile: 'stepped', width: 0.5, detail: 'none', block: true, blockWidth: 3.4, blockHeight: 0.22 }, surface: { pattern: 'quartered', height: 0.1 }, ends: { detail: 'rivets' }, symbols: [both(badge('Imperial Knights'), 2.9)] }, { plate: '#1f3f86', pattern: '#c8b06b', trim: GOLD, name: '#f4f1e6', symbol: '#f4f1e6' }],
    ['Adeptus Titanicus', 'Dies Irae', machine, { font: 'cinzel', trim: { profile: 'flat', width: 0.7, height: 0.35 }, rims: { detail: 'hazard' }, ends: { shape: 'square', detail: 'hazard' }, symbols: [both(badge('Collegia Titanica'), 2.9)] }, { plate: '#2a2c30', trim: '#d6a51d', name: '#ece6d2', symbol: '#ece6d2', detail: '#1a1b1d' }],
    ['Inquisition', 'Lord Inquisitor', relic, { font: 'federant', symbols: [lone(badge('Inquisition'), 3.1), end(gear('purity-seal'), 3.1, { y: -0.2 })], field: { shape: 'chamfer', height: -0.18, edge: 0.14 } }, { plate: '#1b1a1d', trim: GOLD, name: '#e8dfc8', symbol: '#ab171c!', field: '#4b1013' }],
    ['Officio Assassinorum', 'Vindicare', crypt, { font: 'michroma', main: { size: 2 }, trim: { profile: 'flat', width: 0.25, height: 0.18 }, symbols: [lone(badge('Temple Vindicare'), 3)] }, { plate: '#121316', trim: '#6c737a*', name: '#d8dde0', symbol: '#c31c20~' }],
    ['Imperial Navy', 'Lord Admiral Spire', scroll, { font: 'marcellus', symbols: [both(badge('Imperial Navy'), 2.9)], rims: { profile: 'rope', width: 0.5, height: 0.36 } }, { plate: '#182c46', trim: GOLD, name: '#f2ead1', symbol: GOLD }],
    ['Rogue Trader', 'Elucia Vhane', elegant, { font: 'cinzeldeco', rims: { detail: 'beads' }, symbols: [both(badge('Rogue Trader'), 2.9)], surface: { pattern: 'quilt', height: 0.1 }, top: { skyline: 'dome', rise: 0.5, span: 0.42 } }, { plate: '#3b1846', trim: '#d6ab4f*', name: '#f1dba0*', symbol: '#d6ab4f*', detail: '#1b8a7d!' }],
  ],
  Chaos: [
    ['Black Legion', 'Abaddon', spiked, { symbols: [both(badge('Black Legion'), 2.9)] }, { plate: '#15161a', trim: GOLD, name: '#d8b45a*', symbol: '#a3161a' }],
    ['World Eaters', 'Angron', spiked, { font: 'eater', main: { size: 2.4, weight: 0.05 }, surface: { chips: 12, scratches: 14, bullets: 3 }, symbols: [both(badge('World Eaters'), 2.9)] }, { plate: '#8d1213', trim: BRONZE, name: '#eadfc6', symbol: '#c08a45*', detail: '#3a0a0b!' }],
    ['Death Guard', 'Typhus', rustic, { font: 'nosifer', main: { size: 1.9, weight: 0.04 }, top: { skyline: 'torn', rise: 0.45, pitch: 2 }, ends: { shape: 'torn', cut: 0.6 }, surface: { pattern: 'pitted', height: -0.14, dents: 6, chips: 10 }, symbols: [lone(badge('Death Guard'), 3)] }, { plate: '#75794c', trim: '#7b5430*', name: '#cfc59b', symbol: '#a9d13a~', detail: '#5c3a1e', wash: 0.85 }],
    ['Thousand Sons', 'Ahriman', elegant, { font: 'federant', rims: { profile: 'flat', width: 0.7, detail: 'meander' }, ends: { shape: 'bracket', profile: 'flat' }, symbols: [both(badge('Thousand Sons'), 2.9)] }, { plate: '#165a86', trim: '#d9a83f*', name: '#f1ce6b*', symbol: '#f1ce6b*', detail: '#0c3a5c' }],
    ["Emperor's Children", 'Lucius', elegant, { font: 'cinzeldeco', surface: { pattern: 'flow', height: 0.12 }, ends: { shape: 'wave', cut: 0.6 }, symbols: [both(badge("Emperor's Children"), 2.9)] }, { plate: '#8e2a86!', trim: '#dcb35a*', name: '#f6d9ee', symbol: '#dcb35a*', pattern: '#c25bb0!' }],
    ['Night Lords', 'Konrad Curze', spiked, { font: 'pirataone', main: { size: 2.8 }, surface: { pattern: 'cracks', height: 0.12 }, symbols: [both(badge('Night Lords'), 3)] }, { plate: '#16274d', trim: '#a88a4a*', name: '#ece5d0', symbol: '#ece5d0', pattern: '#7db8ff~' }],
    ['Iron Warriors', 'Perturabo', machine, { font: 'blackops', trim: { profile: 'flat', width: 0.72, height: 0.3 }, rims: { detail: 'hazard' }, ends: { shape: 'chamfer', profile: 'flat', width: 0.72, detail: 'hazard', cut: 0.8 }, symbols: [lone(badge('Iron Warriors'), 2.9)] }, { plate: '#6b7177*', trim: '#d9a21a', name: '#1a1b1d', symbol: '#1a1b1d', detail: '#1a1b1d' }],
    ['Word Bearers', 'Erebus', relic, { font: 'unifrakturmaguntia', main: { caps: false, size: 2.9 }, rims: { profile: 'flat', width: 0.6, detail: 'runes' }, symbols: [both(badge('Word Bearers'), 2.9)] }, { plate: '#5c1118', trim: '#9aa0a5*', name: BONE, symbol: BONE, detail: '#1b1012' }],
    ['Alpha Legion', 'I am Alpharius', riveted, { font: 'oxanium', surface: { pattern: 'scales', size: 0.9 }, ends: { shape: 'fang', cut: 1.2 }, symbols: [both(badge('Alpha Legion'), 3)] }, { plate: '#146a72!', trim: STEEL, name: '#eef4f3', symbol: '#8fd43a', pattern: '#0f4f63!' }],
    ['Chaos Daemons', "Be'lakor", spiked, { font: 'metalmania', surface: { pattern: 'sinew', height: 0.16 }, symbols: [both(badge('Chaos Star'), 3.2)] }, { plate: '#3f1016', trim: BRONZE, name: '#ff8a2a~', symbol: '#c08a45*', pattern: '#7a1a20!' }],
    ['Khorne', 'Kharn', spiked, { font: 'metalmania', symbols: [both(badge('Khorne'), 2.5)], top: { skyline: 'straight' }, rims: { detail: 'skulls', profile: 'flat', width: 0.5, edge: 'straight' } }, { plate: '#a0120f', trim: '#a9763a*', name: '#f0e4c8', symbol: '#d8a657*', detail: BONE }],
    ['Nurgle', 'Great Unclean One', rustic, { font: 'eater', main: { size: 2.2, weight: 0.05 }, surface: { pattern: 'sinew', height: 0.16, size: 1 }, ends: { shape: 'torn', cut: 0.6 }, symbols: [both(badge('Nurgle'), 2.9)] }, { plate: '#6c7a34', trim: '#6b4726*', name: '#ead9a4', symbol: '#d2b04a*', pattern: '#8a7f3b!', wash: 0.85 }],
    ['Tzeentch', 'Kairos Fateweaver', elegant, { font: 'uncial', surface: { pattern: 'flow', height: 0.12 }, top: { skyline: 'wave', rise: 0.35, pitch: 2.4 }, symbols: [both(badge('Tzeentch'), 3)] }, { plate: '#1b4fae!', trim: '#e0b14c*', name: '#ffd964', symbol: '#ff6fae~', pattern: '#7a35b8!' }],
    ['Slaanesh', 'Shalaxi', elegant, { font: 'cinzeldeco', rims: { detail: 'beads' }, ends: { shape: 'scoop', cut: 1.2 }, symbols: [both(badge('Slaanesh'), 3)], surface: { pattern: 'chainmail', height: 0.1 } }, { plate: '#d58ec4!', trim: '#6b2a86!', name: '#4a1660!', symbol: '#dcb35a*' }],
    ['Chaos Knights', 'Knight Abominant', spiked, { font: 'germania', surface: { pattern: 'plates', chips: 10, scratches: 8 }, symbols: [both(badge('Questor Traitoris'), 2.9)] }, { plate: '#2a2024', trim: '#a4703a*', name: '#d9cba8', symbol: '#b5191c' }],
  ],
  Xenos: [
    ['Necrons', 'Szarekh', crypt, { surface: { pattern: 'glyphs', height: -0.12 }, symbols: [both(badge('Necrons'), 3)] }, { plate: '#454c4f*', trim: '#8d979b*', name: '#4dff6a~', symbol: '#4dff6a~', pattern: '#2fd455~', ground: '#5d5648.', wash: 0.7 }],
    ['Sautekh Dynasty', 'Imotekh', crypt, { font: 'federant', trim: { profile: 'stepped', width: 0.6, height: 0.35 }, ends: { shape: 'shoulder', cut: 1.2, profile: 'stepped' }, symbols: [both(badge('Sautekh'), 3)] }, { plate: '#1c2422', trim: '#b9923f*', name: '#e8c767*', symbol: '#52ff7a~' }],
    ['Tyranids', 'The Swarmlord', rustic, { font: 'caesar', surface: { pattern: 'chitin' }, trim: { profile: 'round', width: 0.45 }, top: { skyline: 'spikes', rise: 0.45, pitch: 1.6 }, ends: { shape: 'fang', cut: 1.6 }, symbols: [lone(badge('Tyranids'), 3)] }, { plate: '#e2d3b4', trim: '#5b2166!', name: '#3a1244!', symbol: '#5b2166!', pattern: '#d3bd94' }],
    ['Hive Fleet Behemoth', 'Old One Eye', rustic, { font: 'eater', main: { size: 2.2, weight: 0.05 }, surface: { pattern: 'chitin' }, ends: { shape: 'fang', cut: 1.6 }, symbols: [both(icon('alien-bug'), 2.8)] }, { plate: '#a3161b', trim: '#1c2b55!', name: '#efe4c9', symbol: '#1c2b55!', pattern: '#7e1015' }],
    ['Genestealer Cults', 'Magus', field, { font: 'sairastencil', surface: { pattern: 'plates', scratches: 10, chips: 6 }, rims: { detail: 'hazard', width: 0.62 }, symbols: [both(badge('Genestealer Cults'), 2.9)] }, { plate: '#d69a24', trim: '#2b2d31', name: '#51226b', symbol: '#51226b', detail: '#d69a24' }],
    ['Orks', 'Ghazghkull Thraka', hulk, { symbols: [lone(badge('Orks'), 3.2)] }, { plate: '#8b1f16', trim: IRON, name: '#f0c419', symbol: '#ede6d2', detail: '#3b3f42*', wash: 0.8 }],
    ['Goffs', 'Nob', hulk, { rims: { detail: 'zigzag' }, surface: { pattern: 'checker', size: 0.9 }, symbols: [both(badge('Goffs Clan'), 3)] }, { plate: '#ece9df', pattern: '#1a1b1d', trim: IRON, name: '#b3191a', symbol: '#1a1b1d', wash: 0.75 }],
    ['Evil Sunz', 'Speed Freek', hulk, { font: 'bungee', symbols: [lone(badge('Evil Sunz Clan'), 3.1)], bottom: { detail: 'hazard', width: 0.6 } }, { plate: '#c3181a', trim: '#d9a21a', name: '#f7e13a', symbol: '#f7e13a', detail: '#1a1b1d', wash: 0.75 }],
    ['Aeldari', 'Eldrad Ulthran', elegant, { ends: { shape: 'point', cut: 2.4 }, surface: { pattern: 'glyphs', height: 0.07, size: 1.5 }, symbols: [both(badge('Asuryani'), 3)] }, { plate: '#eae4d0', trim: '#2a6f8c!', name: '#1d5570!', symbol: '#c0232a!', pattern: '#cfc6ab' }],
    ['Craftworld Ulthwe', 'Farseer', elegant, { ends: { shape: 'point', cut: 2.4 }, symbols: [both(badge('Craftworld Ulthwe'), 3)] }, { plate: '#141518!', trim: BONE, name: '#f2ead0', symbol: '#c81f25!' }],
    ['Harlequins', 'Solitaire', elegant, { font: 'cinzeldeco', surface: { pattern: 'checker', size: 0.9, rotation: 45, height: 0.08 }, ends: { shape: 'swallow', cut: 1.2 }, symbols: [both(badge('Harlequins'), 3)] }, { plate: '#7b1fa0!', pattern: '#f2c21d!', trim: '#1b1c20!', name: '#f7f5ee', symbol: '#e51e53!' }],
    ['Drukhari', 'Asdrubael Vect', spiked, { font: 'pirataone', main: { size: 2.7 }, rims: { edge: 'straight' }, ends: { shape: 'point', cut: 2.6 }, symbols: [both(badge('Kabal of the Black Heart'), 3)] }, { plate: '#131a1c!', trim: '#1f8f82*', name: '#e4ebe6', symbol: '#a41b2e!' }],
    ["T'au Empire", "Shas'o", alien, { rims: { profile: 'none' }, bottom: { profile: 'flat', width: 0.4 }, surface: { pattern: 'bands', height: -0.07, size: 2.1 }, symbols: [lone(badge("T'au Sept"), 3)] }, { plate: '#c98a3f', trim: '#2b2e31', name: '#f7f3e8', symbol: '#f7f3e8' }],
    ['Farsight Enclaves', "O'Shovah", alien, { surface: { pattern: 'halved', height: 0.08 }, symbols: [both(badge('Farsight Enclave'), 3)] }, { plate: '#a11d1b', pattern: '#7c1413', trim: '#dadfe0', name: '#f7f3e8', symbol: '#f7f3e8' }],
    ['Kroot', 'Kroot Shaper', rustic, { font: 'caesar', trim: { profile: 'rope', width: 0.6, height: 0.42 }, surface: { pattern: 'planks', height: 0.12 }, ends: { shape: 'torn', cut: 0.5 }, symbols: [lone(badge('Kroot'), 3), end(gear('feathers'), 3)] }, { plate: '#7a5a37', trim: '#c4ab78.', name: '#efe4c9', symbol: '#2c7f79' }],
    ['Leagues of Votann', 'Uthar the Destined', machine, { font: 'michroma', main: { size: 2 }, trim: { profile: 'stepped', width: 0.55, height: 0.3 }, rims: { detail: 'panels' }, ends: { shape: 'chamfer', cut: 1.2, profile: 'stepped' }, symbols: [both(badge('Leagues of Votann'), 2.9)] }, { plate: '#23424d', trim: '#c67b2c*', name: '#ffb347~', symbol: '#c67b2c*' }],
  ],
  'Age of Sigmar': [
    ['Stormcast Eternals', 'Celestant-Prime', riveted, { font: 'cinzel', rims: { detail: 'diamonds', profile: 'stepped' }, ends: { shape: 'point', cut: 1.8, detail: 'none' }, symbols: [both(icon('thor-hammer'), 2.8), ] }, { plate: '#1f3f8a', trim: GOLD, name: '#f2d070*', symbol: '#f2d070*' }],
    ['Cities of Sigmar', 'Freeguild Marshal', scroll, { font: 'grenze', symbols: [both(icon('griffin-symbol'), 2.8)], surface: { pattern: 'halved', height: 0.07 } }, { plate: '#6a1f2a', pattern: '#2c4a72', trim: BRONZE, name: '#f0e6cb', symbol: GOLD }],
    ['Skaven', 'Thanquol', hulk, { font: 'caesar', symbols: [lone(icon('rat'), 3)], surface: { pattern: 'plates', scratches: 18, chips: 10 } }, { plate: '#4a3a2a', trim: '#7d6a4a*', name: '#6cff4a~', symbol: '#e8dfc2', wash: 0.85 }],
    ['Ossiarch Bonereapers', 'Katakros', crypt, { font: 'federant', trim: { profile: 'stepped' }, symbols: [both(icon('crowned-skull'), 2.8)], rims: { detail: 'skulls', width: 0.5, profile: 'flat' } }, { plate: '#2a3b4a', trim: BONE, name: '#7fe3ea~', symbol: BONE, detail: '#c9b98d' }],
    ['Nighthaunt', 'Lady Olynder', elegant, { font: 'uncial', surface: { pattern: 'flow' }, ends: { shape: 'torn', cut: 0.7 }, bottom: { skyline: 'torn', rise: 0.5 }, symbols: [both(icon('spectre'), 2.9)] }, { plate: '#4c7d78', trim: '#28383d', name: '#d9fff2~', symbol: '#d9fff2~', pattern: '#7fb8ab' }],
    ['Orruk Warclans', 'Gordrakk', hulk, { symbols: [lone(icon('orc-head'), 3)] }, { plate: '#d2a21f', trim: IRON, name: '#a31a17', symbol: '#22301b', wash: 0.8 }],
    ['Sylvaneth', 'Alarielle', rustic, { font: 'uncial', surface: { pattern: 'planks', height: 0.14 }, rims: { profile: 'flat', detail: 'leaves' }, ends: { shape: 'wave', cut: 0.6 }, symbols: [both(icon('oak-leaf'), 2.8)] }, { plate: '#4d3a26', trim: '#5f8c36', name: '#e4f0b8', symbol: '#8fcf4a', ground: '#3f5a2c.' }],
    ['Fyreslayers', 'Auric Runefather', machine, { font: 'germania', trim: { profile: 'stepped', width: 0.6 }, rims: { detail: 'none' }, ends: { shape: 'shoulder', cut: 1 }, symbols: [both(icon('dwarf-face'), 2.8)], surface: { pattern: 'runes', height: -0.12 } }, { plate: '#5b2413', trim: GOLD, name: '#ff9a2e~', symbol: GOLD, pattern: '#ff7a1a~' }],
    ['Soulblight Gravelords', 'Mannfred', relic, { font: 'unifrakturcook', main: { caps: false, size: 2.9 }, symbols: [both(icon('vampire-dracula'), 2.8)], top: { skyline: 'gable', rise: 0.5, span: 0.3 } }, { plate: '#45101b!', trim: '#8c9196*', name: '#efe9dc', symbol: '#d31f2c!' }],
    ['Seraphon', 'Lord Kroak', rustic, { font: 'caesar', rims: { profile: 'flat', width: 0.72, detail: 'meander' }, surface: { pattern: 'scales' }, ends: { shape: 'shoulder', cut: 1.1, profile: 'flat' }, symbols: [both(icon('aztec-calendar-sun'), 2.9)] }, { plate: '#1b7f86', trim: '#d3a53f*', name: '#fff1c1', symbol: '#d3a53f*', detail: '#7f5a17*' }],
  ],
  Fantasy: [
    ['Knightly order', 'Sir Aldric', relic, { font: 'medieval', surface: { pattern: 'quartered', height: 0.08 }, rims: { detail: 'straps' }, symbols: [both(icon('griffin-shield'), 2.8)] }, { plate: '#254b8e', pattern: '#c42a2a', trim: STEEL, name: '#f6eed6', symbol: GOLD }],
    ['Elven court', 'Lady Ithilwen', elegant, { font: 'uncial', symbols: [both(icon('oak-leaf'), 2.6)], rims: { profile: 'flat', detail: 'leaves' }, ends: { shape: 'point', cut: 2.2 } }, { plate: '#2d6a4e', trim: '#d9c98a*', name: '#f4f0d8', symbol: '#d9c98a*' }],
    ['Dwarven hold', 'Thrain Ironbrow', riveted, { font: 'metamorphous', rims: { profile: 'flat', width: 0.65, detail: 'runes' }, ends: { shape: 'shoulder', cut: 1, profile: 'flat' }, surface: { pattern: 'stone' }, symbols: [both(icon('anvil'), 2.7)] }, { plate: '#5d6266', trim: GOLD, name: '#f2cf72*', symbol: GOLD, detail: '#4b3010*' }],
    ['Dragon hoard', 'Vermithrax', spiked, { font: 'metamorphous', surface: { pattern: 'scales', size: 1.2, height: 0.22 }, symbols: [both(icon('spiked-dragon-head'), 3)] }, { plate: '#7a1613', trim: '#c08a3a*', name: '#ffcf66*', symbol: '#ffcf66*' }],
    ['Old parchment', 'Here be monsters', rustic, { font: 'imfell', trim: { profile: 'none' }, plate: { padding: 1.4 }, top: { skyline: 'torn', rise: 0.3, pitch: 2 }, bottom: { skyline: 'torn', rise: 0.25, pitch: 2.2 }, ends: { shape: 'torn', cut: 0.6 }, surface: { pattern: 'parchment', height: 0.12 }, main: { height: -0.3 }, small: { height: -0.25 } }, { plate: '#d8c08c.', trim: '#8f6b3a', name: '#3a2413.', pattern: '#c9ad75.' }],
    ['Tavern sign', 'The Broken Axe', rustic, { font: 'rye', trim: { profile: 'rope', width: 0.6, height: 0.42 }, surface: { pattern: 'planks', height: 0.14 }, ends: { shape: 'notch', cut: 0.8 }, corners: 'rims', symbols: [both(icon('beer-stein'), 2.7)] }, { plate: '#7a4e28.', trim: '#c9ab6d.', name: '#f2dfae', symbol: '#f2dfae' }],
    ['Necromancer', 'Malakar', relic, { font: 'newrocker', surface: { pattern: 'cracks' }, rims: { detail: 'skulls', profile: 'flat', width: 0.5 }, symbols: [both(icon('raise-zombie'), 2.8)] }, { plate: '#22242a', trim: '#55505e*', name: '#9b6bff~', symbol: '#9b6bff~', detail: BONE, pattern: '#6a3fd0~' }],
    ['Stone tomb', 'Rest eternal', { font: 'cinzel', trim: { profile: 'stepped', width: 0.55, height: 0.3 } }, { surface: { pattern: 'stone', chips: 14, scratches: 5 }, main: { height: -0.35, relief: 'chisel' }, small: { height: -0.28 }, symbols: [both(icon('laurels'), 2.7, { height: 0.25 })] }, { plate: '#8c9088.', trim: '#a0a49b.', name: '#33372f.', symbol: '#a0a49b.', wash: 0.8 }],
  ],
  'Sci-fi': [
    ['Bridge console', 'Captain Okafor', alien, { font: 'orbitron', main: { size: 2.2 }, rims: { profile: 'none' }, bottom: { profile: 'flat', width: 0.3 }, ends: { shape: 'slant', cut: 1.2, profile: 'none' }, symbols: [lone(icon('ringed-planet'), 2.9)] }, { plate: '#10242f!', trim: '#39d0ff~', name: '#c9f3ff~', symbol: '#39d0ff~' }],
    ['Hangar bay', 'Unit 07', field, { font: 'sairastencil', trim: { profile: 'flat', width: 0.7, height: 0.25 }, rims: { detail: 'hazard' }, surface: { pattern: 'tread' }, ends: { shape: 'chamfer', cut: 0.8, stud: 'none' } }, { plate: '#59626a', trim: '#e0a81a', name: '#f4f4ef', detail: '#1c1e20', pattern: '#4b545b' }],
    ['Neon district', 'Chrome Kitsune', alien, { font: 'audiowide', main: { size: 2.2, relief: 'round' }, trim: { profile: 'round', width: 0.32, height: 0.3 }, surface: { pattern: 'grille', height: -0.14 }, ends: { shape: 'round', cut: 1.6 } }, { plate: '#15101f', trim: '#ff3fa4~', name: '#4ff3ff~', pattern: '#241a38' }],
    ['Mech pilot', 'Iron Heron', machine, { font: 'aldrich', rims: { detail: 'straps' }, symbols: [lone(icon('battle-mech'), 3)], surface: { pattern: 'greeble' }, ends: { shape: 'notch', cut: 0.9, stud: 'bolts', studAt: 'middle' } }, { plate: '#3f5a4b', trim: '#c9cdc6', name: '#ff7f2a', symbol: '#c9cdc6', detail: IRON }],
    ['Bug hunt', 'Sgt. Vasquez', field, { font: 'stardos', symbols: [lone(icon('alien-bug'), 3)], surface: { bullets: 7, scratches: 16, chips: 8 } }, { plate: '#5a6146', trim: '#33382a', name: '#e9e2c6', symbol: '#e9e2c6', detail: IRON }],
    ['Research lab', 'Specimen 12', alien, { font: 'newscycle', symbols: [lone(icon('biohazard'), 2.9)], trim: { profile: 'flat', width: 0.3 }, ends: { shape: 'square', stud: 'bolts', studSize: 0.7 } }, { plate: '#e8ecec', trim: '#c5cccd*', name: '#1f2a30', symbol: '#e0701a', detail: IRON, wash: 0.35 }],
  ],
  'Star Wars': [
    ['Galactic Empire', 'Darth Vader', alien, { font: 'michroma', main: { size: 2 }, trim: { profile: 'flat', width: 0.4, height: 0.24 }, surface: { pattern: 'greeble', height: 0.12, size: 1.8 }, rims: { detail: 'panels' }, ends: { shape: 'chamfer', cut: 0.7 }, symbols: [both(badge('Galactic Empire'), 2.9)] }, { plate: '#7b8287', trim: '#2a2d30', name: '#15171a', symbol: '#15171a', pattern: '#8d9499' }],
    ['Rebel Alliance', 'Luke Skywalker', field, { font: 'barlow', main: { size: 2.7, weight: 0.05 }, ends: { shape: 'round', cut: 1, stud: 'none' }, surface: { scratches: 16, chips: 10, dents: 4 }, symbols: [both(badge('Rebel Alliance'), 2.9)] }, { plate: '#ddd6c6', trim: '#d9581e', name: '#c14314', symbol: '#c14314', wash: 0.7 }],
    ['Jedi Order', 'Obi-Wan Kenobi', elegant, { font: 'marcellus', ends: { shape: 'bracket', cut: 1.2 }, symbols: [both(badge('Jedi Order'), 3)] }, { plate: '#5b4029', trim: '#d6b566*', name: '#f3e6c4', symbol: '#64b4ff~' }],
    ['Sith', 'Darth Maul', crypt, { font: 'novasquare', ends: { shape: 'point', cut: 2 }, symbols: [both(badge('Sith'), 3)] }, { plate: '#121215!', trim: '#5e6368*', name: '#ff2a2a~', symbol: '#ff2a2a~' }],
    ['Mandalorian', 'Din Djarin', riveted, { font: 'aurebesh', main: { size: 2.2 }, sub: 'aldrich', rims: { detail: 'none' }, ends: { detail: 'none' }, surface: { pattern: 'hammered', height: 0.08, scratches: 8 }, symbols: [lone(badge('Mandalorian'), 3)] }, { plate: '#8b9499*', trim: '#c5ccd0*', name: '#23272a', symbol: '#7d1c1a', detail: IRON }],
    ['Galactic Republic', 'Captain Rex', alien, { font: 'aldrich', trim: { profile: 'stepped', width: 0.5, height: 0.28 }, symbols: [both(badge('Galactic Republic'), 2.9)], ends: { shape: 'notch', cut: 0.7, profile: 'stepped' } }, { plate: '#eceeee', trim: '#2a5ba6', name: '#2a5ba6', symbol: '#a3211f', wash: 0.45 }],
    ['First Order', 'Kylo Ren', alien, { font: 'michroma', main: { size: 2 }, trim: { profile: 'flat', width: 0.3, height: 0.22 }, ends: { shape: 'slant', cut: 1 }, symbols: [both(badge('First Order'), 2.9)] }, { plate: '#17181b!', trim: '#c3191c!', name: '#f0f2f2', symbol: '#c3191c!' }],
    ['Outer Rim cantina', 'Mos Eisley', rustic, { font: 'aurebesh', sub: 'barlow', main: { size: 2.2 }, trim: { profile: 'flat', width: 0.45 }, top: { skyline: 'dome', rise: 0.55, span: 0.5 }, ends: { shape: 'round', cut: 1.2 }, surface: { pattern: 'pitted', height: 0.08, chips: 8 } }, { plate: '#cda873.', trim: '#8a5a34', name: '#4a2a16', wash: 0.65 }],
  ],
};

export const PRESETS: Preset[] = Object.entries(ROWS).flatMap(([group, rows]) =>
  rows.map(([name, sample, parts, own, colours]): Preset => {
    const paint = paintOf(colours);
    const look = over(parts, own);
    return { name, group, sample, paint, apply: (d) => build(name, look, paint, d) };
  }),
);
export const GROUPS = Object.keys(ROWS);
export const presetId = (name: string) => name.toLowerCase().replace(/['’()]/g, '').replace(/[^a-z0-9]+/g, '-');

export const BLANK: Preset = {
  name: 'Blank plate', group: '', sample: 'Your name', paint: PAINT,
  apply: (d) => ({ ...build('Blank', {}, PAINT, d), corners: 'joined' }),
};

/** What the app opens with. */
export function firstDesign(): Design {
  const d = newDesign();
  const start = { ...d, plate: { ...d.plate, height: Math.round(slopeOf(d.base) * 10) / 10 }, lines: [newLine('Watch Captain Artemis')] };
  return PRESETS[0].apply(start);
}
