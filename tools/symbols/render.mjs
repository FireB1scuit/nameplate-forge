// Step 1: draws every source SVG large, in its own colours.
//   node tools/symbols/render.mjs <wh40k-icon checkout> <fa6-brands icons.json> <work folder>
// Sources: https://github.com/Certseeds/wh40k-icon (CC BY-NC-SA 4.0) and Font Awesome Free brands (CC BY 4.0).
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const [repo, brandsFile, out] = process.argv.slice(2);
const root = `${repo}/src/svgs`;
const N = 1024;
const files = {};
const walk = (d) => {
  for (const f of readdirSync(`${root}/${d}`, { withFileTypes: true })) {
    if (/astartes_chapters|astartes_legion|adeptus_astartes|^legions$/.test(f.name)) continue; // already in chapters.json
    if (f.isDirectory()) walk(`${d}/${f.name}`);
    else if (f.name.endsWith('.svg'))
      files[`${d}/${f.name.slice(0, -4)}`] = readFileSync(`${root}/${d}/${f.name}`, 'utf8');
  }
};
for (const d of ['human_imperium', 'chaos', 'xenos', 'general']) walk(d);

const brands = JSON.parse(readFileSync(brandsFile, 'utf8'));
for (const n of ['empire', 'rebel', 'jedi-order', 'sith', 'mandalorian', 'galactic-republic', 'galactic-senate', 'old-republic', 'first-order', 'first-order-alt', 'trade-federation', 'phoenix-squadron', 'wolf-pack-battalion']) {
  const i = brands.icons[n];
  const w = i.width ?? brands.width;
  const h = i.height ?? brands.height;
  files[`sw/${n}`] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" color="#000">${i.body}</svg>`;
}

mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });
const jobs = Object.entries(files);
const index = {};
const work = async () => {
  const p = await b.newPage();
  for (let j; (j = jobs.pop()); ) {
    const url = await p.evaluate(
      async ([svg, N]) => {
        // give it a pixel size, so it is drawn sharp
        const doc = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
        const vb = (doc.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
        const w = vb[2] || parseFloat(doc.getAttribute('width'));
        const h = vb[3] || parseFloat(doc.getAttribute('height'));
        const k = N / Math.max(w, h);
        doc.setAttribute('width', w * k);
        doc.setAttribute('height', h * k);
        if (!vb[2]) doc.setAttribute('viewBox', `0 0 ${w} ${h}`);
        const im = new Image();
        im.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(new XMLSerializer().serializeToString(doc));
        await im.decode();
        const c = document.createElement('canvas');
        c.width = w * k;
        c.height = h * k;
        c.getContext('2d').drawImage(im, 0, 0, w * k, h * k);
        return c.toDataURL('image/png');
      },
      [j[1], N],
    );
    const f = `${Object.keys(index).length}_${Math.random().toString(36).slice(2, 7)}.png`;
    index[j[0]] = f;
    writeFileSync(`${out}/${f}`, Buffer.from(url.split(',')[1], 'base64'));
  }
};
await Promise.all([work(), work(), work(), work()]);
writeFileSync(`${out}/index.json`, JSON.stringify(index));
console.log(Object.keys(index).length, 'drawn');
await b.close();
