import { useEffect, useMemo, useState } from 'react';
import { artLabel, BADGE_MIN } from '../art/library';
import { GEAR } from '../art/gear';
import { BASES, SHAPES, type BaseShape } from '../data/bases';
import { FONTS, FONT_GROUPS, cssFamily, cssWeight, findFont, ownFonts } from '../data/fonts';
import {
  coatOf, CENTRED, CORNERED, isCord, isGear, patternDefaults, slopeOf, trimOf,
  type Art, type Detail, type EdgeCut, type End, type EndShape, type Field, type Hold, type Line, type Pattern, type Profile, type Relief, type Rim, type Rule, type Skyline, type Stud, type SymbolLayer, type Trim,
} from '../design';
import { importFont } from '../fontfaces';
import { useBuilt } from '../builder';
import { MIN_WALL } from '../geometry/heights';
import { BANDS, PIECES, detailDefaults, leastWidth } from '../geometry/ornaments';
import { LAYOUTS } from '../geometry/patterns';
import { BLANK, GROUPS, PRESETS, presetId, type Preset } from '../presets';
import { rollPlate } from '../random';
import { edit, useForge } from '../store';
import { ArtPreview, Section, Segments, Slider, Tiles, Toggle } from './controls';
import { GearLibrary } from './GearLibrary';
import { Layers } from './Layers';
import { Library } from './Library';
import { MADE_OF } from './zones';
import { DetailThumb, EndThumb, FieldThumb, PatternThumb, ReliefThumb, SkyThumb, StudThumb, TrimThumb } from './thumbs';

const useDesign = () => useForge((s) => s.design);

export function ArtPicker({ art, on, label }: { art: Art; on: (a: Art) => void; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="artpick" onClick={() => setOpen(true)}><ArtPreview art={art} /><span>{label}<b>{artLabel(art)}</b></span><em>Change</em></button>
      {open && <Library title={label} onPick={on} onClose={() => setOpen(false)} />}
    </>
  );
}

// ------------------------------------------------------------------ presets

// pictures of the real plates, made by tools/looks
const PICS = import.meta.glob<string>('../assets/looks/*.webp', { eager: true, import: 'default', query: '?url' });
const lookPic = (name: string) => PICS[`../assets/looks/${presetId(name)}.webp`];

const kept = { symbols: false, fonts: false }; // remembered while moving between tabs
export function PresetsPanel() {
  const now = useForge((s) => s.design.preset);
  const [q, setQ] = useState('');
  const [keep, setKeep] = useState({ ...kept });
  const start = (p: Preset) => {
    const f = useForge.getState();
    f.load(p.apply(f.design));
  };
  const roll = () => {
    const f = useForge.getState();
    f.load(rollPlate(f.design, Math.random, keep));
  };
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = PRESETS.filter((p) => words.every((w) => `${p.name} ${p.group} ${p.sample}`.toLowerCase().includes(w)));
  const flip = (k: 'symbols' | 'fonts') => (v: boolean) => {
    kept[k] = v;
    setKeep({ ...kept });
  };
  return (
    <>
      <p className="lead">Pick a look to start from. It keeps your wording and your base, and every part of it can be changed in the other tabs.</p>
      <input className="search" type="search" placeholder="Search: Necron, knight, Star Wars…" aria-label="Search presets" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="row">
        <button onClick={() => start(BLANK)}>Blank plate</button>
        <button className="go" onClick={roll}>Random plate</button>
      </div>
      <details className="fold">
        <summary>What random keeps</summary>
        <Toggle label="My symbols" value={keep.symbols} on={flip('symbols')} />
        <Toggle label="My fonts" value={keep.fonts} on={flip('fonts')} />
      </details>
      {!hits.length && <p className="empty">No preset matches “{q}”. Its symbol may still be in the library under Decorations.</p>}
      {GROUPS.map((g) => {
        const list = hits.filter((p) => p.group === g);
        return list.length > 0 && (
          <Section key={g} title={g}>
            <div className="looks">{list.map((p) => (
              <button key={p.name} aria-pressed={p.name === now} onClick={() => start(p)}>
                {lookPic(p.name) ? <img src={lookPic(p.name)} alt="" loading="lazy" width={480} height={106} /> : <span className="nopic" style={{ background: p.paint.plate.c, color: p.paint.name.c }}>{p.sample}</span>}
                <b>{p.name}</b>
              </button>
            ))}</div>
          </Section>
        );
      })}
    </>
  );
}

// ------------------------------------------------------------------ name

const RELIEFS: [Line['relief'], string][] = [['flat', 'Flat'], ['bevel', 'Bevel'], ['round', 'Round'], ['chisel', 'Chisel'], ['outline', 'Outline']];
const lineName = (i: number) => (i === 0 ? 'Name' : i === 1 ? 'Second line' : `Line ${i + 1}`);

/** Says so when the letters had to shrink, and offers the way out. */
function Shrunk() {
  const info = useBuilt((s) => s.plate?.info);
  const height = useForge((s) => s.design.plate.height);
  if (!info || info.k > 0.8) return null;
  const need = Math.ceil(info.roomy * 10) / 10;
  return (
    <div className="shrunk">
      <p>There is only room for the letters at {Math.round(info.k * 100)}% of the size you set.</p>
      {need > height + 0.05 ? <button onClick={() => edit.plate({ height: need })}>Make the plate {need} mm tall</button> : <p>Try a narrower font, a shorter name or a bigger base.</p>}
    </div>
  );
}

export function NamePanel() {
  const d = useDesign();
  const picked = useForge((s) => s.line);
  const pick = useForge((s) => s.selectLine);
  const l = d.lines.find((x) => x.id === picked) ?? d.lines[0];
  const i = d.lines.indexOf(l);
  const set = (p: Partial<Line>) => edit.line(l.id, p);
  const F = d.field;
  const deepest = -(d.plate.thickness - MIN_WALL);
  return (
    <>
      <div className="lines">{d.lines.map((x, k) => (
        <div key={x.id} className="line" aria-current={x === l || undefined}>
          <label>{lineName(k)}
            <input value={x.text} maxLength={80} placeholder={k ? 'Rank, chapter, motto…' : 'Type a name'} onFocus={() => pick(x.id)} onChange={(e) => edit.line(x.id, { text: e.target.value })} />
          </label>
          {d.lines.length > 1 && <span className="order">
            <button className="icon" aria-label={`Move ${lineName(k)} up`} title="Move up" disabled={!k} onClick={() => edit.moveLine(x.id, -1)}>↑</button>
            <button className="icon" aria-label={`Move ${lineName(k)} down`} title="Move down" disabled={k === d.lines.length - 1} onClick={() => edit.moveLine(x.id, 1)}>↓</button>
            <button className="icon" aria-label={`Remove ${lineName(k)}`} title="Remove" onClick={() => edit.removeLine(x.id)}>✕</button>
          </span>}
        </div>
      ))}</div>
      {d.lines.length < 6 && <button className="wide" onClick={edit.addLine}>Add a line</button>}
      <Shrunk />

      <Section title={d.lines.length > 1 ? `${lineName(i)}: letters` : 'Letters'}>
        <Slider label="Size" value={l.size} min={0.8} max={8} most={30} on={(size) => set({ size })} hint={d.plate.shrink ? 'Height of a capital. Letters get smaller by themselves if the plate has no room.' : 'Height of a capital.'} />
        <Toggle label="All capitals" value={l.caps} on={(caps) => set({ caps })} />
        <Slider label="Letter spacing" value={l.spacing} min={-0.3} max={2} step={0.02} on={(spacing) => set({ spacing })} />
        <Slider label="Boldness" value={l.weight} min={-0.1} max={0.25} step={0.01} on={(weight) => set({ weight })} hint="Thickens or thins every stroke." />
      </Section>
      <Section title={d.lines.length > 1 ? `${lineName(i)}: carving` : 'Carving'}>
        <Segments label="Letters are" value={l.through ? 'through' : l.height < 0 ? 'sunk' : 'raised'} options={[['raised', 'Raised'], ['sunk', 'Engraved'], ['through', 'Cut through']]}
          on={(v) => set(v === 'through' ? { through: true } : { through: false, height: (v === 'sunk' ? -1 : 1) * Math.min(Math.abs(l.height), v === 'sunk' ? -deepest : 9) })} />
        {!l.through && <>
          <Tiles label="Letter shape" cols={5} value={l.relief} options={RELIEFS} on={(relief) => set({ relief })} render={(k) => <ReliefThumb kind={k} sunk={l.height < 0} />} />
          <Slider label={l.height < 0 ? 'Depth' : 'Height'} value={Math.abs(l.height)} min={0.05} max={l.height < 0 ? -deepest : 1.5} step={0.01} on={(v) => set({ height: l.height < 0 ? -v : v })} />
          {['bevel', 'round', 'chisel'].includes(l.relief) && <Slider label="Softness" value={l.soft} min={0.1} max={1} unit="" on={(soft) => set({ soft })} />}
          {d.surface.pattern !== 'smooth' && <Slider label="Clear of the texture" value={l.gap} min={0} max={1.2} on={(gap) => set({ gap })} />}
        </>}
        {l.through && <p className="hint">Cuts a stencil right through the plate. The middles of letters such as O drop out unless the font is a stencil one.</p>}
      </Section>
      <Section title={d.lines.length > 1 ? `${lineName(i)}: place` : 'Place'}>
        <Segments label="Line up" value={l.align} options={[['left', 'Left'], ['middle', 'Middle'], ['right', 'Right']]} on={(align) => set({ align })} />
        <Slider label="Move across" value={l.x} min={-15} max={15} most={100} on={(x) => set({ x })} />
        <Slider label="Move up" value={l.y} min={-3} max={3} most={30} on={(y) => set({ y })} hint="You can also drag the letters on the plate." />
        {(l.x !== 0 || l.y !== 0) && <button onClick={() => set({ x: 0, y: 0 })}>Put back in the middle</button>}
      </Section>
      {d.lines.length > 1 && <Section title="Between the lines">
        <Slider label="Space between" value={d.plate.leading} min={0} max={3} on={(leading) => edit.plate({ leading })} />
        <Segments label="Rule" value={d.rule} options={[['none', 'None'], ['between', 'Between'], ['beside', 'Beside'], ['diamond', 'Pointed']] as [Rule, string][]} on={(rule) => edit.design({ rule })} />
      </Section>}
      <Section title="Panel behind the name" open={F.shape !== 'none'}>
        <Tiles label="Panel shape" value={F.shape} options={[['none', 'None'], ['bar', 'Bar'], ['round', 'Rounded'], ['chamfer', 'Cut corners'], ['notch', 'Notched'], ['ribbon', 'Ribbon'], ['torn', 'Torn']] as [Field['shape'], string][]}
          on={(shape) => edit.field({ shape })} render={(k) => <FieldThumb shape={k} sunk={F.height < 0} />} />
        {F.shape !== 'none' && <>
          <Slider label="Height" value={F.height} min={deepest} max={1} step={0.01} on={(height) => edit.field({ height })} hint="Below zero sinks it into the plate." />
          <Segments label="Length" value={F.wide} options={[['name', 'Fits the name'], ['full', 'Full width']]} on={(wide) => edit.field({ wide })} />
          {F.wide === 'name' && <Slider label="Room at the sides" value={F.padX} min={0} max={4} on={(padX) => edit.field({ padX })} />}
          <Slider label="Room above and below" value={F.padY} min={0} max={2} on={(padY) => edit.field({ padY })} />
          <Slider label="Raised border" value={F.edge} min={0} max={0.6} step={0.01} on={(edge) => edit.field({ edge })} />
        </>}
      </Section>
    </>
  );
}

// ------------------------------------------------------------------ fonts

export function FontsPanel() {
  const d = useDesign();
  const picked = useForge((s) => s.line);
  const pick = useForge((s) => s.selectLine);
  const say = useForge((s) => s.say);
  const [, again] = useState(0);
  const l = d.lines.find((x) => x.id === picked) ?? d.lines[0];
  const [all, setAll] = useState(false);
  const choose = (font: string) => (all ? edit.design({ lines: d.lines.map((x) => ({ ...x, font })) }) : edit.line(l.id, { font }));
  const show = (l.caps ? l.text.toUpperCase() : l.text).trim().slice(0, 26) || 'Your name';
  const take = async (f?: File | null) => {
    if (!f) return;
    try {
      const e = await importFont(f);
      choose(e.id);
      again((n) => n + 1);
    } catch (e) {
      say((e as Error).message, true);
    }
  };
  const list = (title: string, fonts: typeof FONTS) => fonts.length > 0 && (
    <Section key={title} title={title}>
      <div className="fontlist" role="radiogroup" aria-label={title}>{fonts.map((f) => (
        <button key={f.id} role="radio" aria-checked={l.font === f.id} onClick={() => choose(f.id)}>
          <b style={{ fontFamily: `"${cssFamily(f.id)}"`, fontWeight: cssWeight(f.id) }}>{show}</b><span>{f.name}</span>
        </button>
      ))}</div>
    </Section>
  );
  return (
    <>
      {d.lines.length > 1 && <Segments label="Font for" value={all ? 'all' : l.id} options={[...d.lines.map((x, i): [string, string] => [x.id, x.text.trim().slice(0, 14) || lineName(i)]), ['all', 'All']]}
        on={(v) => { setAll(v === 'all'); if (v !== 'all') pick(v); }} />}
      <label className="file">Use a font of your own
        <input type="file" accept=".ttf,.otf,.woff,font/*" onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      {list('Yours', ownFonts())}
      {FONT_GROUPS.map((g) => list(g, FONTS.filter((f) => f.group === g)))}
      {findFont(l.font)?.id === 'aurebesh' && <p className="hint">Aurebesh writes each letter as a Star Wars character, so the plate still spells your name.</p>}
    </>
  );
}

// ------------------------------------------------------------------ base

function BaseIcon({ shape }: { shape: BaseShape }) {
  const hex = Array.from({ length: 6 }, (_, i) => `${20 + 13 * Math.cos((i * Math.PI) / 3)},${13 + 9.2 * Math.sin((i * Math.PI) / 3)}`).join(' ');
  return (
    <svg className="baseicon" viewBox="0 0 40 28" aria-hidden>
      {shape === 'round' && <ellipse cx="20" cy="13" rx="13" ry="9.200" />}
      {shape === 'oval' && <ellipse cx="20" cy="13" rx="17.500" ry="9" />}
      {shape === 'square' && <path d="M12 5h16l4 16H8Z" />}
      {shape === 'rect' && <path d="M6 7h28l4 13H2Z" />}
      {shape === 'polygon' && <polygon points={hex} />}
      {shape === 'flat' && <rect x="4" y="9" width="32" height="9" rx="1" />}
    </svg>
  );
}

export function BasePanel() {
  const { base: b, plate } = useDesign();
  const show = useForge((s) => s.showBase);
  const setShow = useForge((s) => s.setShowBase);
  const two = b.shape === 'oval' || b.shape === 'rect';
  const choose = (shape: BaseShape) => {
    if (shape === b.shape) return;
    const list = BASES[shape];
    // stay as close as possible to the size it already is
    const near = list.length ? list.reduce((p, q) => (Math.abs(q.size[0] - b.size[0]) < Math.abs(p.size[0] - b.size[0]) ? q : p)).size : b.size;
    edit.base({ shape, size: shape === 'flat' ? b.size : [...near] });
  };
  const max = Math.min(...b.size) - 4;
  return (
    <>
      <Section title="Shape">
        <Tiles label="Base shape" cols={3} value={b.shape} options={SHAPES} on={choose} render={(k) => <BaseIcon shape={k} />} />
        {b.shape === 'flat' && <p className="hint">A flat plaque with nothing behind it: for display stands, boxes, movement trays or shelves. Set its size under Plate.</p>}
      </Section>
      {b.shape !== 'flat' && <>
        <Section title="Size">
          <div className="chips" role="group" aria-label="Common sizes">{BASES[b.shape].map((p) => (
            <button key={p.label} aria-pressed={p.size[0] === b.size[0] && (!two || p.size[1] === b.size[1])} onClick={() => edit.base({ size: [...p.size], height: Math.max(...p.size) <= 65 ? 4 : 5 })}>{p.label}{p.note && <small>{p.note}</small>}</button>
          ))}</div>
          <Slider label={two ? 'Width' : b.shape === 'polygon' ? 'Across the flats' : b.shape === 'round' ? 'Diameter' : 'Side'} value={b.size[0]} min={15} max={200} most={400} step={0.5} on={(v) => edit.base({ size: [v, two ? b.size[1] : v] })} />
          {two && <Slider label="Depth" value={b.size[1]} min={15} max={200} most={400} step={0.5} on={(v) => edit.base({ size: [b.size[0], v] })} />}
          {b.shape === 'polygon' && <Slider label="Sides" value={b.sides} min={3} max={12} step={1} unit="" on={(sides) => edit.base({ sides })} />}
          {two && b.size[0] !== b.size[1] && <button onClick={() => edit.base({ size: [b.size[1], b.size[0]] })}>Turn it sideways</button>}
        </Section>
        <Section title="Edge">
          <Slider label="Height" value={b.height} min={2} max={12} most={60} step={0.1} on={(height) => edit.base({ height })} />
          <Slider label="Narrower at the top by" value={b.inset} min={0} max={Math.max(1, Math.min(12, max))} step={0.1} on={(inset) => edit.base({ inset })} hint="The difference between the bottom and the top across the whole base. Zero makes the sides straight." />
          <p className="hint">These start at typical values. For a snug fit, measure your own base with calipers: across the bottom, across the top, and its height.</p>
          {plate.height > slopeOf(b) + 0.4 && <p className="hint">The plate is taller than this edge, so it will stand up above the base.</p>}
        </Section>
      </>}
      {b.shape !== 'flat' && <Toggle label="Show the base" value={show} on={setShow} />}
    </>
  );
}

// ------------------------------------------------------------------ plate

export function PlatePanel() {
  const d = useDesign();
  const p = d.plate;
  const set = edit.plate;
  const info = useBuilt((s) => s.plate?.info);
  const flat = d.base.shape === 'flat';
  const slope = Math.round(slopeOf(d.base) * 10) / 10;
  const moved = p.angle !== 0 || p.shift !== 0 || p.lift !== 0;
  const faces = d.base.shape === 'round' || d.base.shape === 'oval' ? null : d.base.shape === 'polygon' ? d.base.sides : 4;
  return (
    <>
      <Section title="Size">
        <Segments label="Width" value={p.fit} options={[['name', 'Fits the name'], ['fixed', 'Set by hand']]} on={(fit) => set({ fit, width: Math.round((info?.W ?? p.width) * 10) / 10 })} />
        {p.fit === 'fixed'
          ? <Slider label="Width" value={p.width} min={5} max={flat ? 200 : Math.max(60, Math.max(...d.base.size) * 1.4)} most={500} step={0.5} on={(width) => set({ width })} />
          : <Slider label="Room beside the name" value={p.padding} min={0} max={10} on={(padding) => set({ padding })} />}
        <Slider label="Height" value={p.height} min={2} max={flat ? 60 : 16} most={60} step={0.1} on={(height) => set({ height })} />
        {!flat && Math.abs(p.height - slope) > 0.05 && <button onClick={() => set({ height: slope, lift: 0 })}>Match the base’s edge, {slope} mm</button>}
        <Slider label="Thickness" value={p.thickness} min={0.5} max={3} most={6} on={(thickness) => set({ thickness })} />
        <Toggle label="Shrink letters that do not fit" value={p.shrink} on={(shrink) => set({ shrink })} />
      </Section>
      {!flat && <Section title="Place">
        {faces
          ? <Slider label="Side of the base" value={Math.round(p.angle / (360 / faces))} min={0} max={faces - 1} step={1} unit="" on={(k) => set({ angle: k * (360 / faces) })} hint="0 is the front." />
          : <Slider label="Round the base" value={p.angle} min={-180} max={180} step={1} unit="°" on={(angle) => set({ angle })} hint="0 is the front of the base." />}
        <Slider label="Along the edge" value={p.shift} min={-30} max={30} most={200} on={(shift) => set({ shift })} />
        <Slider label="Up the edge" value={p.lift} min={-4} max={8} most={60} on={(lift) => set({ lift })} hint="It never goes below the table." />
        {moved && <button onClick={() => set({ angle: 0, shift: 0, lift: 0 })}>Centre on the front</button>}
      </Section>}
      <Section title="Joining the base" open={p.blend || p.lip}>
        <Toggle label="Thin out towards the edges" value={p.blend} on={(blend) => set({ blend })} hint="The plate melts into the base instead of standing off it." />
        {!flat && <>
          <Toggle label="Lip over the top" value={p.lip} on={(lip) => set({ lip, ...(lip && p.height < slope + 0.5 ? { height: Math.round((slope + 0.8) * 10) / 10, lift: 0.4 } : {}) })} hint="Hooks over the base, so it lines itself up and holds better." />
          {p.lip && <>
            <Slider label="Lip reaches in" value={p.lipDepth} min={0.5} max={5} on={(lipDepth) => set({ lipDepth })} />
            <Slider label="Lip height" value={p.lipHeight} min={0.3} max={2} on={(lipHeight) => set({ lipHeight })} />
          </>}
          <Slider label="Gap for glue" value={p.gap} min={0} max={0.5} step={0.01} on={(gap) => set({ gap })} />
        </>}
      </Section>
    </>
  );
}

// ------------------------------------------------------------------ texture

const PATTERNS: [string, [Pattern, string][]][] = [
  ['Materials', [['smooth', 'Smooth'], ['hammered', 'Hammered'], ['stone', 'Stone'], ['planks', 'Planks'], ['parchment', 'Parchment'], ['pitted', 'Pitted'], ['brushed', 'Brushed'], ['cracks', 'Cracked']]],
  ['Armour', [['scales', 'Scales'], ['feathers', 'Feathers'], ['chainmail', 'Chainmail'], ['hex', 'Hexes'], ['quilt', 'Quilted'], ['plates', 'Plating'], ['weave', 'Weave'], ['ribs', 'Ribs'], ['bands', 'Bands']]],
  ['Machine', [['tread', 'Tread plate'], ['grille', 'Grille'], ['circuit', 'Circuitry'], ['greeble', 'Hull panels'], ['hazard', 'Hazard'], ['checker', 'Checks']]],
  ['Alien and arcane', [['glyphs', 'Glyphs'], ['runes', 'Runes'], ['chitin', 'Chitin'], ['sinew', 'Sinew'], ['flow', 'Flowing']]],
  ['Heraldic', [['halved', 'Halved'], ['quartered', 'Quartered'], ['pale', 'Stripe'], ['bend', 'Sashes'], ['saltire', 'Lattice'], ['chevron', 'Chevrons']]],
  ['Pieces', [['studs', 'Studs'], ['spikes', 'Spikes'], ['rivets', 'Rivets'], ['icon', 'Symbol']]],
];
const SHUFFLED = new Set<Pattern>(['cracks', 'hammered', 'circuit', 'runes', 'stone', 'planks', 'parchment', 'pitted', 'brushed', 'greeble', 'glyphs', 'sinew', 'flow', 'chitin']);

export function TexturePanel() {
  const d = useDesign();
  const s = d.surface;
  const deepest = -(d.plate.thickness - MIN_WALL);
  const set = edit.surface;
  const choose = (pattern: Pattern) => set({ pattern, ...patternDefaults(pattern) });
  return (
    <>
      {s.pattern !== 'smooth' && <Section title="Adjust">
        {s.pattern === 'icon' && <ArtPicker art={s.art} label="Repeated symbol" on={(art) => set({ art })} />}
        {!['halved', 'quartered'].includes(s.pattern) && <Slider label="Size" value={s.size} min={0.4} max={6} most={40} on={(size) => set({ size })} />}
        <Slider label="Height" value={s.height} min={deepest} max={1} step={0.01} on={(height) => set({ height })} hint="Below zero carves it into the plate." />
        <Slider label="Turn" value={s.rotation} min={-90} max={90} step={1} unit="°" on={(rotation) => set({ rotation })} />
        <Slider label="Clear of the rims" value={s.margin} min={0} max={1.5} on={(margin) => set({ margin })} />
        {SHUFFLED.has(s.pattern) && !LAYOUTS.has(s.pattern) && <button onClick={() => set({ seed: s.seed + 1 })}>Shuffle it</button>}
      </Section>}
      {PATTERNS.map(([title, list]) => (
        <Section key={title} title={title}><Tiles label={title} cols={3} value={s.pattern} options={list} on={choose} render={(k) => <PatternThumb kind={k} />} /></Section>
      ))}
      <Section title="Battle damage" open={s.scratches + s.dents + s.bullets + s.chips > 0}>
        <Slider label="Scratches" value={s.scratches} min={0} max={60} step={1} unit="" on={(scratches) => set({ scratches })} />
        <Slider label="Dents" value={s.dents} min={0} max={20} step={1} unit="" on={(dents) => set({ dents })} />
        <Slider label="Bullet holes" value={s.bullets} min={0} max={15} step={1} unit="" on={(bullets) => set({ bullets })} />
        <Slider label="Chipped rims" value={s.chips} min={0} max={40} step={1} unit="" on={(chips) => set({ chips })} />
        <Slider label="Depth" value={s.wearDepth} min={0.05} max={0.5} step={0.01} on={(wearDepth) => set({ wearDepth })} />
        <button onClick={() => set({ seed: s.seed + 1 })}>Shuffle the damage</button>
      </Section>
    </>
  );
}

// ------------------------------------------------------------------ rims and corners

const PROFILES: [Profile, string][] = [['none', 'None'], ['flat', 'Flat'], ['bevel', 'Bevelled'], ['round', 'Rounded'], ['stepped', 'Stepped'], ['channel', 'Channel'], ['double', 'Twin bead'], ['rope', 'Rope'], ['chain', 'Chain']];
const EDGES: [EdgeCut, string][] = [['straight', 'Straight'], ['crenel', 'Castle'], ['teeth', 'Teeth'], ['scallop', 'Scalloped']];
const FIXED: [Detail, string][] = [
  ['none', 'Plain'], ['rivets', 'Rivets'], ['bolts', 'Bolts'], ['spikes', 'Spikes'], ['squares', 'Studs'], ['diamonds', 'Diamonds'],
  ['straps', 'Straps'], ['skulls', 'Skulls'], ['icon', 'Symbol'],
];
const RUNNING: [Detail, string][] = [
  ['beads', 'Pearls'], ['notches', 'Ridges'], ['panels', 'Bars'], ['zigzag', 'Dog teeth'], ['chevrons', 'Chevrons'], ['hazard', 'Hazard'],
  ['wave', 'Wave'], ['leaves', 'Leaves'], ['meander', 'Greek key'], ['runes', 'Runes'],
];

function TrimBody({ t, set, what, at }: { t: Trim; set: (p: Partial<Trim>) => void; what: string; at: 'rim' | 'end' }) {
  const pieces = PIECES.has(t.detail);
  const pick = (detail: Detail) => set({ detail, ...detailDefaults(detail, t.width, at) });
  const least = leastWidth(t.detail);
  return (
    <>
      <Section title="Trim">
        <Tiles label="Trim shape" cols={3} value={t.profile} options={PROFILES} on={(profile) => set({ profile, ...(isCord(profile) && !isCord(t.profile) ? { width: Math.max(0.6, t.width), height: 0.42 } : {}) })} render={(k) => <TrimThumb profile={k} />} />
        {t.profile === 'none' && <p className="hint">Nothing runs along {what}. Pick a shape to add a trim, then decorate it.</p>}
        {t.profile !== 'none' && <>
          <Slider label="Width" value={t.width} min={0.2} max={3} most={10} on={(width) => set({ width })} />
          <Slider label="Height" value={t.height} min={0.05} max={1.5} on={(height) => set({ height })} />
        </>}
      </Section>
      {t.profile !== 'none' && !isCord(t.profile) && <>
        <Section title="Decoration">
          <Tiles label="Fixed along the trim" cols={3} value={t.detail} options={FIXED} on={pick} render={(k) => <DetailThumb detail={k} at={at} />} />
          <Tiles label="Running along it" cols={3} value={t.detail} options={RUNNING} on={pick} render={(k) => <DetailThumb detail={k} at={at} />} />
          {t.detail === 'icon' && <ArtPicker art={t.detailArt} label="Symbol along the trim" on={(detailArt) => set({ detailArt })} />}
          {t.detail !== 'none' && <>
            {t.width < least - 0.01 && <p className="hint warn">This needs a trim at least {least} mm wide to print clearly. <button className="link" onClick={() => pick(t.detail)}>Widen it</button></p>}
            <Slider label={pieces ? 'Size' : 'Length of each'} value={t.detailSize} min={0.4} max={pieces ? 2.5 : 5} on={(detailSize) => set({ detailSize })} hint={BANDS.has(t.detail) ? 'Whole ones are fitted to the edge, never finer than will print.' : undefined} />
            {pieces && <Slider label="Spacing" value={t.detailGap} min={0.6} max={12} on={(detailGap) => set({ detailGap })} />}
            <Slider label="Height" value={t.detailHeight} min={-0.4} max={0.8} step={0.01} on={(detailHeight) => set({ detailHeight })} hint="Below zero carves it in." />
          </>}
        </Section>
        <Section title="Inner edge" open={t.edge !== 'straight'}>
          <Tiles label="Inner edge" value={t.edge} options={EDGES} on={(edge) => set({ edge })} render={(k) => <TrimThumb edge={k} />} />
          {t.edge !== 'straight' && <>
            <Slider label="Length of each" value={t.edgeSize} min={0.4} max={4} on={(edgeSize) => set({ edgeSize })} />
            <Slider label="Reach" value={t.edgeDepth} min={0.1} max={1.5} on={(edgeDepth) => set({ edgeDepth })} />
          </>}
        </Section>
      </>}
    </>
  );
}

const SKY: [Skyline, string][] = [
  ['straight', 'Straight'], ['arch', 'Arch'], ['gable', 'Gable'], ['dome', 'Swell'], ['step', 'Step'], ['steps', 'Steps'],
  ['battlement', 'Castle'], ['spikes', 'Spikes'], ['scallop', 'Scallops'], ['wave', 'Wave'], ['torn', 'Torn'],
];

export function RimPanel({ which }: { which: 'top' | 'bottom' }) {
  const d = useDesign();
  const r = d[which];
  const other = which === 'top' ? 'bottom' : 'top';
  const set = (p: Partial<Rim>) => edit.rim(which, p);
  const mid = CENTRED.has(r.skyline);
  return (
    <>
      <div className="row">
        <button onClick={() => edit.rim(other, r)}>Copy to {other} rim</button>
        <button onClick={() => edit.trimAll(trimOf(r))}>Same trim all round</button>
      </div>
      <Section title="Outline">
        <Tiles label={`Outline of the ${which}`} value={r.skyline} options={SKY} on={(skyline) => set({ skyline, rise: Math.min(r.rise, 0.8) })} render={(k) => <SkyThumb kind={k} low={which === 'bottom'} />} />
        {r.skyline !== 'straight' && <>
          <Slider label={mid ? (which === 'top' ? 'Rises by' : 'Cuts in by') : 'Depth'} value={r.rise} min={0.1} max={4} most={20} on={(rise) => set({ rise })} />
          {mid ? <Slider label="Share of the plate" value={Math.round(r.span * 100)} min={10} max={100} step={1} unit="%" on={(v) => set({ span: v / 100 })} /> : <Slider label="Length of each" value={r.pitch} min={0.5} max={8} on={(pitch) => set({ pitch })} />}
        </>}
      </Section>
      <TrimBody t={r} set={set} what={`the ${which}`} at="rim" />
      <Section title="Middle block" open={r.block}>
        <Toggle label="Raised block in the middle" value={r.block} on={(block) => set({ block })} hint="A good spot for a small symbol." />
        {r.block && <>
          <Slider label="Width" value={r.blockWidth} min={1} max={20} on={(blockWidth) => set({ blockWidth })} />
          <Slider label="Reaches past the trim" value={r.blockDrop} min={0} max={3} on={(blockDrop) => set({ blockDrop })} />
          <Slider label="Height" value={r.blockHeight} min={0.05} max={1} on={(blockHeight) => set({ blockHeight })} />
        </>}
      </Section>
    </>
  );
}

const ENDS: [EndShape, string][] = [
  ['square', 'Square'], ['round', 'Rounded'], ['chamfer', 'Cut'], ['notch', 'Notched'], ['scoop', 'Scooped'], ['shoulder', 'Stepped'],
  ['point', 'Pointed'], ['swallow', 'Swallowtail'], ['slant', 'Slanted'], ['bracket', 'Bracket'], ['tab', 'Tab'], ['scroll', 'Scroll'],
  ['fang', 'Horned'], ['gear', 'Cog'], ['wave', 'Wavy'], ['torn', 'Torn'],
];
const STUDS: [Stud, string][] = [['none', 'None'], ['rivets', 'Rivet'], ['bolts', 'Bolt'], ['spikes', 'Spike'], ['squares', 'Stud'], ['diamonds', 'Diamond'], ['skulls', 'Skull'], ['icon', 'Symbol']];

export function CornersPanel() {
  const d = useDesign();
  const side = useForge((s) => s.side);
  const setSide = useForge((s) => s.setSide);
  const e = side === 'right' ? d.right : d.left;
  const differ = side === 'both' && JSON.stringify(d.left) !== JSON.stringify(d.right);
  const set = (p: Partial<End>) => edit.end(p);
  const shape = (k: EndShape) => {
    // a scroll is a rounded roll as wide as its cut
    if (k === 'scroll') return set({ shape: k, cut: 1.1, profile: 'round', width: 1.1, height: 0.75, edge: 'straight', detail: 'none' });
    const from = e.shape === 'scroll' && e.profile === 'round' ? { profile: d.top.profile, width: d.top.width, height: d.top.height } : {};
    const cut = k === 'point' ? 2 : k === 'wave' || k === 'torn' ? 0.6 : CORNERED.has(k) ? 0.9 : 1.2;
    set({ shape: k, cut, ...from });
  };
  const rims = d.top.profile !== 'none' || d.bottom.profile !== 'none';
  return (
    <>
      <Segments label="Change" value={side} options={[['both', 'Both ends'], ['left', 'Left only'], ['right', 'Right only']]} on={setSide} />
      {differ && <p className="hint">The two ends are different. A change here goes to both; everything you leave alone stays as it is.</p>}
      {side !== 'both' && <button onClick={() => edit.design(side === 'left' ? { right: d.left } : { left: d.right })}>Copy this end to the {side === 'left' ? 'right' : 'left'}</button>}
      <Section title="Shape">
        <Tiles label="End shape" value={e.shape} options={ENDS} on={shape} render={(k) => <EndThumb kind={k} />} />
        {e.shape !== 'square' && <Slider label={e.shape === 'scroll' ? 'Width of the roll' : 'Depth'} value={e.cut} min={0.2} max={CORNERED.has(e.shape) ? Math.max(1, d.plate.height / (e.which === 'both' ? 2 : 1)) : 6} most={20} on={(cut) => set(e.shape === 'scroll' ? { cut, width: cut } : { cut })} />}
        {(CORNERED.has(e.shape) || e.shape === 'slant') && <Segments label="Corners" value={e.which} options={e.shape === 'slant' ? [['both', 'Lean in'], ['bottom', 'Lean out']] : [['both', 'Both'], ['top', 'Top'], ['bottom', 'Bottom']]} on={(which) => set({ which })} />}
      </Section>
      {rims && e.profile !== 'none' && e.shape !== 'scroll' && <Segments label="Where trims meet" value={d.corners} options={[['joined', 'Mitred'], ['rims', 'Rims run on'], ['ends', 'Ends run on']]} on={(corners) => edit.design({ corners })} />}
      <TrimBody t={e} set={set} what="the ends" at="end" />
      <Section title="Corner pieces" open={e.stud !== 'none'}>
        <Tiles label="Corner piece" value={e.stud} options={STUDS} on={(stud) => set({ stud })} render={(k) => <StudThumb kind={k} />} />
        {e.stud === 'icon' && <ArtPicker art={e.studArt} label="Corner symbol" on={(studArt) => set({ studArt })} />}
        {e.stud !== 'none' && <>
          <Segments label="Where" value={e.studAt} options={[['corners', 'In each corner'], ['middle', 'Middle of the end']]} on={(studAt) => set({ studAt })} />
          <Slider label="Size" value={e.studSize} min={0.3} max={4} on={(studSize) => set({ studSize })} />
          <Slider label="In from the edge" value={e.studIn} min={0.2} max={6} on={(studIn) => set({ studIn })} />
          <Slider label="Height" value={e.studHeight} min={-0.4} max={1.2} step={0.01} on={(studHeight) => set({ studHeight })} />
        </>}
      </Section>
    </>
  );
}

// ------------------------------------------------------------------ decorations

const SHAPING: [Relief, string][] = [['flat', 'Flat'], ['bevel', 'Bevel'], ['round', 'Round'], ['chisel', 'Chisel'], ['outline', 'Outline']];
const BACKS: [SymbolLayer['back'], string][] = [['none', 'None'], ['circle', 'Disc'], ['ring', 'Ring'], ['shield', 'Shield'], ['square', 'Square'], ['diamond', 'Diamond'], ['hex', 'Hexagon']];
const HOLDS: [Hold, string][] = [['left', 'Left end'], ['both', 'Both ends'], ['right', 'Right end'], ['middle', 'Free']];

export function SymbolsPanel() {
  const d = useDesign();
  const selected = useForge((s) => s.selected);
  const [open, setOpen] = useState<'symbol' | 'gear' | 'own' | 'swap' | null>(null);
  const s = d.symbols.find((x) => x.id === selected);
  // open on the topmost one, so there is something to change straight away
  useEffect(() => {
    const f = useForge.getState();
    const { symbols } = f.design;
    if (symbols.length && !symbols.some((x) => x.id === f.selected)) f.select(symbols[symbols.length - 1].id);
  }, []);
  const set = (p: Partial<SymbolLayer>) => s && edit.symbol(s.id, p);
  const deepest = -(d.plate.thickness - MIN_WALL);
  // new pieces go where there is still room
  const spot = (): Partial<SymbolLayer> => {
    const at = (h: Hold) => d.symbols.some((x) => !x.hidden && (x.hold === h || x.hold === 'both'));
    const size = Math.round(Math.min(d.plate.height * 0.68, 12) * 10) / 10;
    return { size, hold: !d.symbols.length ? 'both' : !at('left') ? 'left' : !at('right') ? 'right' : 'middle' };
  };
  const add = (art: Art) => edit.addSymbol(art, isGear(art) ? { hold: spot().hold } : spot());
  const flat = s && !isGear(s.art);
  const photo = s?.art.kind === 'image' ? s.art : null;
  const model = s?.art.kind === 'model' ? s.art : null;
  return (
    <>
      <div className="row">
        <button className="go" onClick={() => setOpen('symbol')}>Add a symbol</button>
        <button className="go" onClick={() => setOpen('gear')}>Add a sculpt</button>
      </div>
      <button className="wide" onClick={() => setOpen('own')}>Import your own STL</button>
      {!d.symbols.length && <p className="empty">Nothing here yet. Symbols cover every Warhammer faction and thousands more. Sculpts are {GEAR.length} small 3D pieces: skulls and seals, dragons, ships, robots, flowers, helmets, gems and more.</p>}
      {d.symbols.length > 0 && <Layers list={d.symbols} />}
      {s && <>
        <Section title="Place">
          <Segments label="Hold to" value={s.hold} options={HOLDS} on={(hold) => set({ hold, x: 0 })} />
          <Slider label={s.hold === 'middle' ? 'Across' : 'In from the end'} value={s.x} min={s.hold === 'middle' ? -30 : -4} max={30} most={200} on={(x) => set({ x })} />
          <Slider label="Up" value={s.y} min={-6} max={6} most={60} on={(y) => set({ y })} />
          <Slider label="Size" value={s.size} min={0.8} max={12} most={40} on={(size) => set({ size })} />
          <Slider label="Turn" value={s.rotation} min={-180} max={180} step={1} unit="°" on={(rotation) => set({ rotation })} />
          <div className="row">
            <Toggle label="Mirrored" value={s.flip} on={(flip) => set({ flip })} />
            {s.hold === 'both' && <Toggle label="Facing pair" value={s.mirror} on={(mirror) => set({ mirror })} />}
          </div>
          <Toggle label="Stand out past the edge" value={s.proud} on={(proud) => set({ proud })} hint="The plate grows round the symbol instead of trimming it." />
          <div className="row">
            {(s.x !== 0 || s.y !== 0 || s.rotation !== 0) && <button onClick={() => set({ x: 0, y: 0, rotation: 0 })}>Straighten and centre</button>}
            <button onClick={() => edit.copySymbol(s.id)}>Duplicate</button>
            <button onClick={() => setOpen('swap')}>Swap artwork</button>
          </div>
          {s.art.kind === 'chapter' && s.size < BADGE_MIN - 0.4 && <p className="hint warn">Faction symbols need about {BADGE_MIN} mm for their finest lines to print.</p>}
        </Section>
        <Section title="Relief">
          {flat && <Tiles label="Symbol shape" cols={5} value={s.relief === 'depth' ? 'flat' : (s.relief as Exclude<Relief, 'depth'>)} options={SHAPING as [Exclude<Relief, 'depth'>, string][]} on={(relief) => set({ relief })} render={(k) => <ReliefThumb kind={k} sunk={s.height < 0} />} />}
          {flat
            ? <Slider label="Height" value={s.height} min={deepest} max={1.5} step={0.01} on={(height) => set({ height })} hint="Below zero carves it into the plate." />
            : <Slider label="Depth" value={Math.round(s.height * 100)} min={15} max={150} step={1} unit="%" on={(v) => set({ height: v / 100 })} hint="100% is as deep as it was sculpted." />}
          {flat && ['bevel', 'round', 'chisel'].includes(s.relief) && <Slider label="Softness" value={s.soft} min={0.1} max={1} unit="" on={(soft) => set({ soft })} />}
          {flat && <Slider label="Boldness" value={s.weight} min={-0.2} max={0.4} step={0.01} on={(weight) => set({ weight })} />}
          <Slider label="Stretch" value={s.stretch} min={0.5} max={2} unit="×" on={(stretch) => set({ stretch })} />
          {d.surface.pattern !== 'smooth' && <Slider label="Clear of the texture" value={s.gap} min={0} max={1.5} on={(gap) => set({ gap })} />}
          {model && <Tiles label="Painted as" cols={6} value={model.mat ?? 'steel'} options={MADE_OF} on={(mat) => set({ art: { ...model, mat } })} render={(m) => <i className="dot" style={{ background: coatOf(d.paint, m).c }} />} />}
          {photo && <>
            <Toggle label="Light parts stand up" value={photo.invert} on={(invert) => set({ art: { ...photo, invert } })} />
            <Toggle label="Use the greys as depth" value={photo.depth} on={(depth) => set({ art: { ...photo, depth }, relief: depth ? 'depth' : 'flat' })} />
            {!photo.depth && <Slider label="Cut-off" value={photo.threshold} min={0.05} max={0.95} step={0.01} unit="" on={(threshold) => set({ art: { ...photo, threshold } })} />}
          </>}
        </Section>
        <Section title="Backing" open={s.back !== 'none'}>
          <Tiles label="Backing" value={s.back} options={BACKS} on={(back) => set({ back })} render={(k) => <BackIcon kind={k} />} />
          {s.back !== 'none' && <>
            <Slider label="Size" value={s.backSize} min={0.8} max={2.5} unit="×" on={(backSize) => set({ backSize })} />
            <Slider label="Height" value={s.backHeight} min={deepest} max={1} step={0.01} on={(backHeight) => set({ backHeight })} />
          </>}
        </Section>
      </>}
      {open === 'symbol' && <Library title="Add a symbol" onPick={add} onClose={() => setOpen(null)} />}
      {(open === 'gear' || open === 'own') && <GearLibrary title="Add a sculpt" own={open === 'own'} onPick={add} onClose={() => setOpen(null)} />}
      {open === 'swap' && s && (isGear(s.art)
        ? <GearLibrary title="Swap this sculpt" onPick={(art) => set({ art })} onClose={() => setOpen(null)} />
        : <Library title="Swap this symbol" onPick={(art) => set({ art })} onClose={() => setOpen(null)} />)}
    </>
  );
}

function BackIcon({ kind }: { kind: SymbolLayer['back'] }) {
  const hex = useMemo(() => Array.from({ length: 6 }, (_, i) => `${20 + 11 * Math.cos((i * Math.PI) / 3)},${14 + 11 * Math.sin((i * Math.PI) / 3)}`).join(' '), []);
  return (
    <svg className="baseicon" viewBox="0 0 40 28" aria-hidden>
      {kind === 'none' && <path className="stroke" d="M13 7l14 14M27 7L13 21" />}
      {kind === 'circle' && <circle cx="20" cy="14" r="10.500" />}
      {kind === 'ring' && <circle className="stroke" cx="20" cy="14" r="9.500" />}
      {kind === 'shield' && <path d="M11 4h18v10c0 6-5 9-9 11-4-2-9-5-9-11Z" />}
      {kind === 'square' && <rect x="10.500" y="4.500" width="19" height="19" />}
      {kind === 'diamond' && <path d="M20 2l12 12-12 12L8 14Z" />}
      {kind === 'hex' && <polygon points={hex} />}
    </svg>
  );
}
