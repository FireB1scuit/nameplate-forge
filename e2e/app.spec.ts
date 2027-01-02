import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

interface Forge {
  store: { getState(): { tab: string; design: { lines: { text: string; height: number; size: number }[]; symbols: { x: number }[]; base: { shape: string } } } };
  built: { getState(): { error: string | null; plate: { info: { W: number; lines: unknown[]; symbols: { x: number; y: number }[] } } } };
  settled(): Promise<void>;
  viewer: { place(x: number, y: number, w: number): { project(c: unknown): { x: number; y: number } }; camera: unknown; renderer: { domElement: HTMLElement } };
}
declare global {
  interface Window {
    forge: Forge;
  }
}
const settled = (p: Page) => p.evaluate(() => window.forge.settled());
const design = (p: Page) => p.evaluate(() => window.forge.store.getState().design);
const tab = (p: Page, name: string) => p.getByRole('navigation', { name: 'Parts of the nameplate' }).getByRole('button', { name, exact: true }).click();

let trouble: string[] = [];
test.beforeEach(async ({ page }) => {
  trouble = [];
  page.on('pageerror', (e) => trouble.push(e.message));
  page.on('console', (m) => m.type() === 'error' && trouble.push(m.text()));
  await page.goto('/');
  await page.waitForSelector('.canvas[data-ready]');
});
test.afterEach(() => expect(trouble).toEqual([]));

test('every tab opens', async ({ page }) => {
  for (const t of ['Presets', 'Name', 'Fonts', 'Base', 'Plate', 'Texture', 'Top rim', 'Bottom rim', 'Corners', 'Decorations', 'Materials', 'Save and print']) {
    await tab(page, t);
    await expect(page.getByRole('heading', { level: 2, name: t, exact: true })).toBeVisible();
  }
});

test('name, second line, engraving and undo', async ({ page }) => {
  await page.getByLabel('Name on the plate').fill('Marneus Calgar');
  await tab(page, 'Name');
  await page.getByRole('button', { name: 'Add a line' }).click();
  await page.getByLabel('Second line', { exact: true }).fill('Chapter Master');
  await settled(page);
  expect((await design(page)).lines.map((l) => l.text)).toEqual(['Marneus Calgar', 'Chapter Master']);
  await page.getByRole('radio', { name: 'Engraved' }).click();
  expect((await design(page)).lines[1].height).toBeLessThan(0);
  await page.getByRole('button', { name: 'Undo' }).click();
  expect((await design(page)).lines[1].height).toBeGreaterThan(0);
  await page.getByLabel('Size, exact').fill('2,1');
  await page.keyboard.press('Enter');
  expect((await design(page)).lines[1].size).toBe(2.1);
});

test('every base shape builds', async ({ page }) => {
  await tab(page, 'Base');
  for (const n of ['Oval', 'Square', 'Rectangle', 'Hex and more', 'No base', 'Round']) {
    await page.getByRole('radio', { name: n }).click();
    await settled(page);
    expect(await page.evaluate(() => window.forge.built.getState().error)).toBeNull();
  }
});

test('a symbol can be added from an army and dragged', async ({ page }) => {
  await tab(page, 'Decorations');
  await page.getByRole('button', { name: 'Add a symbol' }).click();
  await page.getByLabel('Search symbols').fill('skaven');
  await page.getByRole('button', { name: 'Rat', exact: true }).first().click();
  await settled(page);
  const now = await design(page);
  expect(now.symbols).toHaveLength(2);
  await page.getByRole('button', { name: 'Laid flat' }).click();
  await page.waitForTimeout(1500);
  const at = await page.evaluate(() => {
    const f = window.forge;
    const s = f.built.getState().plate.info.symbols[1];
    const q = f.viewer.place(s.x, s.y, 0.3).project(f.viewer.camera);
    const r = f.viewer.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height };
  });
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x - 60, at.y, { steps: 6 });
  await page.mouse.up();
  expect((await design(page)).symbols[1].x).toBeGreaterThan(now.symbols[1].x + 0.5);
});

test('downloads, share link and saved draft', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByLabel('Name on the plate').fill('Dante');
  await settled(page);
  await tab(page, 'Save and print');
  for (const kind of ['STL', '3MF']) {
    await page.getByRole('radio', { name: kind }).click();
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: `Download ${kind}` }).click()]);
    expect(file.suggestedFilename()).toBe(`dante.${kind.toLowerCase()}`);
    expect(readFileSync(await file.path()).length).toBeGreaterThan(50_000);
  }
  await page.getByRole('button', { name: 'Copy a share link' }).click();
  await expect(page.getByRole('alert')).toContainText('Link copied');
  const link = await page.evaluate(() => navigator.clipboard.readText());
  await page.reload();
  await page.waitForSelector('.canvas[data-ready]');
  expect((await design(page)).lines[0].text).toBe('Dante');
  const other = await context.newPage();
  await other.goto(link);
  await other.waitForSelector('.canvas[data-ready]');
  expect((await design(other)).lines[0].text).toBe('Dante');
});

test('Reset starts again, and Undo brings the plate back', async ({ page }) => {
  await page.getByLabel('Name on the plate').fill('Dante');
  await tab(page, 'Texture');
  await page.locator('.panel').getByRole('radio', { name: 'Scales', exact: true }).click();
  const mine = await design(page);
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByLabel('Name on the plate')).toHaveValue('Watch Captain Artemis');
  await settled(page);
  expect(await page.evaluate(() => window.forge.built.getState().plate.info.lines.length)).toBe(1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await design(page)).toEqual(mine);
});

test('the print preview shows each printer, and Paint preview ends it', async ({ page }) => {
  await settled(page);
  const stage = page.locator('.stage');
  const pick = async (name: string) => {
    await stage.getByRole('button', { name: /Print preview|Printed:/ }).click();
    await stage.getByRole('group', { name: 'Print preview' }).getByRole('button', { name }).click();
  };
  const shots: Record<string, Buffer> = { designed: await page.locator('.canvas canvas').screenshot() };
  for (const [name, key] of [['Resin printer, 0.05 mm layers', 'resin'], ['FDM, 0.4 mm nozzle, 0.08 mm layers', 'fdm04'], ['FDM, 0.2 mm nozzle, 0.08 mm layers', 'fdm02']] as const) {
    await pick(name);
    expect(await page.evaluate(() => (window.forge.store.getState() as unknown as { printer: string }).printer)).toBe(key);
    // the printed heights come back from the worker, then two frames draw them
    await page.waitForFunction((k) => (window.forge.viewer as unknown as { prints: Map<string, unknown> }).prints.has(k), key);
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))));
    shots[key] = await page.locator('.canvas canvas').screenshot();
  }
  await expect(stage.getByRole('button', { name: 'Printed: FDM 0.2' })).toHaveAttribute('aria-pressed', 'true');
  expect(shots.fdm04.equals(shots.designed)).toBe(false);
  expect(shots.fdm04.equals(shots.resin)).toBe(false);
  await stage.getByRole('button', { name: 'Paint preview' }).click();
  expect(await page.evaluate(() => (window.forge.store.getState() as unknown as { printer: string | null }).printer)).toBeNull();
  await expect(stage.getByRole('button', { name: 'Print preview' })).toHaveAttribute('aria-pressed', 'false');
  await pick('FDM, 0.4 mm nozzle, 0.08 mm layers');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(stage.getByRole('button', { name: 'Print preview' })).toHaveAttribute('aria-pressed', 'false');
});
