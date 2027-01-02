import { useEffect, useRef, useState, type ReactNode } from 'react';
import { printedOf, settled, startBuilding, useBuilt } from '../builder';
import { baseLabel } from '../data/bases';
import { cssFamily, cssWeight } from '../data/fonts';
import { sameShape } from '../design';
import { PRINTERS, PRINTER_IDS } from '../geometry/printlook';
import { restoreFonts } from '../fontfaces';
import { BLANK, PRESETS, firstDesign, presetId } from '../presets';
import { designFromHash, keepDraft, lastDraft } from '../storage';
import { edit, useForge, type Side, type Tab } from '../store';
import { Viewer, type View } from '../viewer';
import { MaterialsPanel, Swatches } from './Colours';
import { BasePanel, CornersPanel, FontsPanel, NamePanel, PlatePanel, PresetsPanel, RimPanel, SymbolsPanel, TexturePanel } from './panels';
import { SavePanel } from './SavePanel';

/** Every tab, with the part of a nameplate it changes picked out. The outline is 30 × 16. */
const TABS: [Tab, string, ReactNode][][] = [
  [['presets', 'Presets', <><path className="on" d="M1 1h8v6H1zM11 1h8v6h-8zM21 1h8v6h-8zM1 9h8v6H1zM11 9h8v6h-8zM21 9h8v6h-8z" /></>]],
  [
    ['name', 'Name', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M6 5h18v2.500H6zM9 9.500h12v2H9z" /></>],
    ['fonts', 'Fonts', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M9.500 12 13 4h1.800l3.500 8h-2.200l-.7-1.800h-3L11.700 12zm3.500-3.500h1.800L13.900 6zM19 12V6.500h2V12z" /></>],
  ],
  [
    ['base', 'Base', <><path className="on" d="M1 6c0-3 6-5 14-5s14 2 14 5v3c0 3-6 6-14 6S1 12 1 9z" /><path className="cut" d="M7 9.500c5 1.800 11 1.800 16 0V13c-5 1.600-11 1.600-16 0z" /></>],
    ['plate', 'Plate', <><rect className="on" x="1" y="3" width="28" height="10" /></>],
  ],
  [
    ['texture', 'Texture', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M4 4h4v3H4zM12 4h4v3h-4zM20 4h4v3h-4zM8 8h4v3H8zM16 8h4v3h-4zM24 8h2.500v3H24z" /></>],
    ['top', 'Top rim', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M1 1h28v4H1z" /></>],
    ['bottom', 'Bottom rim', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M1 11h28v4H1z" /></>],
    ['corners', 'Corners', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M1 1h7L4.500 4.500V11.500L8 15H1zM29 1h-7l3.500 3.500V11.500L22 15h7z" /></>],
    ['symbols', 'Decorations', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="m15 3 1.500 3.300 3.500.4-2.600 2.400.7 3.500-3.100-1.700-3.100 1.700.7-3.500L10 6.700l3.500-.4z" /></>],
  ],
  [
    ['materials', 'Materials', <><rect className="edge" x="1" y="1" width="28" height="14" /><path className="on" d="M1 1h14L8 15H1z" /><path className="half" d="M15 1h7l-7 14H8z" /></>],
    ['save', 'Save and print', <><path className="on" d="M13 1h4v6h4l-6 5-6-5h4zM3 13h24v2H3z" /></>],
  ],
];
const NAMES = Object.fromEntries(TABS.flat().map(([k, n]) => [k, n])) as Record<Tab, string>;
const VIEWS: [View, string][] = [['angle', 'Angle'], ['front', 'Front'], ['left', 'Left'], ['right', 'Right'], ['top', 'Top'], ['flat', 'Laid flat']];

export function App() {
  const { tab, setTab, design, painted, setPainted, printer, setPrinter, undo, redo, notice, selected, line, live, showBase } = useForge();
  const past = useForge((s) => s.past.length);
  const future = useForge((s) => s.future.length);
  const { plate, busy, error, design: shown } = useBuilt();
  const host = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const [colours, setColours] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [view, setView] = useState<View>('angle');
  const [strip, setStrip] = useState<ReturnType<Viewer['strip']>>(null);
  const first = design.lines[0];
  const flat = design.base.shape === 'flat';

  useEffect(() => {
    const open = (t: Tab, id?: string) => {
      const st = useForge.getState();
      if (t === 'symbols' && id) st.select(id);
      if ((t === 'name' || t === 'fonts') && id) st.selectLine(id);
      if (t === 'corners' && id) st.setSide(id as Side);
      st.setTab(t);
    };
    try {
      viewer.current = new Viewer(host.current!, open, printedOf);
    } catch {
      useBuilt.setState({ busy: false, error: 'This browser could not start 3D graphics. Try turning on hardware acceleration.' });
      return;
    }
    let stop = () => {};
    let off = false;
    // for the scripts that take pictures
    Object.assign(window, { forge: { viewer: viewer.current, store: useForge, built: useBuilt, settled, presets: PRESETS, blank: BLANK, presetId, firstDesign } });
    void (async () => {
      let start = firstDesign();
      await restoreFonts();
      try {
        start = designFromHash() ?? (await lastDraft().catch(() => null)) ?? start;
      } catch {
        useForge.getState().say('That share link is damaged, so a new plate was opened.', true);
      }
      if (off) return;
      useForge.setState({ design: start });
      stop = startBuilding();
    })();
    return () => {
      off = true;
      stop();
      viewer.current?.dispose();
    };
  }, []);

  useEffect(() => {
    if (plate && shown) viewer.current?.setPlate(plate, shown);
    // the shape and the design it came from always arrive together
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plate]);
  // new colours wait for the shape they belong to
  const showing = shown && !sameShape(shown, design) ? shown.paint : design.paint;
  useEffect(() => viewer.current?.setPaint(showing, painted), [showing, painted, plate]);
  useEffect(() => viewer.current?.setPrinter(printer), [printer]);
  useEffect(() => viewer.current?.showBase(showBase), [showBase]);
  useEffect(() => viewer.current?.refresh(), [plate, tab, selected, line]);
  useEffect(() => {
    const t = setTimeout(() => void keepDraft(design).catch(() => {}), 200);
    return () => clearTimeout(t);
  }, [design]);
  useEffect(() => {
    const flush = () => void keepDraft(useForge.getState().design).catch(() => {});
    addEventListener('pagehide', flush);
    return () => removeEventListener('pagehide', flush);
  }, []);
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    rail.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if ((t.tagName === 'INPUT' && !['range', 'checkbox'].includes((t as HTMLInputElement).type)) || document.querySelector('dialog[open]')) return;
      const st = useForge.getState();
      const ctrl = e.ctrlKey || e.metaKey;
      const k = e.key.toLowerCase();
      if (ctrl && k === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (ctrl && k === 'y') {
        e.preventDefault();
        redo();
        return;
      }
      const s = st.tab === 'symbols' ? st.design.symbols.find((x) => x.id === st.selected) : undefined;
      if (!s || ['INPUT', 'SELECT'].includes(t.tagName)) return;
      if (k === 'delete' || k === 'backspace') {
        e.preventDefault();
        edit.removeSymbol(s.id);
      } else if (k === 'escape') st.select(null);
      else if (ctrl && k === 'd') {
        e.preventDefault();
        edit.copySymbol(s.id);
      } else if (k.startsWith('arrow') && !t.closest('[role=radiogroup], .rail')) {
        e.preventDefault();
        const n = e.shiftKey ? 0.5 : 0.1;
        const way = s.hold === 'right' ? -1 : 1;
        const [dx, dy] = { arrowleft: [-n * way, 0], arrowright: [n * way, 0], arrowup: [0, n], arrowdown: [0, -n] }[k] ?? [0, 0];
        edit.symbol(s.id, { x: +(s.x + dx).toFixed(2), y: +(s.y + dy).toFixed(2) });
      }
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [undo, redo]);

  // the button over the unrolled plate follows it as the window or the plate changes
  useEffect(() => {
    const place = () => setStrip(viewer.current?.strip() ?? null);
    place();
    const t = setTimeout(place, 700); // and once the plate has finished rolling up
    addEventListener('resize', place);
    return () => {
      clearTimeout(t);
      removeEventListener('resize', place);
    };
  }, [plate, view]);
  const look = (v: View) => {
    setView(v);
    viewer.current?.look(v);
  };
  const reset = () => {
    const st = useForge.getState();
    st.load(firstDesign());
    st.setSide('both');
    useForge.setState({ painted: true, printer: null, showBase: true });
    look('angle');
    st.say('Back to the starting plate. Undo brings yours back.');
  };
  const info = plate?.info;
  return (
    <div className="app">
      <header className="top">
        <div className="start">
          <toolbox-button current="nameplate" />
          <h1 className="tb-title"><toolbox-logo tool="nameplate" />Nameplate Forge</h1>
          <button onClick={reset} aria-label="Reset" title="Start again from the plate the app opens with"><svg viewBox="0 0 20 20" aria-hidden><path d="M4.500 6.500A7 7 0 1 1 3 11M4 2.500v4.500h4.500" /></svg><span>Reset</span></button>
        </div>
        <label className="strip"><span>Name on the plate</span>
          <input value={first?.text ?? ''} maxLength={80} placeholder="Type a name" spellCheck={false}
            style={{ fontFamily: `"${cssFamily(first?.font ?? '')}", "NF routed"`, fontWeight: cssWeight(first?.font ?? ''), textTransform: first?.caps ? 'uppercase' : 'none' }}
            onChange={(e) => first && edit.line(first.id, { text: e.target.value })} />
        </label>
        <div className="acts">
          <button className="icon" onClick={undo} disabled={!past} aria-label="Undo" title="Undo (Ctrl+Z)"><svg viewBox="0 0 20 20" aria-hidden><path d="M4 8h8a4 4 0 0 1 0 8H8M4 8l4-4M4 8l4 4" /></svg></button>
          <button className="icon" onClick={redo} disabled={!future} aria-label="Redo" title="Redo (Ctrl+Y)"><svg viewBox="0 0 20 20" aria-hidden><path d="M16 8H8a4 4 0 0 0 0 8h4M16 8l-4-4M16 8l-4 4" /></svg></button>
          <button className="go" onClick={() => setTab('save')}>Download</button>
        </div>
      </header>
      <nav className="rail" aria-label="Parts of the nameplate" ref={rail}>{TABS.map((g, i) => (
        <div key={i}>{g.map(([k, name, pic]) => (
          <button key={k} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}><svg viewBox="0 0 30 16" aria-hidden>{pic}</svg>{name}</button>
        ))}</div>
      ))}</nav>
      <div className="panel" ref={panel}>
        <h2>{NAMES[tab]}</h2>
        {tab === 'presets' && <PresetsPanel />}
        {tab === 'name' && <NamePanel />}
        {tab === 'fonts' && <FontsPanel />}
        {tab === 'base' && <BasePanel />}
        {tab === 'plate' && <PlatePanel />}
        {tab === 'texture' && <TexturePanel />}
        {tab === 'top' && <RimPanel key="top" which="top" />}
        {tab === 'bottom' && <RimPanel key="bottom" which="bottom" />}
        {tab === 'corners' && <CornersPanel />}
        {tab === 'symbols' && <SymbolsPanel />}
        {tab === 'materials' && <MaterialsPanel />}
        {tab === 'save' && <SavePanel snapshot={() => viewer.current?.snapshot() ?? ''} />}
      </div>
      <main className="stage">
        <div className="canvas" ref={host} data-ready={(!busy && !!plate) || undefined} />
        <div className="views" role="group" aria-label="View">{VIEWS.filter(([v]) => !flat || ['angle', 'top', 'flat'].includes(v)).map(([v, n]) => <button key={v} aria-pressed={view === v} onClick={() => look(v)}>{n}</button>)}</div>
        <div className="painter">
          <button aria-pressed={painted && !printer} onClick={() => (printer ? setPrinter(null) : setPainted(!painted))}>Paint preview</button>
          <button aria-expanded={printing} aria-pressed={!!printer} onClick={() => { setPrinting(!printing); setColours(false); }} title="See how it will look printed, layer by layer">
            {printer ? `Printed: ${PRINTERS[printer].short}` : 'Print preview'}
          </button>
          <button aria-expanded={colours} onClick={() => { setColours(!colours); setPrinting(false); }}>Colours</button>
          {printing && (
            <div className="pop printers" role="group" aria-label="Print preview">
              <p>The plate in orange plastic, printed back-down: every layer shows, and detail too fine for the nozzle melts away.</p>
              <button aria-pressed={!printer} onClick={() => { setPrinter(null); setPrinting(false); }}>Off, as designed</button>
              {PRINTER_IDS.map((id) => (
                <button key={id} aria-pressed={printer === id} onClick={() => { setPrinter(id); setPrinting(false); }}>{PRINTERS[id].name}</button>
              ))}
            </div>
          )}
          {colours && <div className="pop">{printer && <p className="note">The print preview is on, so the plate shows as bare plastic. Picking a colour ends it.</p>}<Swatches /><button className="link" onClick={() => { setTab('materials'); setColours(false); }}>All paints and schemes</button></div>}
        </div>
        {strip && <button className="strip-pick" style={{ left: strip.x, bottom: strip.y, width: strip.w, height: strip.h }} onClick={() => look('flat')} aria-label="Lay the plate flat to work on it" title="The whole plate, unrolled. Click to work on it." />}
        <p className="status" role="status">
          {error ? <b>{error}</b> : info ? <>{info.W.toFixed(1)} × {(info.y1 - info.y0).toFixed(1)} mm plate{!flat && <> on a {baseLabel(design.base)} base</>}{busy && !live && <i>Carving…</i>}</> : 'Carving…'}
        </p>
        {!!plate?.warnings.length && tab !== 'save' && <button className="alarm" onClick={() => setTab('save')}>{plate.warnings.length === 1 ? plate.warnings[0].text : `${plate.warnings.length} things to check before printing`}</button>}
        {notice && <p className={`notice ${notice.bad ? 'bad' : ''}`} role="alert">{notice.text}</p>}
      </main>
    </div>
  );
}
