// How a plate comes off a printer: the printers the print preview knows, and the height map as the
// nozzle can actually lay it down. The plate is printed back-down, so its layers are slices of the
// height map and its finest detail is limited by how wide a line of plastic (or a resin pixel) is.

export type PrinterId = 'resin' | 'fdm04' | 'fdm02';
export interface Printer {
  name: string;
  /** on the button while it is showing */
  short: string;
  /** layer height, mm */
  layer: number;
  /** the narrowest line it draws, mm: the nozzle for FDM, about a pixel for resin */
  line: number;
  /** how round each layer's edge is, 0 square to 1 a full bead of squashed plastic */
  round: number;
}
export const PRINTERS: Record<PrinterId, Printer> = {
  resin: { name: 'Resin printer, 0.05 mm layers', short: 'Resin', layer: 0.05, line: 0.05, round: 0.22 },
  fdm04: { name: 'FDM, 0.4 mm nozzle, 0.08 mm layers', short: 'FDM 0.4', layer: 0.08, line: 0.4, round: 0.82 },
  fdm02: { name: 'FDM, 0.2 mm nozzle, 0.08 mm layers', short: 'FDM 0.2', layer: 0.08, line: 0.2, round: 0.82 },
};
export const PRINTER_IDS = Object.keys(PRINTERS) as PrinterId[];

/**
 * Of a raised line or a groove, the share of the line width that still prints. Slicers widen thin
 * walls up to a printable line and drop anything much thinner, so a ridge under about 70% of the
 * nozzle melts away and a groove that narrow fills in.
 */
const KEEP = 0.35;

/** Smallest (or largest) value within w cells either side, along rows (dx = 1) or columns (dx = nu). */
function slide(src: Float32Array, nu: number, nv: number, w: number, rows: boolean, least: boolean): Float32Array {
  const out = new Float32Array(src.length);
  const pick = least ? Math.min : Math.max;
  const len = rows ? nu : nv;
  const lines = rows ? nv : nu;
  const at = (line: number, k: number) => (rows ? line * nu + k : k * nu + line);
  const span = 2 * w + 1;
  const n = len + 2 * w;
  const v = new Float32Array(n);
  const g = new Float32Array(n);
  const h = new Float32Array(n);
  // van Herk / Gil-Werman: running extremes from each end of every block of `span` cells, on a
  // line padded with copies of its end values so every window is whole
  for (let l = 0; l < lines; l++) {
    for (let k = 0; k < n; k++) v[k] = src[at(l, Math.min(len - 1, Math.max(0, k - w)))];
    for (let k = 0; k < n; k++) g[k] = k % span === 0 ? v[k] : pick(g[k - 1], v[k]);
    for (let k = n - 1; k >= 0; k--) h[k] = k === n - 1 || (k + 1) % span === 0 ? v[k] : pick(h[k + 1], v[k]);
    for (let k = 0; k < len; k++) out[at(l, k)] = pick(h[k], g[k + 2 * w]);
  }
  return out;
}

/** Erode (least) or dilate the height map by a flat disc r cells across its middle. */
function disc(src: Float32Array, nu: number, nv: number, r: number, least: boolean): Float32Array {
  const pick = least ? Math.min : Math.max;
  const widths = new Map<number, Float32Array>();
  const out = new Float32Array(src.length).fill(least ? Infinity : -Infinity);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy) + 1e-6);
    let row = widths.get(w);
    if (!row) widths.set(w, (row = slide(src, nu, nv, w, true, least)));
    for (let j = 0; j < nv; j++) {
      const from = Math.min(nv - 1, Math.max(0, j + dy)) * nu;
      const to = j * nu;
      for (let i = 0; i < nu; i++) out[to + i] = pick(out[to + i], row[from + i]);
    }
  }
  return out;
}

/**
 * The height map as the printer can draw it: raised detail narrower than it can print is gone and
 * grooves too narrow for it are filled. The layers themselves are drawn by the viewer.
 */
export function printedHeights(h: Float32Array, nu: number, nv: number, step: number, p: Printer): Float32Array {
  const r = Math.round((p.line * KEEP) / step);
  if (r < 1) return h;
  const opened = disc(disc(h, nu, nv, r, true), nu, nv, r, false);
  return disc(disc(opened, nu, nv, r, false), nu, nv, r, true);
}
