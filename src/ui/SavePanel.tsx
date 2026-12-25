import { useEffect, useRef, useState } from 'react';
import { buildFile, useBuilt } from '../builder';
import { newId, reviveDesign, titleOf } from '../design';
import { orientFlatMany } from '../export/orient';
import { writeBinaryStl } from '../export/stl';
import { write3mf } from '../export/threemf';
import { deletePlate, download, fileName, listPlates, savePlate, shareLink, type Saved } from '../storage';
import { useForge } from '../store';
import { Section, Segments, Toggle } from './controls';

const last = { kind: 'stl' as 'stl' | '3mf', lay: true, base: false, split: true };

export function SavePanel({ snapshot }: { snapshot: () => string }) {
  const d = useForge((s) => s.design);
  const { say, load } = useForge.getState();
  const plate = useBuilt((s) => s.plate);
  const [o, setO] = useState({ ...last });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const flat = d.base.shape === 'flat';
  const set = (p: Partial<typeof last>) => setO(Object.assign(last, p) && { ...last });
  const refresh = () => listPlates().then(setSaved).catch(() => {});
  useEffect(() => void refresh(), []);

  const get = async () => {
    setBusy(true);
    try {
      const withBase = o.base && !flat;
      const lay = o.lay && !withBase;
      const r = await buildFile(d, { base: withBase, lay, split: o.kind === '3mf' && o.split });
      const at = lay ? orientFlatMany(r.parts.map((p) => p.positions), r.normal) : r.parts.map((p) => p.positions);
      const { paint } = d;
      if (o.kind === 'stl') download(writeBinaryStl(at[0], r.parts[0].indices), `${fileName(d)}.stl`, 'model/stl');
      else download(write3mf(r.parts.map((p, i) => ({ name: p.name, positions: at[i], indices: p.indices, color: p.name === 'Name' ? paint.name.c : paint.plate.c })), titleOf(d)) as Uint8Array<ArrayBuffer>, `${fileName(d)}.3mf`, 'model/3mf');
      say(`Downloaded ${fileName(d)}.${o.kind}`);
    } catch (e) {
      say((e as Error).message, true);
    }
    setBusy(false);
  };
  const keep = async () => {
    try {
      await savePlate({ id: newId(), name: titleOf(d), when: Date.now(), thumb: snapshot(), design: d });
      await refresh();
      say('Saved in this browser');
    } catch {
      say('This browser would not keep it. Download the design file instead.', true);
    }
  };
  const share = async () => {
    const { url, dropped } = shareLink(d);
    try {
      await navigator.clipboard.writeText(url);
      say(dropped ? 'Link copied. Your own pictures and models can’t travel in a link, so they were left out.' : 'Link copied');
    } catch {
      say('The link could not be copied. Your browser may be blocking the clipboard.', true);
    }
  };
  const openFile = async (f?: File | null) => {
    if (!f) return;
    try {
      load(reviveDesign(JSON.parse(await f.text())));
    } catch {
      say('That is not a Nameplate Forge design file.', true);
    }
  };
  const warnings = plate?.warnings ?? [];
  const small = plate && Math.min(...plate.info.lines.map((l) => l.size));
  return (
    <>
      <Section title="Print check">
        {warnings.length > 0 ? <ul className="checks">{warnings.map((w) => <li key={w.text}>{w.text}</li>)}</ul> : <p className="fine">One solid piece, with nothing too thin to print in resin.</p>}
        {plate && <dl className="facts">
          <div><dt>Plate</dt><dd>{plate.info.W.toFixed(1)} × {(plate.info.y1 - plate.info.y0).toFixed(1)} mm</dd></div>
          {Number.isFinite(small) && <div><dt>Smallest letters</dt><dd>{small!.toFixed(1)} mm</dd></div>}
          {plate.info.degrees > 0 && <div><dt>Wraps round</dt><dd>{plate.info.degrees.toFixed(0)}° of the base</dd></div>}
          <div><dt>Resin</dt><dd>{(plate.volume / 1000).toFixed(2)} ml</dd></div>
        </dl>}
      </Section>
      <Section title="Download">
        <Segments label="File" value={o.kind} options={[['stl', 'STL'], ['3mf', '3MF']]} on={(kind) => set({ kind })} />
        {!flat && <Segments label="Print" value={o.base ? 'base' : 'plate'} options={[['plate', 'Just the plate'], ['base', 'Joined to its base']]} on={(v) => set({ base: v === 'base' })} />}
        {(flat || !o.base) && <Toggle label="Lay it on its back" value={o.lay} on={(lay) => set({ lay })} hint="Face up on the print bed. Turn off to keep it standing as it sits on the base." />}
        {o.kind === '3mf' && <Toggle label="Letters as their own part" value={o.split} on={(split) => set({ split })} hint="So a colour printer can use a second filament." />}
        <button className="go wide" disabled={busy} onClick={() => void get()}>{busy ? 'Carving at full detail…' : `Download ${o.kind.toUpperCase()}`}</button>
      </Section>
      <Section title="Keep this design">
        <div className="row">
          <button onClick={() => void keep()}>Save in this browser</button>
          <button onClick={() => void share()}>Copy a share link</button>
        </div>
        <div className="row">
          <button onClick={() => download(JSON.stringify(d), `${fileName(d)}.nameplate.json`, 'application/json')}>Download the design file</button>
          <button onClick={() => file.current?.click()}>Open a design file</button>
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void openFile(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        {saved.length > 0 && <ul className="saved">{saved.map((s) => (
          <li key={s.id}>
            <button onClick={() => { try { load(reviveDesign(s.design)); } catch { say('That saved design could not be read.', true); } }}><img src={s.thumb} alt="" /><b>{s.name}</b></button>
            <button className="icon" aria-label={`Delete ${s.name}`} title="Delete" onClick={() => void deletePlate(s.id).then(refresh)}>✕</button>
          </li>
        ))}</ul>}
      </Section>
    </>
  );
}
