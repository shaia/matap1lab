import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-7/';
const FIGS = ['fig-12-7a', 'fig-12-7b'];
const TASKS = ['fig-12-7a:ba-find', 'fig-12-7a:ba-axis', 'fig-12-7a:ba-dense', 'fig-12-7b:in-axis', 'fig-12-7b:in-refine'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// MassLab's hooks (src/sims/MassLab.tsx, header comment):
//   buttons by name: "איפוס"; balance: "קו אנכי", "קו אופקי" (inside [data-control="axis"]), the toggle "מרכז המסה";
//   inertia: "ציר z", "ציר x", "ציר y" (inside [data-control="axis"]), the toggle "הערך המדויק"
//   [data-control=…]: preset (select), c (balance, the plate's extent, step 0.01), n (inertia, 2…24)
//   [data-readout=…]: plate, legend; balance line, sense ("נוטה שמאלה" | "נוטה ימינה" | "נוטה למטה" | "נוטה למעלה" |
//                     "מאוזן", within 0.02 of the balance point), moments, and with cm mass, cm, centroid;
//                     inertia integral, dist, cell, sum, and with showValue value
//   plate-y: [0, 3] × [0, 1], ρ = 1 + y; x̄ = 3/2, ȳ = 5/9; I_x = 7/4, I_y = 27/2, I_z = 61/4; default c 0.8 (x) / 0.2 (y)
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

test.describe('lesson 12.7: applications', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('מרכז מסה');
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

  test('the figures start without a bank answer: the plate tips up on y = 0.2, no exact I', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-12-7a');
    // plate-y with the horizontal line y = 0.2 < ȳ = 5/9: the part above has the larger moment
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('נוטה למעלה');
    await expect(readout(page, 'fig-12-7a', 'cm')).toHaveCount(0);
    await ready(page, 'fig-12-7b');
    await expect(readout(page, 'fig-12-7b', 'integral')).toBeVisible();
    await expect(readout(page, 'fig-12-7b', 'value')).toHaveCount(0);
  });

  test('text steps drive the balance figure: the centre (3/2, 5/9), then the half-disk tips down on y = 1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-7a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-7a"]');
    // Explore: y = 0.2; balance: x = 1; the centre of mass with cm on (y = 1/2); symmetry: semidisk on y = 1
    await expect(steps).toHaveCount(4);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('נוטה ימינה');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-12-7a', 'cm')).toContainText('5/9');
    await expect(readout(page, 'fig-12-7a', 'centroid')).toContainText('1/2');
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('נוטה למעלה');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // the homogeneous half-disk of radius 2: ȳ = 8/(3π) ≈ 0.849 < 1
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('נוטה למטה');
    await expect(readout(page, 'fig-12-7a', 'cm')).toHaveCount(0);
  });

  test('text steps drive the inertia figure: I_x = 7/4, I_y = 27/2, I_z = 61/4', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-7b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-7b"]');
    // inertia: axis x, n 8; I_x with the value; I_y; I_z with n 16
    await expect(steps).toHaveCount(4);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-12-7b', 'value')).toContainText('7/4');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-12-7b', 'value')).toContainText('27/2');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-12-7b', 'value')).toContainText('61/4');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-12-7"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader balances the plate, then the other direction, then shows the centre: three tasks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-7a');
    const c = control(fig, 'c');
    // the reset leaves the line at y = 0.2 (tipped); ȳ = 5/9 ≈ 0.556
    await slide(c, 0.56);
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('מאוזן');
    await expect.poll(() => done(page, 'fig-12-7a:ba-find')).toBeTruthy();
    // the vertical line starts at the preset's default x = 0.8; x̄ = 3/2
    await fig.getByRole('button', { name: 'קו אנכי' }).click();
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('נוטה ימינה');
    await slide(c, 1.5);
    await expect(readout(page, 'fig-12-7a', 'sense')).toContainText('מאוזן');
    await expect.poll(() => done(page, 'fig-12-7a:ba-axis')).toBeTruthy();
    await fig.getByRole('button', { name: 'מרכז המסה' }).click();
    await expect(readout(page, 'fig-12-7a', 'cm')).toContainText('5/9');
    await expect.poll(() => done(page, 'fig-12-7a:ba-dense')).toBeTruthy();
  });

  test('the reader changes the axis and refines to 16 × 16 cells: both inertia tasks', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-7b');
    await fig.getByRole('button', { name: 'ציר y' }).click();
    await expect(readout(page, 'fig-12-7b', 'dist')).toContainText('x²');
    await expect.poll(() => done(page, 'fig-12-7b:in-axis')).toBeTruthy();
    await slide(control(fig, 'n'), 16);
    // the Riemann sum of I_y = 27/2 on 16 × 16 cells
    await expect(readout(page, 'fig-12-7b', 'sum')).toContainText('13.');
    await expect.poll(() => done(page, 'fig-12-7b:in-refine')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 4π/3 is graded correct for Q-12.7-mass-lamina', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.7-area-which', 'Q-12.7-mass-lamina', 'Q-12.7-centroid-sanity', 'Q-12.7-density-symmetry', 'Q-12.7-inertia-disk'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.7-mass-lamina"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('4π/3');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-7-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-7-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-7-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['area-volume', 'mass', 'balance', 'centre-of-mass', 'cm-sanity', 'cm-symmetry', 'inertia', 'inertia-axes', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
