import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { reviveDesign, titleOf, type Design } from './design';

export interface Saved {
  id: string;
  name: string;
  when: number;
  thumb: string;
  design: Design;
}
export interface StoredFont {
  id: string;
  name: string;
  bytes: ArrayBuffer;
}

let db: Promise<IDBDatabase> | null = null;
const open = () =>
  (db ??= new Promise((ok, no) => {
    const r = indexedDB.open('nameplate-forge', 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('plates', { keyPath: 'id' });
      r.result.createObjectStore('fonts', { keyPath: 'id' });
      r.result.createObjectStore('misc');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  }));
async function tx<T>(store: string, mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise((ok, no) => {
    const r = f(d.transaction(store, mode).objectStore(store));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
}

export const listPlates = async () => (await tx<Saved[]>('plates', 'readonly', (s) => s.getAll())).sort((a, b) => b.when - a.when);
export const savePlate = (p: Saved) => tx('plates', 'readwrite', (s) => s.put(p));
export const deletePlate = (id: string) => tx('plates', 'readwrite', (s) => s.delete(id));
export const keepDraft = (d: Design) => tx('misc', 'readwrite', (s) => s.put(d, 'draft'));
export const lastDraft = async () => {
  const d = await tx<unknown>('misc', 'readonly', (s) => s.get('draft'));
  return d ? reviveDesign(d) : null;
};
export const listFonts = () => tx<StoredFont[]>('fonts', 'readonly', (s) => s.getAll());
export const keepFont = (f: StoredFont) => tx('fonts', 'readwrite', (s) => s.put(f));

/** Links can't carry uploaded pictures or models; the caller warns when some were dropped. */
export function shareLink(d: Design): { url: string; dropped: number } {
  const ok = d.symbols.filter((s) => s.art.kind !== 'image' && s.art.kind !== 'model');
  const url = new URL(location.href);
  url.hash = 'plate=' + compressToEncodedURIComponent(JSON.stringify({ ...d, symbols: ok }));
  return { url: url.href, dropped: d.symbols.length - ok.length };
}
export function readLink(hash: string): Design | null {
  const m = hash.match(/^#plate=(.+)$/);
  if (!m) return null;
  const json = decompressFromEncodedURIComponent(m[1]);
  if (!json) throw new Error('That share link is damaged.');
  return reviveDesign(JSON.parse(json));
}
export function designFromHash(): Design | null {
  const { hash } = location;
  if (hash.startsWith('#plate=')) history.replaceState(null, '', location.pathname + location.search);
  return readLink(hash);
}

export function download(bytes: BlobPart, name: string, type: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([bytes], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
export const fileName = (d: Design) => titleOf(d).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'nameplate';
