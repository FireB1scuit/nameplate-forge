// Runs the geometry off the main thread. Artwork and fonts are sent once and kept.
import Module, { type ManifoldToplevel } from 'manifold-3d';
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { artKey, type Art, type Design } from '../design';
import { buildPlate, filePlate, type Assets, type Built, type FileOptions, type FilePart, type Quality } from './build';
import type { Vec3 } from './conemap';
import { PRINTERS, printedHeights, type PrinterId } from './printlook';
import { makeField, type ArtField, type Mask } from './relief';
import { parseFont, type LoadedFont } from './text';

export type Request =
  | { type: 'art'; key: string; mask: Mask }
  | { type: 'font'; id: string; bytes: ArrayBuffer; variation?: Record<string, number> }
  | { type: 'build'; id: number; design: Design; quality: Quality }
  | { type: 'file'; id: number; design: Design; options: FileOptions }
  | { type: 'printed'; id: number; height: Float32Array; nu: number; nv: number; step: number; printer: PrinterId; standing: boolean };
export type Response =
  | { type: 'built'; id: number; plate: Built; quality: Quality; ms: number }
  | { type: 'file'; id: number; parts: FilePart[]; normal: Vec3; volume: number }
  | { type: 'printed'; id: number; height: Float32Array }
  | { type: 'failed'; id: number; message: string }
  | { type: 'badfont'; id: string };

const ready: Promise<ManifoldToplevel> = Module({ locateFile: () => wasmUrl }).then((m) => {
  m.setup();
  return m;
});
const fields = new Map<string, ArtField>();
const fonts = new Map<string, LoadedFont>();
// a font that could not be read must never cost someone their name, so any other one stands in
const assets: Assets = { font: (id) => fonts.get(id) ?? fonts.values().next().value, field: (a: Art) => fields.get(artKey(a)) };
const send = (m: Response, transfer: Transferable[] = []) => self.postMessage(m, { transfer });

self.onmessage = async (ev: MessageEvent<Request>) => {
  const msg = ev.data;
  if (msg.type === 'art') {
    fields.set(msg.key, makeField(msg.mask));
    return;
  }
  if (msg.type === 'font') {
    try {
      fonts.set(msg.id, parseFont(msg.id, msg.bytes, msg.variation));
    } catch {
      send({ type: 'badfont', id: msg.id });
    }
    return;
  }
  if (msg.type === 'printed') {
    const h = printedHeights(msg.height, msg.nu, msg.nv, msg.step, PRINTERS[msg.printer], msg.standing);
    send({ type: 'printed', id: msg.id, height: h }, [h.buffer]);
    return;
  }
  try {
    const M = await ready;
    if (msg.type === 'file') {
      const f = filePlate(M, msg.design, assets, msg.options);
      send({ type: 'file', id: msg.id, ...f }, f.parts.flatMap((p) => [p.positions.buffer, p.indices.buffer]));
      return;
    }
    const t = performance.now();
    const plate = buildPlate(M, msg.design, msg.quality, assets);
    const z = plate.zones;
    send({ type: 'built', id: msg.id, plate, quality: msg.quality, ms: performance.now() - t }, [
      plate.vertices.buffer, plate.triangles.buffer, plate.mergeFrom.buffer, plate.mergeTo.buffer, z.a.buffer, z.b.buffer, z.c.buffer, z.tilt.buffer, z.height.buffer,
    ]);
  } catch (e) {
    send({ type: 'failed', id: msg.id, message: e instanceof Error ? e.message : String(e) });
  }
};
