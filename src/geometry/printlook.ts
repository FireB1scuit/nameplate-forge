// How a plate comes off a printer: the printers the print preview knows, and the height map as the
// nozzle can actually lay it down. The model is printed standing just as it sits on its base, so its
// layers are horizontal slices, and across each slice the finest detail is limited by how wide a
// line of plastic (or a resin pixel) is.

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

/** Smallest (or largest) value within w cells either side, along each row. */
function slide(src: Float32Array, nu: number, nv: number, w: number, least: boolean): Float32Array {
  const out = new Float32Array(src.length);
  const span = 2 * w + 1;
  const n = nu + 2 * w;
  const v = new Float32Array(n);
  const g = new Float32Array(n);
  const h = new Float32Array(n);
  // van Herk / Gil-Werman: running extremes from each end of every block of `span` cells, on a
  // row padded with copies of its end values so every window is whole. Written out twice, with
  // plain comparisons, because this runs over every point of the map many times.
  for (let j = 0; j < nv; j++) {
    const row = j * nu;
    for (let k = 0; k < n; k++) v[k] = src[row + (k < w ? 0 : k - w >= nu ? nu - 1 : k - w)];
    if (least) {
      for (let k = 0; k < n; k++) g[k] = k % span === 0 || v[k] < g[k - 1] ? v[k] : g[k - 1];
      for (let k = n - 1; k >= 0; k--) h[k] = k === n - 1 || (k + 1) % span === 0 || v[k] < h[k + 1] ? v[k] : h[k + 1];
      for (let k = 0; k < nu; k++) out[row + k] = h[k] < g[k + 2 * w] ? h[k] : g[k + 2 * w];
    } else {
      for (let k = 0; k < n; k++) g[k] = k % span === 0 || v[k] > g[k - 1] ? v[k] : g[k - 1];
      for (let k = n - 1; k >= 0; k--) h[k] = k === n - 1 || (k + 1) % span === 0 || v[k] > h[k + 1] ? v[k] : h[k + 1];
      for (let k = 0; k < nu; k++) out[row + k] = h[k] > g[k + 2 * w] ? h[k] : g[k + 2 * w];
    }
  }
  return out;
}

/** Erode (least) or dilate the height map by a flat disc r cells across its middle. */
function disc(src: Float32Array, nu: number, nv: number, r: number, least: boolean): Float32Array {
  const widths = new Map<number, Float32Array>();
  const out = new Float32Array(src.length).fill(least ? Infinity : -Infinity);
  for (let dy = -r; dy <= r; dy++) {
    const w = Math.floor(Math.sqrt(r * r - dy * dy) + 1e-6);
    let rows = widths.get(w);
    if (!rows) widths.set(w, (rows = slide(src, nu, nv, w, least)));
    for (let j = 0; j < nv; j++) {
      const from = (j + dy < 0 ? 0 : j + dy >= nv ? nv - 1 : j + dy) * nu;
      const to = j * nu;
      if (least) for (let i = 0; i < nu; i++) { const x = rows[from + i]; if (x < out[to + i]) out[to + i] = x; }
      else for (let i = 0; i < nu; i++) { const x = rows[from + i]; if (x > out[to + i]) out[to + i] = x; }
    }
  }
  return out;
}

/**
 * The height map as the printer can draw it: raised detail narrower than it can print is gone and
 * grooves too narrow for it are filled. The layers themselves are drawn by the viewer.
 *
 * A plate standing on its base runs along the printer's bed, so only its length lies across the
 * nozzle's path; up the plate, detail is made by the layers instead. A plate with no base lies
 * flat, and is limited by the nozzle every way.
 */
export function printedHeights(h: Float32Array, nu: number, nv: number, step: number, p: Printer, standing = false): Float32Array {
  const r = Math.round((p.line * KEEP) / step);
  if (r < 1) return h;
  const by = standing ? (src: Float32Array, least: boolean) => slide(src, nu, nv, r, least) : (src: Float32Array, least: boolean) => disc(src, nu, nv, r, least);
  const opened = by(by(h, true), false);
  return by(by(opened, false), true);
}
