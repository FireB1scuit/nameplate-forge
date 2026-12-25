// The name must stay on the plate whatever is clicked, dragged or slid.
import { expect, test, type Page } from '@playwright/test';

/* eslint-disable @typescript-eslint/no-explicit-any */
const open = async (page: Page) => {
  const trouble: string[] = [];
  page.on('pageerror', (e) => trouble.push(e.message));
  page.on('console', (m) => m.type() === 'error' && trouble.push(m.text()));
  await page.goto('/');
  await page.waitForSelector('.canvas[data-ready]');
  return trouble;
};
const lines = (page: Page) =>
  page.evaluate(() =>
    (window as any).forge.store.getState().design.lines.map((l: any) => [l.text, l.x, l.y]),
  );
/**
 * Pixels the name covers on the plate as it is really drawn: the plate is drawn twice with only the name's
 * colour changed. `area` is how many its letters take up on the picture, so tiny lettering is judged fairly.
 */
const inkOnScreen = (page: Page, w = 900, h = 240) =>
  page.evaluate(
    async ([w, h]) => {
      const f = (window as any).forge;
      await f.settled();
      const { paint } = f.store.getState().design;
      const shot = async (c: string) => {
        const loud = { c, f: 'glow' };
        f.viewer.setPaint({ ...paint, name: loud, sub: loud, follow: {}, wash: 0, edge: 0 }, true);
        const im = new Image();
        im.src = f.viewer.snapshot(w, h);
        await im.decode();
        const cv = document.createElement('canvas');
        [cv.width, cv.height] = [w, h];
        const g = cv.getContext('2d')!;
        g.drawImage(im, 0, 0);
        return g.getImageData(0, 0, w, h).data;
      };
      const [a, b] = [await shot('#ff00ff'), await shot('#00ff00')];
      f.viewer.setPaint(paint, f.store.getState().painted);
      let ink = 0;
      for (let i = 0; i < a.length; i += 4) ink += Math.min(1, Math.abs(a[i + 1] - b[i + 1]) / 200);
      const { W, y0, y1, lines } = f.built.getState().plate.info;
      const scale = Math.min(w / W, h / (y1 - y0));
      // count the part on the plate
      const area = lines.reduce((n: number, l: any) => n + Math.max(0, Math.min(l.box[2], W / 2) - Math.max(l.box[0], -W / 2)) * (l.box[3] - l.box[1]), 0) * scale * scale;
      return { ink: Math.round(ink), area: Math.round(area) };
    },
    [w, h] as const,
  );
const middleOfName = (page: Page) =>
  page.evaluate(() => {
    const f = (window as any).forge;
    const b = f.built.getState().plate.info.lines[0].box;
    const q = f.viewer
      .place((b[0] + b[2]) / 2 + 1, (b[1] + b[3]) / 2, 0.3)
      .project(f.viewer.camera);
    const r = f.viewer.renderer.domElement.getBoundingClientRect();
    return { x: r.left + ((q.x + 1) / 2) * r.width, y: r.top + ((1 - q.y) / 2) * r.height };
  });
const drag = async (page: Page, dx: number, dy: number) => {
  const at = await middleOfName(page);
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x + dx, at.y + dy, { steps: 8 });
  await page.mouse.up();
  await page.evaluate(() => (window as any).forge.settled());
};

test('dragging on the letters turns the view on every tab but Name', async ({ page }) => {
  const trouble = await open(page);
  const before = await lines(page);
  const { ink } = await inkOnScreen(page);
  expect(ink).toBeGreaterThan(600);
  for (const tab of [
    'Presets',
    'Fonts',
    'Base',
    'Plate',
    'Texture',
    'Top rim',
    'Bottom rim',
    'Corners',
    'Decorations',
    'Materials',
    'Save and print',
  ]) {
    await page.locator('.rail').getByRole('button', { name: tab, exact: true }).click();
    await page.getByRole('button', { name: 'Front', exact: true }).click();
    await page.waitForTimeout(650);
    const eye = () =>
      page.evaluate(() =>
        (window as any).forge.viewer.camera.position.toArray().map((v: number) => Math.round(v)),
      );
    const was = await eye();
    await drag(page, 70, -45);
    expect(await lines(page), tab).toEqual(before);
    expect(await eye(), `${tab}: the view turned`).not.toEqual(was);
    await expect(page.getByRole('heading', { level: 2, name: tab, exact: true })).toBeVisible();
  }
  expect((await inkOnScreen(page)).ink).toBeGreaterThan(ink * 0.95);
  expect(trouble).toEqual([]);
});

test('on the Name tab it can be moved, but not off the plate', async ({ page }) => {
  await open(page);
  await page.getByLabel('Name on the plate').fill('Dante');
  await page.locator('.rail').getByRole('button', { name: 'Name', exact: true }).click();
  await page.getByRole('button', { name: 'Laid flat' }).click();
  await page.waitForTimeout(700);
  const { ink } = await inkOnScreen(page);
  for (const [dx, dy] of [
    [500, 0],
    [-900, 0],
    [0, -300],
    [0, 500],
    [600, 300],
  ]) {
    await drag(page, dx, dy);
    expect((await inkOnScreen(page)).ink, `after ${dx}, ${dy}`).toBeGreaterThan(ink * 0.75);
  }
});

for (const seed of [1, 2, 3, 4])
  test(`pressing anything at all keeps it there (run ${seed})`, async ({ page }) => {
    const trouble = await open(page);
    // half the runs stay in the quick drafts seen while a slider moves, and get through far more
    const quick = seed % 2 === 1;
    if (quick) await page.evaluate(() => (window as any).forge.store.setState({ live: true }));
    const start = await page.evaluate(() =>
      JSON.stringify((window as any).forge.store.getState().design),
    );
    const until = Date.now() + 22_000;
    const log: string[] = [];
    let least = 1;
    for (let step = 0; Date.now() < until; step++) {
      const did = await page.evaluate(
        async ({ seed, step, quick }) => {
          const f = (window as any).forge;
          let n = (seed * 7919 + step * 104729) % 2147483647;
          const r = () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646;
          for (let i = 0; i < 4; i++) r();
          const pick = <T>(l: T[]) => l[Math.floor(r() * l.length)];
          const tabs = [
            'presets',
            'name',
            'fonts',
            'base',
            'plate',
            'base',
            'plate',
            'texture',
            'top',
            'bottom',
            'corners',
            'symbols',
            'materials',
          ];
          const tab = pick(tabs);
          f.store.getState().setTab(tab);
          await new Promise((ok) => setTimeout(ok, 30));
          document
            .querySelectorAll('.panel details')
            .forEach((d) => ((d as HTMLDetailsElement).open = true));
          const all = Array.from(
            document.querySelectorAll<HTMLElement>(
              '.panel button:not([disabled]), .panel input[type=range], .panel input[type=checkbox]',
            ),
          );
          const el = pick(
            all.filter(
              (e) => !/^Remove (Name|Second|Line)/.test(e.getAttribute('aria-label') ?? ''),
            ),
          );
          const what = `${tab}: ${el.getAttribute('aria-label') ?? (el.textContent || (el as HTMLInputElement).labels?.[0]?.textContent) ?? el.tagName}`;
          if (el instanceof HTMLInputElement && el.type === 'range') {
            const v = +el.min + r() * (+el.max - +el.min);
            if (!quick) f.store.getState().begin();
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(
              el,
              String(v),
            );
            el.dispatchEvent(new Event('input', { bubbles: true }));
            if (!quick) f.store.getState().end();
          } else el.click();
          await new Promise((ok) => setTimeout(ok, 60));
          const box = document.querySelector('dialog[open]');
          if (box) {
            await new Promise((ok) => setTimeout(ok, 250));
            const choice = Array.from(box.querySelectorAll<HTMLElement>('.grid button')).slice(
              0,
              200,
            );
            (choice.length
              ? pick(choice)
              : box.querySelector<HTMLElement>('header .icon')!
            ).click();
          }
          await f.settled();
          return what;
        },
        { seed, step, quick },
      );
      log.push(did);
      const story = `after ${log.slice(-6).join(' → ')}`;
      const now = await page.evaluate(() => {
        const f = (window as any).forge;
        const b = f.built.getState();
        const d = f.store.getState().design;
        return {
          error: b.error,
          finite: b.plate.vertices.every(Number.isFinite),
          through: d.lines[0].through, shrink: d.plate.shrink, warnings: b.plate.warnings,
          size: b.plate.info.lines[0]?.size ?? 0,
          words: d.lines[0].text,
        };
      });
      expect(now.error, story).toBeNull();
      expect(now.finite, story).toBe(true);
      expect(now.words, story).toBe('Watch Captain Artemis');
      expect(now.size, story).toBeGreaterThan(0);
      if (now.through) continue;
      const seen = await inkOnScreen(page);
      expect(seen.ink, story).toBeGreaterThan(0);
      // with "Shrink to fit" off a name may be cut short, but never without saying so
      if (!now.shrink && now.warnings.length) continue;
      least = Math.min(least, seen.ink / seen.area);
      expect(seen.ink, story).toBeGreaterThan(seen.area * 0.04);
    }
    expect(trouble).toEqual([]);
    expect(log.length).toBeGreaterThan(5);
    console.log(`run ${seed}: ${log.length} presses, never less than ${(least * 100).toFixed(0)}% ink`);
    if (quick) return;
    // and every step can be taken back
    const back = await page.evaluate(() => {
      const f = (window as any).forge;
      for (let i = 0; i < 400 && f.store.getState().past.length; i++) f.store.getState().undo();
      return JSON.stringify(f.store.getState().design);
    });
    expect(back).toBe(start);
  });
