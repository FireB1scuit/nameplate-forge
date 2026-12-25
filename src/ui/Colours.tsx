import { coatOf, type Finish, type Zone } from '../design';
import { GROUPS, PRESETS } from '../presets';
import { edit, useForge } from '../store';
import { Section, Slider, Toggle } from './controls';
import { ZONE_NAMES, zonesOf } from './zones';

const FINISHES: [Finish, string][] = [['matt', 'Matt'], ['satin', 'Satin'], ['gloss', 'Gloss'], ['metal', 'Metal'], ['glow', 'Glowing']];
/** What each part matches until it is given a colour of its own. */
const LIKE: Partial<Record<Zone, Zone>> = { pattern: 'plate', bottom: 'top', ends: 'top', sub: 'name', field: 'plate', back: 'top' };

export function Swatches({ full }: { full?: boolean }) {
  const d = useForge((s) => s.design);
  const p = d.paint;
  return (
    <div className={`swatches ${full ? 'full' : ''}`}>{zonesOf(d).map((z) => {
      const c = coatOf(p, z);
      const from = p.follow[z];
      const like = LIKE[z];
      return (
        <div key={z}>
          <label><input type="color" value={c.c} onChange={(e) => edit.paint(z, { c: e.target.value })} /><span>{ZONE_NAMES[z]}{full && from && <small>Same as {ZONE_NAMES[from].toLowerCase()}</small>}</span></label>
          {full && !from && like && <button className="link" onClick={() => edit.paintAll({ follow: { ...p.follow, [z]: like } })}>Match {ZONE_NAMES[like].toLowerCase()}</button>}
          <select aria-label={`${ZONE_NAMES[z]} finish`} value={c.f} onChange={(e) => edit.paint(z, { f: e.target.value as Finish })}>{FINISHES.map(([f, n]) => <option key={f} value={f}>{n}</option>)}</select>
        </div>
      );
    })}</div>
  );
}

export function MaterialsPanel() {
  const d = useForge((s) => s.design);
  const { painted, setPainted } = useForge();
  return (
    <>
      <p className="lead">Try out a paint scheme. Colours are only a preview: the print itself has none.</p>
      <Toggle label="Paint preview" value={painted} on={setPainted} />
      <Section title="Paints"><Swatches full /></Section>
      <Section title="Washes and highlights">
        <Slider label="Dark wash in the recesses" value={Math.round(d.paint.wash * 100)} min={0} max={100} step={1} unit="%" on={(v) => edit.paintAll({ wash: v / 100 })} />
        <Slider label="Edge highlights" value={Math.round(d.paint.edge * 100)} min={0} max={100} step={1} unit="%" on={(v) => edit.paintAll({ edge: v / 100 })} />
      </Section>
      <Section title="Ready-made schemes">
        {GROUPS.map((g) => (
          <div key={g} className="schemes"><h4>{g}</h4>
            <div>{PRESETS.filter((p) => p.group === g).map((p) => (
              <button key={p.name} title={p.name} aria-label={`${p.name} colours`} onClick={() => { edit.paintAll(p.paint); }}>
                {(['plate', 'top', 'name', 'symbol'] as Zone[]).map((z) => <i key={z} style={{ background: coatOf(p.paint, z).c }} />)}
              </button>
            ))}</div>
          </div>
        ))}
      </Section>
    </>
  );
}
