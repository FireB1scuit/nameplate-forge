// Talks to the geometry worker: sends artwork and fonts once, then only the newest design.
import { create } from 'zustand';
import { rasterise } from './art/raster';
import { artKey, artsIn, fontsIn, sameShape, type Art, type Design } from './design';
import { FONTS, fontFor, findFont } from './data/fonts';
import { fontBytes } from './fontfaces';
import type { Built, FileOptions, Quality, Zoned } from './geometry/build';
import type { PrinterId } from './geometry/printlook';
import type { Request, Response } from './geometry/worker';
import { useForge } from './store';

interface State {
  plate: Built | null;
  design: Design | null; // what the plate on screen was built from
  quality: Quality;
  busy: boolean;
  ms: number;
  error: string | null;
}
export const useBuilt = create<State>(() => ({ plate: null, design: null, quality: 'draft', busy: true, ms: 0, error: null }));

const worker = new Worker(new URL('./geometry/worker.ts', import.meta.url), { type: 'module' });
const post = (m: Request, transfer: Transferable[] = []) => worker.postMessage(m, transfer);
type Answer = Exclude<Response, { type: 'failed' | 'badfont' }>;
const waiting = new Map<number, { ok: (r: Answer) => void; no: (e: Error) => void }>();
let nextId = 1;

worker.onmessage = (ev: MessageEvent<Response>) => {
  const m = ev.data;
  if (m.type === 'badfont') {
    sent.delete(`font:${m.id}`); // so it is tried again next time
    useForge.getState().say(`The font ${findFont(m.id)?.name ?? ''} could not be read, so another one is standing in.`, true);
    return;
  }
  const w = waiting.get(m.id);
  waiting.delete(m.id);
  if (!w) return;
  if (m.type === 'failed') w.no(new Error(m.message));
  else w.ok(m);
};
worker.onerror = (e) => useBuilt.setState({ busy: false, error: e.message || 'The 3D engine could not start.' });

const sent = new Map<string, Promise<void>>();
function once(key: string, f: () => Promise<void>): Promise<void> {
  let p = sent.get(key);
  if (!p) {
    p = f().catch((e: Error) => {
      sent.delete(key);
      useForge.getState().say(e.message, true);
    });
    sent.set(key, p);
  }
  return p;
}
const sendArt = (a: Art) =>
  once(artKey(a), async () => {
    const mask = await rasterise(a);
    post({ type: 'art', key: artKey(a), mask }, [mask.alpha, mask.lum, mask.height, mask.mat].flatMap((x) => (x ? [x.buffer] : [])));
  });
const sendFont = (id: string) =>
  once(`font:${id}`, async () => {
    const f = await fontBytes(id);
    post({ type: 'font', id, ...f }, [f.bytes]);
  });

/** Swap in the default for any font that is no longer here, so the name always shows. */
const withFonts = (d: Design): Design => (d.lines.every((l) => findFont(l.font)) ? d : { ...d, lines: d.lines.map((l) => ({ ...l, font: fontFor(l.font).id })) });

async function ask<T extends Answer['type']>(design: Design, m: (id: number, d: Design) => Request) {
  const d = withFonts(design);
  await Promise.all([...artsIn(d).map(sendArt), ...fontsIn(d).map(sendFont)]);
  if (fontsIn(d).some((f) => !sent.has(`font:${f}`))) await sendFont(FONTS[0].id); // it could not be fetched
  const id = nextId++;
  return new Promise<Extract<Response, { type: T }>>((ok, no) => {
    waiting.set(id, { ok: ok as (r: Answer) => void, no });
    post(m(id, d));
  });
}
/** The height map as a printer would make it, worked out off the main thread. */
export function printedOf(z: Zoned, printer: PrinterId, standing: boolean): Promise<Float32Array> {
  const id = nextId++;
  return new Promise((ok, no) => {
    waiting.set(id, { ok: (r) => ok((r as Extract<Response, { type: 'printed' }>).height), no });
    const height = z.height.slice(); // the plate on screen keeps its own
    post({ type: 'printed', id, height, nu: z.nu, nv: z.nv, step: z.step, printer, standing }, [height.buffer]);
  });
}
/** The finished parts, at full detail, for downloading. */
export const buildFile = (design: Design, options: FileOptions) => ask<'file'>(design, (id, d) => ({ type: 'file', id, design: d, options }));

let running = false;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let shown: { d: Design; q: Quality } | null = null;

async function run() {
  if (running) {
    again = true;
    return;
  }
  running = true;
  const { design, live } = useForge.getState();
  const quality: Quality = live ? 'draft' : 'fine';
  const kept = shown && sameShape(shown.d, design) && (shown.q === 'fine' || quality === 'draft');
  if (kept) {
    shown = { d: design, q: shown!.q };
    useBuilt.setState({ design });
  } else {
    useBuilt.setState({ busy: true });
    try {
      const r = await ask<'built'>(design, (id, d) => ({ type: 'build', id, design: d, quality }));
      shown = { d: design, q: quality };
      useBuilt.setState({ plate: r.plate, quality, ms: Math.round(r.ms), design, error: null });
    } catch (e) {
      shown = { d: design, q: 'fine' };
      useBuilt.setState({ error: (e as Error).message });
    }
  }
  running = false;
  if (again) {
    again = false;
    void run();
  } else useBuilt.setState({ busy: false });
}

export function startBuilding() {
  void run();
  return useForge.subscribe((s, p) => {
    if (s.design === p.design && s.live === p.live) return;
    clearTimeout(timer);
    if (s.live) void run();
    else timer = setTimeout(run, 30);
  });
}
/** Resolves once the newest design is on screen; used by scripts. */
export const settled = () =>
  new Promise<void>((ok) => {
    const look = () => {
      const b = useBuilt.getState();
      const { design } = useForge.getState();
      if (!b.busy && (b.design === design || b.error)) ok();
      else setTimeout(look, 15);
    };
    look();
  });
