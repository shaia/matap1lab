import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-1/';
const FIGS = ['fig-10-1a', 'fig-10-1b', 'fig-10-1c'];
const TASKS = [
  'fig-10-1a:lv-sweep',
  'fig-10-1a:lv-empty',
  'fig-10-1a:lv-rotate',
  'fig-10-1a:sl-switch',
  'fig-10-1a:sl-move',
  'fig-10-1b:dm-out',
  'fig-10-1b:dm-edge',
  'fig-10-1c:pt-close',
  'fig-10-1c:pt-two',
  'fig-10-1c:pt-lines',
];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// MapLab's hooks (src/sims/MapLab.tsx, header comment):
//   buttons by name: modes "קווי גובה", "חתכים", "תחום ההגדרה", "מסלולים"; "איפוס"
//   [data-control=…] selects: preset ("הפונקציה"), axis ("החתך"), path ("המסלול")
//   [data-control=…] inputs: c, at, px, py, m, k, x, az, el
//   [data-readout=…]: levels fn, c, eq, kind, empty, point; slices fn, axis, at, eq;
//                     domain fn, text, conds, status (data-inside), p, value, area; paths fn, path, x, value, along, limit, bound
// Numbers use U+2212 for minus. The exact text of `eq` / `along` (TeX turned into text) is matched loosely.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 10.1: graphs, level curves and sections', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('גרפים, קווי גובה וחתכים');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the three figures hydrate and draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of FIGS) {
      const c = page.locator(`#${fig} canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figures start on the hill at c = 8, the disk with an inside point, and xy/(x²+y²) on y = x', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-1a');
    // 10 − x² − 4y² = 8  ⇔  x² + 4y² = 2: an ellipse
    await expect(readout(page, 'fig-10-1a', 'eq')).toContainText('2');
    await expect(readout(page, 'fig-10-1a', 'empty')).toHaveCount(0);
    await expect(readout(page, 'fig-10-1a', 'point')).toHaveCount(0);
    await ready(page, 'fig-10-1b');
    await expect(readout(page, 'fig-10-1b', 'status')).toHaveAttribute('data-inside', 'true');
    await ready(page, 'fig-10-1c');
    // along y = x: f = m/(1 + m²) = 1/2
    await expect(readout(page, 'fig-10-1c', 'along')).toContainText(/1\/2|0\.5|½/);
  });

  test('text steps drive the level figure: an ellipse at c = 1, a point at c = 10, nothing at c = 12, the section z = 10 − x²', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-1a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-1a"]');
    // Explore bowl c 8; level curves bowl c 1, c 10, c 12; spacing paraboloid c 2, plane c 0, bump c 2;
    // sections slices bowl y 0, slices bowl x 1, saddle c 1, saddle c 0, slices saddle y 0, slices saddle x 0
    await expect(steps).toHaveCount(13);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-1a', 'eq')).toContainText('9');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-10-1a', 'point')).toBeVisible();

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-1a', 'empty')).toBeVisible();

    await steps.nth(7).scrollIntoViewIfNeeded();
    await steps.nth(7).click();
    await expect(readout(page, 'fig-10-1a', 'eq')).toContainText('10');
  });

  test('text steps drive the domain and path figures', async ({ page }) => {
    await page.goto(LESSON);
    const b = page.locator('#fig-10-1b');
    await b.scrollIntoViewIfNeeded();
    await hydrated(b.locator('canvas').first());
    const dsteps = page.locator('.step[data-fig="fig-10-1b"]');
    // disk (1, 1), lnparab (0, 1), lnxy (1, 1), strip (0, 0); the ring is named in the text only (its area readout
    // would answer Q-10.1-domain-area)
    await expect(dsteps).toHaveCount(4);
    await dsteps.nth(1).scrollIntoViewIfNeeded();
    await dsteps.nth(1).click();
    await expect(readout(page, 'fig-10-1b', 'status')).toHaveAttribute('data-inside', 'true');

    const c = page.locator('#fig-10-1c');
    await c.scrollIntoViewIfNeeded();
    await hydrated(c.locator('canvas').first());
    const psteps = page.locator('.step[data-fig="fig-10-1c"]');
    // xy2 m 0, xy2 m 1; parab line m 2, parab parabola k 1; xysqrt line m 1, xysqrt parabola k −2
    await expect(psteps).toHaveCount(6);
    // x²y/(x⁴ + y²) along y = x²: 1/2, while every line gives 0
    await psteps.nth(3).scrollIntoViewIfNeeded();
    await psteps.nth(3).click();
    await expect(readout(page, 'fig-10-1c', 'along')).toContainText(/1\/2|0\.5|½/);
    await expect(readout(page, 'fig-10-1c', 'limit')).toContainText('אין גבול');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-1"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader raises c above 10 on the hill: the level set is empty, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-1a');
    await slide(control(fig, 'c'), 11);
    await expect(readout(page, 'fig-10-1a', 'empty')).toBeVisible();
    await expect.poll(() => done(page, 'fig-10-1a:lv-empty')).toBeTruthy();
  });

  test('the reader moves the test point out of the disk: the readout says so, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-1b');
    await expect(readout(page, 'fig-10-1b', 'status')).toHaveAttribute('data-inside', 'true');
    // the disk x² + y² ≤ 4: the point (2.5, y) is outside for every y
    await slide(control(fig, 'px'), 2.5);
    await expect(readout(page, 'fig-10-1b', 'status')).toHaveAttribute('data-inside', 'false');
    await expect.poll(() => done(page, 'fig-10-1b:dm-out')).toBeTruthy();
  });

  test('the reader brings the point on the path close to the origin, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-1c');
    await slide(control(fig, 'x'), 0.01);
    // xy/(x² + y²) on y = x is 1/2 at every x ≠ 0
    await expect(readout(page, 'fig-10-1c', 'value')).toContainText(/0\.5|1\/2|½/);
    await expect.poll(() => done(page, 'fig-10-1c:pt-close')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 5 is graded correct for Q-10.1-level-value', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.1-level-value', 'Q-10.1-density', 'Q-10.1-read-contours', 'Q-10.1-domain-points', 'Q-10.1-continuity']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.1-level-value"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('5');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-1-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-1-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-1-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'two-variables',
      'level-curves',
      'spacing',
      'density',
      'sections',
      'three-variables',
      'domain',
      'domain-intersect',
      'limits',
      'two-paths',
      'lines-not-enough',
      'bound',
      'continuity',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
