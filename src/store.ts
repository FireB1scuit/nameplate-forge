import { create } from 'zustand';
import type { Base } from './data/bases';
import {
  newDesign, newLine, newSymbol, slopeOf, trimOf,
  type Art, type Coat, type Design, type End, type Field, type Line, type Paint, type Plate, type Rim, type Surface, type SymbolLayer, type Trim, type Zone,
} from './design';
import type { PrinterId } from './geometry/printlook';

export type Tab = 'presets' | 'name' | 'fonts' | 'base' | 'plate' | 'texture' | 'top' | 'bottom' | 'corners' | 'symbols' | 'materials' | 'save';
export type Side = 'both' | 'left' | 'right';

interface State {
  design: Design;
  tab: Tab;
  /** the symbol being worked on */
  selected: string | null;
  /** the line of lettering being worked on */
  line: string | null;
  /** which ends the Corners tab changes */
  side: Side;
  live: boolean; // a slider or drag is moving right now
  past: Design[];
  future: Design[];
  painted: boolean; // the paint preview is on
  /** the print preview: the plate in orange plastic as this printer would make it */
  printer: PrinterId | null;
  showBase: boolean;
  notice: { text: string; bad?: boolean } | null;
  setTab: (t: Tab) => void;
  select: (id: string | null) => void;
  selectLine: (id: string | null) => void;
  setSide: (s: Side) => void;
  change: (f: (d: Design) => Design, ownStep?: boolean) => void;
  begin: () => void;
  end: () => void;
  undo: () => void;
  redo: () => void;
  load: (d: Design) => void;
  setPainted: (on: boolean) => void;
  setPrinter: (p: PrinterId | null) => void;
  setShowBase: (on: boolean) => void;
  say: (text: string, bad?: boolean) => void;
}

const DEEP = 80;
let gestureStart: Design | null = null;
let lastPush = 0;
let noticeTimer: ReturnType<typeof setTimeout> | undefined;

export const useForge = create<State>((set, get) => ({
  design: newDesign(), tab: 'presets', selected: null, line: null, side: 'both', live: false, past: [], future: [], painted: true, printer: null, showBase: true, notice: null,
  setTab: (tab) => set({ tab }),
  select: (selected) => set({ selected }),
  selectLine: (line) => set({ line }),
  setSide: (side) => set({ side }),
  change: (f, ownStep) => {
    const { design, past, live } = get();
    const next = f(design);
    if (next === design) return;
    if (live) return set({ design: next });
    // quick repeat edits (typing, clicking a stepper) collapse into one undo step
    const now = Date.now();
    const merge = !ownStep && now - lastPush < 350 && past.length > 0;
    lastPush = ownStep ? 0 : now;
    set({ design: next, past: merge ? past : [...past.slice(1 - DEEP), design], future: [] });
  },
  begin: () => {
    if (get().live) return;
    gestureStart = get().design;
    set({ live: true });
  },
  end: () => {
    const { design, past, live } = get();
    if (!live) return;
    const moved = gestureStart && gestureStart !== design;
    set({ live: false, ...(moved ? { past: [...past.slice(1 - DEEP), gestureStart!], future: [] } : {}) });
    gestureStart = null;
    lastPush = 0;
  },
  undo: () => {
    const { past, design, future, selected } = get();
    if (!past.length) return;
    const d = past[past.length - 1];
    lastPush = 0;
    set({ design: d, past: past.slice(0, -1), future: [design, ...future], selected: d.symbols.some((s) => s.id === selected) ? selected : null });
  },
  redo: () => {
    const { past, design, future } = get();
    if (!future.length) return;
    lastPush = 0;
    set({ design: future[0], past: [...past, design], future: future.slice(1) });
  },
  load: (d) => {
    lastPush = 0;
    set({ past: [...get().past.slice(1 - DEEP), get().design], future: [], design: d, selected: null, line: null });
  },
  // showing paint and showing bare plastic are two different looks, so picking one ends the other
  setPainted: (painted) => set({ painted, printer: null }),
  setPrinter: (printer) => set({ printer }),
  setShowBase: (showBase) => set({ showBase }),
  say: (text, bad) => {
    clearTimeout(noticeTimer);
    set({ notice: { text, bad } });
    noticeTimer = setTimeout(() => set({ notice: null }), bad ? 7000 : 3500);
  },
}));

const change = (f: (d: Design) => Design, ownStep?: boolean) => useForge.getState().change(f, ownStep);
const r1 = (n: number) => Math.round(n * 10) / 10;

export const edit = {
  design: (p: Partial<Design>) => change((d) => ({ ...d, ...p })),
  /** Change the base. A plate that covered the old base's edge is kept covering the new one's. */
  base: (p: Partial<Base>) =>
    change((d) => {
      const base = { ...d.base, ...p };
      const fitted = Math.abs(d.plate.height - slopeOf(d.base)) < 0.35;
      return { ...d, base, plate: fitted && base.shape !== 'flat' ? { ...d.plate, height: r1(slopeOf(base)) } : d.plate };
    }),
  plate: (p: Partial<Plate>) => change((d) => ({ ...d, plate: { ...d.plate, ...p } })),
  field: (p: Partial<Field>) => change((d) => ({ ...d, field: { ...d.field, ...p } })),
  surface: (p: Partial<Surface>) => change((d) => ({ ...d, surface: { ...d.surface, ...p } })),
  rim: (which: 'top' | 'bottom', p: Partial<Rim>) => change((d) => ({ ...d, [which]: { ...d[which], ...p } })),
  /** Change the ends picked in the Corners tab. */
  end: (p: Partial<End>) =>
    change((d) => {
      const { side } = useForge.getState();
      return {
        ...d,
        left: side === 'right' ? d.left : { ...d.left, ...p },
        right: side === 'left' ? d.right : { ...d.right, ...p },
      };
    }),
  /** Give every edge the same trim as this one. */
  trimAll: (t: Trim) =>
    change((d) => {
      const x = trimOf(t);
      return { ...d, top: { ...d.top, ...x }, bottom: { ...d.bottom, ...x }, left: { ...d.left, ...x }, right: { ...d.right, ...x } };
    }, true),

  paint: (z: Zone, p: Partial<Coat>) => {
    change((d) => {
      const from = d.paint.follow[z];
      const { [z]: _, ...follow } = d.paint.follow;
      return { ...d, paint: { ...d.paint, follow, [z]: { ...(from ? d.paint[from] : d.paint[z]), ...p } } };
    });
    useForge.getState().setPainted(true);
  },
  paintAll: (p: Partial<Paint>) => {
    change((d) => ({ ...d, paint: { ...d.paint, ...p } }));
    useForge.getState().setPainted(true);
  },

  line: (id: string, p: Partial<Line>) => change((d) => ({ ...d, lines: d.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) })),
  addLine: () => {
    const { design } = useForge.getState();
    const from = design.lines[design.lines.length - 1];
    const l = { ...newLine(''), ...from, id: newLine('').id, text: '', x: 0, y: 0, size: Math.max(1.2, Math.round((design.lines.length === 1 ? from.size * 0.6 : from.size) * 10) / 10) };
    change((d) => ({ ...d, lines: [...d.lines, l] }), true);
    useForge.getState().selectLine(l.id);
  },
  removeLine: (id: string) => change((d) => (d.lines.length > 1 ? { ...d, lines: d.lines.filter((l) => l.id !== id) } : d), true),
  moveLine: (id: string, by: number) =>
    change((d) => {
      const i = d.lines.findIndex((l) => l.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= d.lines.length) return d;
      const lines = [...d.lines];
      [lines[i], lines[j]] = [lines[j], lines[i]];
      return { ...d, lines };
    }, true),

  addSymbol: (art: Art, over: Partial<SymbolLayer> = {}) => {
    const s = newSymbol(art, over);
    change((d) => ({ ...d, symbols: [...d.symbols, s] }), true);
    useForge.getState().select(s.id);
  },
  symbol: (id: string, p: Partial<SymbolLayer>) => change((d) => ({ ...d, symbols: d.symbols.map((s) => (s.id === id ? { ...s, ...p } : s)) })),
  removeSymbol: (id: string) => {
    change((d) => ({ ...d, symbols: d.symbols.filter((s) => s.id !== id) }), true);
    if (useForge.getState().selected === id) useForge.getState().select(null);
  },
  copySymbol: (id: string) => {
    const s = useForge.getState().design.symbols.find((x) => x.id === id);
    if (!s) return;
    const { id: _, ...rest } = s;
    edit.addSymbol(s.art, { ...rest, x: s.x + 0.6, y: s.y - 0.6 });
  },
  /** Up (+) or down (-) the stack: later ones lie over earlier ones. */
  moveSymbol: (id: string, by: number) =>
    change((d) => {
      const i = d.symbols.findIndex((s) => s.id === id);
      const j = Math.max(0, Math.min(d.symbols.length - 1, i + by));
      if (i < 0 || i === j) return d;
      const symbols = [...d.symbols];
      symbols.splice(j, 0, ...symbols.splice(i, 1));
      return { ...d, symbols };
    }, true),
};
