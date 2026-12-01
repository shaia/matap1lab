import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-8/';
const CELLS = 'fig-12-8a';
const AREA = 'fig-12-8b';
const TASKS = [
  'fig-12-8a:ce-refine',
  'fig-12-8a:ce-cancel',
  'fig-12-8a:ce-field',
  'fig-12-8b:ar-run',
  'fig-12-8b:ar-form',
  'fig-12-8b:ar-ab',
];

// GreenLab's hooks (src/sims/GreenLab.tsx, header comment):
//   buttons by name: the toggle "ביטול על הצלעות הפנימיות" (cells), "הפעלה" / "עצירה" (area, not in still mode), "איפוס"
//   [data-control=…]: preset (select "השדה", GF ids), region (select "התחום", GR ids), form (select "הנוסחה": xdy, ydx, half),
//                     n (input 1 … 12), t (input, C's range; max = its end), a, b (inputs 0.5 … 3, ellipse only)
//   [data-readout=…]: cells: fn, region, scale, curl, exact (GX), cells (Σ circulations), curlsum, cancel
//                     area: region, form, point, running, total (only at the end of C: the running total and the exact area)
// Exact values are plain text with U+2212 for minus (GX in src/math/green.ts: '2', '−4/3', '4π', '−π', …).
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const select = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] select, select[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number | string) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Run the point of the area figure over the whole of C: t to the start, then to the end of its range. */
async function runAll(fig: Locator) {
  const t = control(fig, 't');
  const max = await t.getAttribute('max');
  await slide(t, 0);
  await slide(t, max ?? 0);
}

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, id: string) {
  const f = page.locator(`#${id}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe("lesson 12.8: Green's theorem", () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('משפט גרין');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('both figures hydrate and draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of [CELLS, AREA]) {
      const c = page.locator(`#${id} canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the cells figure starts on (−y, x) over the unit square: the boundary integral and the cells both give 2', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, CELLS);
    // ∮ −y dx + x dy over ∂[0,1]² = ∬ 2 dA = 2; the n² cell circulations add up to it for every n
    await expect(readout(page, CELLS, 'exact')).toContainText('2');
    await expect(readout(page, CELLS, 'cells')).toContainText('2');
  });

  test('text steps drive the cells figure: the notes field on the triangle, rotation on the ellipse, shear on the disk', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${CELLS}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${CELLS}"]`);
    // Explore: rotation/square, shear/triangle; cells-sum: rotation/square with cancel; statement: notes/triangle;
    // everywhere: rotation/ellipse, shear/disk
    await expect(steps).toHaveCount(6);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // (xy, y²) on the triangle (0,0), (2,0), (0,2): ∬ −x dA = −4/3
    await expect(readout(page, CELLS, 'exact')).toContainText('−4/3');

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    // (−y, x) on the ellipse x²/4 + y² ≤ 1: 2 · 2π = 4π
    await expect(readout(page, CELLS, 'exact')).toContainText('4π');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // (y, 0) on the unit disk: −area = −π
    await expect(readout(page, CELLS, 'exact')).toContainText('−π');

    await expect(page.locator(`.step[data-fig="${AREA}"]`)).toHaveCount(3);
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator(`.step[data-fig="${CELLS}"], .step[data-fig="${AREA}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader refines to n = 6: the cells still add up to the boundary integral, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, CELLS);
    await slide(control(fig, 'n'), 6);
    await expect(readout(page, CELLS, 'cells')).toContainText('2');
    await expect.poll(() => done(page, 'fig-12-8a:ce-refine')).toBeTruthy();
  });

  test('the reader turns on the interior-edge toggle, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, CELLS);
    const toggle = fig.getByRole('button', { name: 'ביטול על הצלעות הפנימיות' });
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => done(page, 'fig-12-8a:ce-cancel')).toBeTruthy();
  });

  test('the reader picks the shear field on the square: −1 = −area, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, CELLS);
    await select(fig, 'preset').selectOption('shear');
    // ∮ y dx over ∂[0,1]² = ∬ −1 dA = −1
    await expect(readout(page, CELLS, 'exact')).toContainText('−1');
    await expect.poll(() => done(page, 'fig-12-8a:ce-field')).toBeTruthy();
  });

  test('the reader runs the point around the ellipse: ∮ x dy = 2π = πab, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, AREA);
    await runAll(fig);
    await expect(readout(page, AREA, 'total')).toContainText('2π');
    await expect.poll(() => done(page, 'fig-12-8b:ar-run')).toBeTruthy();
  });

  test('the reader changes the form and runs again: the same area, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, AREA);
    await select(fig, 'form').selectOption('half');
    await runAll(fig);
    await expect(readout(page, AREA, 'total')).toContainText('2π');
    await expect.poll(() => done(page, 'fig-12-8b:ar-form')).toBeTruthy();
  });

  test('the reader changes a on the ellipse, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, AREA);
    await slide(control(fig, 'a'), 1.5);
    await expect.poll(() => done(page, 'fig-12-8b:ar-ab')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 6 is graded correct for Q-12.8-triangle-area', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.8-statement', 'Q-12.8-circle', 'Q-12.8-orientation', 'Q-12.8-hypotheses', 'Q-12.8-triangle-area'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.8-triangle-area"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('6');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-8-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-8-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-8-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'cells-sum',
      'green-statement',
      'green-formula',
      'circulation-everywhere',
      'orientation',
      'hypotheses',
      'both-ways',
      'area',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
