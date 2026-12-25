import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { SHEET } from '../art/gear';
import { artLabel, artSvg } from '../art/library';
import sheet from '../assets/gear.webp?url';
import { cssFamily, cssWeight } from '../data/fonts';
import { artKey, type Art } from '../design';
import { useForge } from '../store';
import { useBadges, useIcons } from './loading';

/** A figure you can type, which only takes effect when it makes sense. */
function Exact({ label, value, min, max, digits, unit, on }: { label: string; value: number; min: number; max: number; digits: number; unit: string; on: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text === null) return;
    const v = parseFloat(text.replace(',', '.'));
    if (Number.isFinite(v)) on(Math.min(max, Math.max(min, v)));
    setText(null);
  };
  return (
    <span className="num">
      <input
        aria-label={`${label}, exact`} inputMode="decimal" value={text ?? String(+value.toFixed(digits))}
        onChange={(e) => setText(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            commit();
            e.currentTarget.blur();
          }
          if (e.key === 'Escape') setText(null);
        }}
      />
      {unit && <i>{unit}</i>}
    </span>
  );
}

export function Slider({ label, value, min, max, step = 0.05, unit = 'mm', on, hint, most }: {
  label: string; value: number; min: number; max: number; step?: number; unit?: string; on: (v: number) => void; hint?: string;
  /** the largest value that can be typed, when it is more than the slider reaches */
  most?: number;
}) {
  const id = useId();
  const { begin, end } = useForge.getState();
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const zero = min < 0 && max > 0 ? (-min / (max - min)) * 100 : 0;
  return (
    <div className="slider">
      <label htmlFor={id}>{label}</label>
      <Exact label={label} value={value} min={min} max={most ?? max} digits={step >= 1 ? 0 : 2} unit={unit} on={on} />
      <input
        id={id} type="range" min={min} max={max} step={step} value={value}
        style={{ '--a': `${Math.min(pct, zero)}%`, '--b': `${Math.max(pct, zero)}%`, '--zero': `${zero}%` } as CSSProperties} data-zero={zero > 0 || undefined}
        onPointerDown={begin} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onChange={(e) => on(+e.target.value)}
      />
      {hint && <p className="hint">{hint}</p>}
    </div>
  );
}

export function Segments<T extends string>({ label, value, options, on, quiet }: { label: string; value: T; options: [T, string][]; on: (v: T) => void; quiet?: boolean }) {
  return (
    <div className="field" role="radiogroup" aria-label={label}>
      {!quiet && <span className="flabel">{label}</span>}
      <div className="segs">
        {options.map(([v, name]) => (
          <button key={v} role="radio" aria-checked={v === value} onClick={() => on(v)}>{name}</button>
        ))}
      </div>
    </div>
  );
}

export function Toggle({ label, value, on, hint }: { label: string; value: boolean; on: (v: boolean) => void; hint?: string }) {
  return (
    <label className="toggle">
      <input type="checkbox" checked={value} onChange={(e) => on(e.target.checked)} />
      <span className="track" aria-hidden />
      <span>{label}{hint && <small>{hint}</small>}</span>
    </label>
  );
}

export function Tiles<T extends string>({ label, value, options, on, render, cols = 4 }: {
  label: string; value: T; options: [T, string][]; on: (v: T) => void; render: (v: T) => ReactNode; cols?: number;
}) {
  return (
    <div className="tiles" role="radiogroup" aria-label={label} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {options.map(([v, name]) => (
        <button key={v} role="radio" aria-checked={v === value} onClick={() => on(v)}>{render(v)}<span>{name}</span></button>
      ))}
    </div>
  );
}

export function Section({ title, children, open = true }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="section" open={open}>
      <summary><h3>{title}</h3></summary>
      <div className="body">{children}</div>
    </details>
  );
}

/** A sculpt's picture, cut from one sheet of twelve to a row. */
export function GearPic({ name }: { name: string }) {
  const i = SHEET.findIndex((g) => g.name === name);
  const rows = Math.ceil(SHEET.length / 12);
  return <span className="gearpic" style={{ backgroundImage: `url("${sheet}")`, backgroundSize: `1200% ${rows * 100}%`, backgroundPosition: `${((i % 12) / 11) * 100}% ${(Math.floor(i / 12) / Math.max(1, rows - 1)) * 100}%` }} />;
}

export function ArtPreview({ art }: { art: Art }) {
  useIcons();
  useBadges();
  if (art.kind === 'gear') return <span className="art gear"><GearPic name={art.name} /></span>;
  if (art.kind === 'model') return <span className="art gear"><img src={art.thumb} alt="" /></span>;
  if (art.kind === 'image') return <span className="art"><img src={art.data} alt="" className={art.invert ? 'inv' : ''} /></span>;
  if (art.kind === 'text') return <span className="art text" style={{ fontFamily: `"${cssFamily(art.font)}"`, fontWeight: cssWeight(art.font) }}>{art.text.slice(0, 3)}</span>;
  return <span className="art" key={artKey(art)} title={artLabel(art)} dangerouslySetInnerHTML={{ __html: artSvg(art) ?? '' }} />;
}
