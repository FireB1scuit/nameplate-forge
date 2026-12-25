// Fonts are used twice: by the page, for buttons and symbols made of letters, and by the geometry
// worker, which cuts the real outlines.
import { FONTS, addFont, cssFamily, findFont, type FontEntry } from './data/fonts';
import { keepFont, listFonts } from './storage';

const own = new Map<string, ArrayBuffer>();
const url = (f: FontEntry) => `${import.meta.env.BASE_URL}fonts/${f.file}`;

/** Tell the page about every bundled font; each is only fetched once something is written in it. */
export function registerFonts() {
  for (const f of FONTS) document.fonts.add(new FontFace(cssFamily(f.id), `url("${url(f)}")`, f.variation ? { weight: '100 900' } : {}));
}

export async function fontBytes(id: string): Promise<{ bytes: ArrayBuffer; variation?: Record<string, number> }> {
  const mine = own.get(id);
  if (mine) return { bytes: mine.slice(0) };
  const f = findFont(id);
  if (!f?.file) throw new Error('A font you added before is missing. Add it again under Fonts.');
  const r = await fetch(url(f));
  if (!r.ok) throw new Error(`${f.name} could not be loaded. Check your connection and try again.`);
  return { bytes: await r.arrayBuffer(), variation: f.variation };
}

async function adopt(id: string, name: string, bytes: ArrayBuffer) {
  const face = new FontFace(`NF ${id}`, bytes.slice(0));
  await face.load();
  document.fonts.add(face);
  own.set(id, bytes);
  return addFont(id, name);
}

/** Add someone's own TTF, OTF or WOFF font, and keep it in this browser. */
export async function importFont(file: File): Promise<FontEntry> {
  if (file.size > 15e6) throw new Error('That font is over 15 MB. Please use a smaller one.');
  const bytes = await file.arrayBuffer();
  const { parseFont } = await import('./geometry/text');
  const name = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'My font';
  const id = 'own-' + name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  try {
    parseFont(id, bytes.slice(0));
  } catch {
    throw new Error('That font could not be read. Please use a TTF, OTF or WOFF file.');
  }
  const f = await adopt(id, name, bytes);
  await keepFont({ id, name, bytes }).catch(() => {}); // a private window can't keep it
  return f;
}
export async function restoreFonts() {
  for (const f of await listFonts().catch(() => [])) await adopt(f.id, f.name, f.bytes).catch(() => {});
}
