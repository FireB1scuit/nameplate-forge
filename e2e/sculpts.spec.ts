// Sculpts: the library, and bringing in a model of your own.
import { expect, test, type Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
let trouble: string[] = [];
test.beforeEach(async ({ page }) => {
  trouble = [];
  page.on('pageerror', (e) => trouble.push(e.message));
  page.on('console', (m) => m.type() === 'error' && trouble.push(m.text()));
  await page.goto('/');
  await page.waitForSelector('.canvas[data-ready]');
  await page.getByRole('navigation', { name: 'Parts of the nameplate' }).getByRole('button', { name: 'Decorations', exact: true }).click();
});
test.afterEach(() => expect(trouble).toEqual([]));

/** How much of the finished plate is made of each sculpt material, by its number. */
const madeOf = (page: Page): Promise<Record<number, number>> =>
  page.evaluate(async () => {
    const f = (window as any).forge;
    await f.settled();
    if (f.built.getState().error) throw new Error(f.built.getState().error);
    const { c } = f.built.getState().plate.zones;
    const out: Record<number, number> = {};
    for (let i = 1; i < c.length; i += 4) if (c[i]) out[c[i] / 16] = (out[c[i] / 16] ?? 0) + 1;
    return out;
  });
const last = (page: Page) => page.evaluate(() => (window as any).forge.store.getState().design.symbols.at(-1));

/** A stepped pyramid 20 mm across and 8 mm tall, as a binary STL. */
function pyramid() {
  const tri: number[][] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => tri.push([...a, ...b, ...c], [...a, ...c, ...d]);
  for (const [r, z0, z1] of [[10, 0, 4], [5, 4, 8]]) {
    const at = (x: number, y: number, z: number) => [x * r, y * r, z];
    const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    ring.forEach(([x, y], i) => {
      const [u, v] = ring[(i + 1) % 4];
      quad(at(x, y, z0), at(u, v, z0), at(u, v, z1), at(x, y, z1));
    });
    quad(at(-1, -1, z1), at(1, -1, z1), at(1, 1, z1), at(-1, 1, z1));
    quad(at(-1, 1, z0), at(1, 1, z0), at(1, -1, z0), at(-1, -1, z0));
  }
  const b = Buffer.alloc(84 + tri.length * 50);
  b.writeUInt32LE(tri.length, 80);
  tri.forEach((t, i) => t.forEach((v, k) => b.writeFloatLE(v, 84 + i * 50 + 12 + k * 4)));
  return b;
}

test('your own STL becomes a sculpt on the plate, and is still there after a reload', async ({ page }) => {
  const before = await madeOf(page);
  await page.getByRole('button', { name: 'Import your own STL' }).click();
  await expect(page.getByText('Drop an STL, OBJ, 3MF or GLB here')).toBeVisible();
  await page.locator('dialog input[type=file]').setInputFiles({ name: 'Ziggurat.stl', mimeType: 'model/stl', buffer: pyramid() });
  await expect(page.getByRole('heading', { name: 'Which side of “Ziggurat” should face out?' })).toBeVisible();
  await expect(page.locator('dialog .sides button')).toHaveCount(6);
  await page.locator('dialog').getByRole('button', { name: 'Top', exact: true }).click();
  await expect(page.locator('dialog')).toHaveCount(0);

  const s = await last(page);
  expect(s.art).toMatchObject({ kind: 'model', name: 'Ziggurat', tall: 0.4 });
  const steel = await madeOf(page);
  expect(steel[2]).toBeGreaterThan((before[2] ?? 0) + 500);

  // painted as something else
  await page.getByRole('radio', { name: 'Stone', exact: true }).click();
  const stone = await madeOf(page);
  expect(stone[12]).toBeGreaterThan(500);
  expect(stone[2] ?? 0).toBeLessThan(steel[2]);

  // it stands up from the plate in two steps, so the print has more metal in it
  const volume = () => page.evaluate(() => (window as any).forge.built.getState().plate.volume);
  const deep = await volume();
  await page.getByRole('button', { name: 'Remove', exact: true }).first().click(); // the newest is on top
  await madeOf(page);
  expect(await volume()).toBeLessThan(deep - 1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await madeOf(page);

  await page.waitForTimeout(800); // the draft is saved shortly after the last change
  await page.reload();
  await page.waitForSelector('.canvas[data-ready]');
  expect((await last(page)).art).toMatchObject({ kind: 'model', name: 'Ziggurat', mat: 'stone' });
  expect((await madeOf(page))[12]).toBeGreaterThan(500);
});

test('a file that is not a model is turned away kindly', async ({ page }) => {
  await page.getByRole('button', { name: 'Import your own STL' }).click();
  await page.locator('dialog input[type=file]').setInputFiles({ name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
  await expect(page.getByRole('alert')).toContainText('Please use an STL, OBJ, 3MF or GLB file.');
  await page.locator('dialog input[type=file]').setInputFiles({ name: 'broken.stl', mimeType: 'model/stl', buffer: Buffer.from('hello') });
  await expect(page.getByRole('alert')).toContainText(/could not be read|no shape/);
});

test('sculpts can be found by theme and added', async ({ page }) => {
  await page.getByRole('button', { name: 'Add a sculpt' }).click();
  await page.getByLabel('Search sculpts').fill('viking');
  await page.locator('dialog').getByRole('button', { name: 'Longship', exact: true }).click();
  expect((await last(page)).art).toEqual({ kind: 'gear', name: 'longship' });
  const made = await madeOf(page);
  for (const m of [1, 3, 4, 6]) expect(made[m], `material ${m}`).toBeGreaterThan(50); // sail, shields, hull, stripes
  await page.getByRole('button', { name: 'Add a sculpt' }).click();
  for (const shelf of ['Animals', 'Hobbies and home', 'Skulls']) {
    await page.locator('dialog nav').getByRole('button', { name: shelf, exact: true }).click();
    await expect(page.locator('dialog h3').first()).toContainText(shelf);
  }
});
