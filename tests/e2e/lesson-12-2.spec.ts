import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-2/';
const FIG = 'fig-12-2a';
const TASKS = [`${FIG}:rg-sweep`, `${FIG}:rg-swap`, `${FIG}:rg-pieces`];

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// DoubleLab's hooks (src/sims/DoubleLab.tsx, header comment), region mode:
//   buttons by name: "איפוס", "רצועות אנכיות", "רצועות אופקיות", "המלבן החוסם", "השטח"
//   [data-control="preset"] select (DG ids), [data-control="s"] input; [data-panel="plane"] canvas
//   [data-readout=…]: iter (the iterated integral), strip (the strip at s, its length); with box: box; with showValue: area
//   rg-sweep: fill s with 0, then 2; rg-swap: click "רצועות אופקיות"; rg-pieces: select tent, fill s 0.5 then 1.5.
// Negative numbers use U+2212.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const preset = (fig: Locator) => fig.locator(`[data-control="preset"] select, select[data-control="preset"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 12.2: regions that are not rectangles, changing the order', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('תחומים שאינם מלבנים');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the figure hydrates and draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const c = page.locator(`#${FIG} [data-panel="plane"]`).first();
    await c.scrollIntoViewIfNeeded();
    await hydrated(c);
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
  });

  test('the figure starts under the parabola, the strip at x = 1 of length 1, with no area shown', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    // parab: 0 ≤ x ≤ 2, 0 ≤ y ≤ x²; the strip at x = 1 runs from y = 0 to y = 1
    await expect(readout(page, 'strip')).toContainText('x = 1');
    await expect(readout(page, 'iter')).toBeVisible();
    // a figure's default state shows no bank answer: the area hides behind its toggle
    await expect(readout(page, 'area')).toHaveCount(0);
    await expect(readout(page, 'box')).toHaveCount(0);
  });

  test('text steps drive the figure: the strip at 1.5, the bounding rectangle, the area 8/3, the tent', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore; by-x (s 1.5); bounding rectangle; area; by-y; tent; notes79; ey2 by x; ey2 by y
    await expect(steps).toHaveCount(9);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // the strip at x = 1.5: 0 ≤ y ≤ 2.25
    await expect(readout(page, 'strip')).toContainText('2.25');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    // the rectangle [0, 2] × [0, 4] has area 8
    await expect(readout(page, 'box')).toContainText('8');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // the area under y = x² on [0, 2] is 8/3 ≈ 2.6667
    await expect(readout(page, 'area')).toContainText('2.66');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // the tent by x has two pieces; the strip at x = 0.5 runs from y = 0 to y = x = 0.5
    await expect(readout(page, 'strip')).toContainText('0.5');
    await expect(readout(page, 'strip')).toContainText('חלק 1 מתוך 2');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator(`.step[data-fig="${FIG}"]`).all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader sweeps the strip across the region: the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await slide(control(fig, 's'), 0);
    await slide(control(fig, 's'), 2);
    // the strip at x = 2 runs up to y = 4
    await expect(readout(page, 'strip')).toContainText('4');
    await expect.poll(() => done(page, `${FIG}:rg-sweep`)).toBeTruthy();
  });

  test('the reader switches to horizontal strips: √y ≤ x ≤ 2, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'רצועות אופקיות' }).click();
    // at y = 1 the horizontal strip runs from x = √1 = 1 to x = 2: length 1
    await expect(readout(page, 'strip')).toContainText('y = 1');
    await expect.poll(() => done(page, `${FIG}:rg-swap`)).toBeTruthy();
  });

  test('the reader moves the tent strip across x = 1: the upper end changes formula, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await preset(fig).selectOption('tent');
    await slide(control(fig, 's'), 0.5);
    await slide(control(fig, 's'), 1.5);
    await expect(readout(page, 'strip')).toContainText('חלק 2 מתוך 2');
    await expect.poll(() => done(page, `${FIG}:rg-pieces`)).toBeTruthy();
  });

  test('the Check has its four bank questions, and −2/105 is graded correct for Q-12.2-triangle-value', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.2-describe-triangle', 'Q-12.2-y-type', 'Q-12.2-area-between', 'Q-12.2-triangle-value'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.2-triangle-value"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('-2/105');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-2-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-2-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-2-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['by-x', 'outer-constant', 'bounding-rectangle', 'area', 'by-y', 'pieces', 'swap', 'one-order', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
