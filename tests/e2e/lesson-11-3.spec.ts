import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-3/';
const FIGS = ['fig-11-3a', 'fig-11-3b'];
const TASKS = [
  'fig-11-3a:ln-flip',
  'fig-11-3a:ln-zero',
  'fig-11-3b:ce-shrink',
  'fig-11-3b:ce-far',
  'fig-11-3b:ce-switch',
  'fig-11-3b:sp-pole',
  'fig-11-3b:sp-shrink',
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

// JacobLab's hooks (src/sims/JacobLab.tsx, header comment):
//   buttons by name: modes "העתקה לינארית", "תא קטן", "תא כדורי"; cell toggle "קווי הרשת"; "איפוס"
//   [data-control=…]: a, b, c, d (linear); preset (select, MP ids), d (cell: log₁₀ Δ, −2 … 0); r, theta, phi, d, az, el
//   (sphere); the canvas takes ←/→ (cell: u₀ by 0.05)
//   [data-readout=…]: linear jac, det, area, orient; cell fn, corner, jgen, jac, det, area, ratio; sphere edges, product,
//   volume, ratio
// Negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 11.3: change of coordinates and the Jacobian', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('מעבר קואורדינטות והיעקוביאן');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the two figures hydrate and draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of FIGS) {
      const c = page.locator(`#${fig} canvas`).first();
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figures start on (2, 1, 0.5, 1) with det 1.5 and on the polar cell at r = 1', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-11-3a');
    // det = 2·1 − 1·0.5 = 1.5, orientation kept
    await expect(readout(page, 'fig-11-3a', 'det')).toContainText('1.5');
    await expect(readout(page, 'fig-11-3a', 'orient')).toContainText('נשמר');
    await ready(page, 'fig-11-3b');
    // polar, corner (1, 0.5), Δ = 0.5: ∂(x, y)/∂(r, θ) = r = 1 at the corner
    await expect(readout(page, 'fig-11-3b', 'det')).toContainText('1');
    await expect(readout(page, 'fig-11-3b', 'ratio')).toBeVisible();
  });

  test('text steps drive the linear figure: a mirror (det −1) and a collapse (det 0)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-3a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-3a"]');
    // Explore: (2, 1, 0.5, 1), the shear (1, 1, 0, 1); sign: the mirror (1, 0, 0, −1), the collapse (1, 2, 1, 2)
    await expect(steps).toHaveCount(4);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-3a', 'det')).toContainText('−1');
    await expect(readout(page, 'fig-11-3a', 'orient')).toContainText('מתהפך');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-11-3a', 'orient')).toContainText('קורס לקו');
  });

  test('text steps drive the cell figure: the square map (Jacobian 5) and the spherical cell', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-3b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-3b"]');
    // cell polar (1, 0.5); polar (0.5, 0.5); polar (2.5, 1); square (1, 0.5); bend; notes-uv (1, 2); sphere
    await expect(steps).toHaveCount(7);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // 4(u² + v²) at (1, 0.5) = 5
    await expect(readout(page, 'fig-11-3b', 'det')).toContainText('5');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // −1/(2u) at u = 1
    await expect(readout(page, 'fig-11-3b', 'det')).toContainText('−0.5');

    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    // r = 2, θ = 60°, Δ = 0.3: r² sin θ Δ³ = 4 · 0.866 · 0.027 ≈ 0.0935
    await expect(readout(page, 'fig-11-3b', 'product')).toContainText('0.09');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-11-3"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader makes det J negative (d = −1): the flag flips, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-3a');
    // (2, 1, 0.5, −1): det = −2 − 0.5 = −2.5
    await slide(control(fig, 'd'), -1);
    await expect(readout(page, 'fig-11-3a', 'det')).toContainText('−2.5');
    await expect(readout(page, 'fig-11-3a', 'orient')).toContainText('מתהפך');
    await expect.poll(() => done(page, 'fig-11-3a:ln-flip')).toBeTruthy();
  });

  test('the reader shrinks the cell to Δ = 0.02, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-3b');
    // the cell's Δ slider is logarithmic: log₁₀ 0.02 ≈ −1.7
    await slide(control(fig, 'd'), -1.7);
    await expect(readout(page, 'fig-11-3b', 'corner')).toContainText('0.02');
    await expect.poll(() => done(page, 'fig-11-3b:ce-shrink')).toBeTruthy();
  });

  test('the reader moves the polar cell from r = 1 out to r = 2 with the keys, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-3b');
    const canvas = fig.locator('canvas').first();
    await canvas.focus();
    for (let k = 0; k < 20; k++) await page.keyboard.press('ArrowRight');
    await expect(readout(page, 'fig-11-3b', 'det')).toContainText('2');
    await expect.poll(() => done(page, 'fig-11-3b:ce-far')).toBeTruthy();
  });

  test('the reader shrinks the spherical cell to Δ ≤ 0.1, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-3b');
    await fig.getByRole('button', { name: 'תא כדורי' }).click();
    await slide(control(fig, 'd'), 0.08);
    await expect(readout(page, 'fig-11-3b', 'edges')).toBeVisible();
    await expect.poll(() => done(page, 'fig-11-3b:sp-shrink')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 5 is graded correct for Q-11.3-area-factor', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.3-matrix-entry', 'Q-11.3-polar', 'Q-11.3-area-factor', 'Q-11.3-negative', 'Q-11.3-polar-cell'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.3-area-factor"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('5');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-3-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-3-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-3-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'linear-map',
      'sign',
      'derivative-matrix',
      'rows',
      'cell',
      'matrix-vs-det',
      'polar',
      'other-maps',
      'direction',
      'spherical',
      'sphere-convention',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
