import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-3/';
const FIGS = ['fig-12-3a', 'fig-12-3b'];
const TASKS = ['fig-12-3a:gr-cell', 'fig-12-3a:gr-refine', 'fig-12-3a:gr-nor', 'fig-12-3a:gr-ray', 'fig-12-3b:ga-grow'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// PolarLab's hooks (src/sims/PolarLab.tsx, header comment):
//   buttons by name: modes "רשת קוטבית", "אינטגרל גאוס"; toggles "קרן מהראשית", "בלי הגורם r", "הערך המדויק" (grid),
//   "הגבול" (gauss); "איפוס"
//   [data-control=…]: region, f (selects); nr, nt, ray (degrees, only while the ray is on), T (inputs)
//   canvas: grid ↑/↓ move the selected cell outward / inward, →/← to the next / previous wedge; gauss ←/→ change T
//   [data-readout=…]: grid region, integrand, cell, cell-area, sum, value, ray; gauss T, inner, square, outer, chain, limit
// Numbers have 4 significant figures and use U+2212 for minus.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const select = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] select, select[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 12.3: double integrals in polar coordinates', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('אינטגרל כפול בקואורדינטות קוטביות');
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

  test('the figures start on the disk of radius 2 (sum 4π, no exact value shown) and on T = 1', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-12-3a');
    // f = 1 on the disk: the midpoint cells' areas are exact, so the sum is 4π ≈ 12.57 for every nr, nt
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('12.57');
    await expect(readout(page, 'fig-12-3a', 'value')).toHaveCount(0);
    await ready(page, 'fig-12-3b');
    // (π/4)(1 − e^(−1)) ≈ 0.4965 ≤ I(1)² ≈ 0.5577 ≤ (π/4)(1 − e^(−2)) ≈ 0.6791; the limit stays hidden
    await expect(readout(page, 'fig-12-3b', 'inner')).toContainText('0.4965');
    await expect(readout(page, 'fig-12-3b', 'square')).toContainText('0.5577');
    await expect(readout(page, 'fig-12-3b', 'outer')).toContainText('0.6791');
    await expect(readout(page, 'fig-12-3b', 'limit')).toHaveCount(0);
  });

  test('text steps drive the grid: the cell π/128, the lucky 4π without r, the annulus 2π, the two rays', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-3a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-3a"]');
    // Explore (disk 4 × 12); the cell (disk 8 × 24); noR on the disk; noR on the annulus; e^(x²+y²); cardioid ray 1;
    // offset ray 0.5
    await expect(steps).toHaveCount(7);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // the cell 0.25 ≤ r ≤ 0.5, π/4 ≤ θ ≤ π/3: ½(0.5² − 0.25²)(π/12) = π/128 ≈ 0.02454
    await expect(readout(page, 'fig-12-3a', 'cell-area')).toContainText('0.02454');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    // without r on the disk of radius 2: ∫₀² dr · 2π = 4π, the same as with r
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('חסר הגורם r');
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('12.57');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // without r on the annulus 1 ≤ r ≤ 2: 2π ≈ 6.283 (the area is 3π)
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('6.283');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // the cardioid's ray at θ₀ = 1 leaves at 1 + cos 1 ≈ 1.540
    await expect(readout(page, 'fig-12-3a', 'ray')).toContainText('1.54');

    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    // the offset disk's ray at θ₀ = 0.5 leaves at 2 sin 0.5 ≈ 0.959
    await expect(readout(page, 'fig-12-3a', 'ray')).toContainText('0.959');
  });

  test('text steps drive the Gauss figure: T = 1.5 squeezes the three values', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-3b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-3b"]');
    await expect(steps).toHaveCount(2);
    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // T = 1.5: 0.7026 ≤ 0.7331 ≤ 0.7767
    await expect(readout(page, 'fig-12-3b', 'chain')).toContainText('0.7026');
    await expect(readout(page, 'fig-12-3b', 'chain')).toContainText('0.7767');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-12-3"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader moves the selected cell from the inner ring to the outer one, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-3a');
    // default disk, nr 4: the selected cell 0.5 ≤ r ≤ 1 (inner); two steps outward: 1.5 ≤ r ≤ 2 (r_mid 1.75 ≥ 1.6)
    const canvas = fig.locator('canvas').first();
    await canvas.focus();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(readout(page, 'fig-12-3a', 'cell')).toContainText('1.5 ≤ r ≤ 2');
    await expect.poll(() => done(page, 'fig-12-3a:gr-cell')).toBeTruthy();
  });

  test('the reader refines the grid to 12 × 24, and the sum on the disk stays 4π', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-3a');
    await slide(control(fig, 'nr'), 12);
    await slide(control(fig, 'nt'), 24);
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('288');
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('12.57');
    await expect.poll(() => done(page, 'fig-12-3a:gr-refine')).toBeTruthy();
  });

  test('the reader turns the factor r off and on, on the annulus: 2π, then 3π, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-3a');
    await select(fig, 'region').selectOption('annulus');
    const noR = fig.getByRole('button', { name: 'בלי הגורם r' });
    await noR.click();
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('6.283');
    await noR.click();
    await expect(readout(page, 'fig-12-3a', 'sum')).toContainText('9.425');
    await expect.poll(() => done(page, 'fig-12-3a:gr-nor')).toBeTruthy();
  });

  test('the reader turns the ray on the cardioid by 60°, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-3a');
    await select(fig, 'region').selectOption('cardioid');
    await fig.getByRole('button', { name: 'קרן מהראשית' }).click();
    // the toggle starts the ray at 60° on a full turn; move it to 120°: r₂ = 1 + cos 120° = 0.5
    await slide(control(fig, 'ray'), 120);
    await expect(readout(page, 'fig-12-3a', 'ray')).toContainText('0.5');
    await expect.poll(() => done(page, 'fig-12-3a:gr-ray')).toBeTruthy();
  });

  test('the reader raises T to 2.5: the three values squeeze towards π/4, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-3b');
    await slide(control(fig, 'T'), 2.5);
    // T = 2.5: 0.7839 ≤ 0.7848 ≤ 0.7854
    await expect(readout(page, 'fig-12-3b', 'chain')).toContainText('0.7839');
    await expect(readout(page, 'fig-12-3b', 'chain')).toContainText('0.7848');
    await expect.poll(() => done(page, 'fig-12-3b:ga-grow')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 4.3552 (2π ln 2) is graded correct for Q-12.3-annulus', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.3-element', 'Q-12.3-annulus', 'Q-12.3-sector-limits', 'Q-12.3-when-polar', 'Q-12.3-gauss-why'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.3-annulus"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('4.3552');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-3-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-3-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-3-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['polar-cell', 'factor-r', 'limits', 'when-polar', 'gauss', 'gauss-region', 'gauss-root', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
