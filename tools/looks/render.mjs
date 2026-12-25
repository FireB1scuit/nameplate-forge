// Takes the pictures on the Presets tab from the running app:  node tools/looks/render.mjs [url]
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:5173/';
mkdirSync('src/assets/looks', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
let jobs = null;
const work = async () => {
  const page = await (await browser.newContext({ viewport: { width: 900, height: 700 } })).newPage();
  page.on('pageerror', (e) => console.log(String(e)));
  await page.goto(url);
  await page.waitForSelector('.canvas[data-ready]');
  await page.evaluate(() => window.forge.settled());
  jobs ??= await page.evaluate(() => window.forge.presets.map((p) => p.name));
  for (let name; (name = jobs.shift()); ) {
    await page.evaluate((n) => {
      const f = window.forge;
      const p = f.presets.find((x) => x.name === n);
      const start = f.firstDesign();
      const line = { ...start.lines[0], text: p.sample };
      f.store.getState().load(p.apply({ ...start, lines: [line], base: { shape: 'flat', size: [100, 100], height: 4, inset: 0, sides: 6 } }));
    }, name);
    await page.waitForTimeout(60);
    await page.evaluate(() => window.forge.settled());
    await page.waitForTimeout(120);
    const { data, id, error } = await page.evaluate((n) => ({ data: window.forge.viewer.snapshot(480, 106), id: window.forge.presetId(n), error: window.forge.built.getState().error }), name);
    if (error) console.log(name, error);
    writeFileSync(`src/assets/looks/${id}.webp`, Buffer.from(data.split(',')[1], 'base64'));
  }
};
await Promise.all([work(), work(), work(), work()]);
await browser.close();
