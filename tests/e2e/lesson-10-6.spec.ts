import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-6/';
const FIGS = ['fig-10-6a', 'fig-10-6b'];
const TASKS = ['fig-10-6a:ic-shrink', 'fig-10-6a:ic-vertical', 'fig-10-6a:ic-swap', 'fig-10-6a:ic-cross', 'fig-10-6b:is-equator'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// ImplicitFnLab's hooks (src/sims/ImplicitFnLab.tsx, header comment):
//   buttons by name: modes "עקום", "משטח"; curve toggles "הצגת ∇F" (grad), "קריאה כ-x(y)" (swap); "הפעלה" / "עצירה"; "איפוס"
//   [data-control=…]: preset (select: IC ids in curve, ISF ids in surface), t, w (log10 w), theta, h
//   [data-readout=…]: curve fn, t, point, fx, fy, slope | fy0, cross, box (data-graph="yes" | "no"), probe;
//                     surface fn, point, fx, fy, fz, zx, zy | fz0
// Negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const preset = (fig: Locator) => fig.locator('[data-control="preset"] select, select[data-control="preset"]').first();
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 10.6: implicit functions', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('פונקציות סתומות');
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

  test('the figures start on the circle at t = 0.5 with a box that is not a graph, and on the sphere at h = 1', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-6a');
    // (2 cos 0.5, 2 sin 0.5) ≈ (1.755, 0.959): slope −x/y ≈ −1.830; the box of half-width 1.5 reaches below y = 0
    await expect(readout(page, 'fig-10-6a', 'slope')).toContainText('1.83');
    await expect(readout(page, 'fig-10-6a', 'box')).toHaveAttribute('data-graph', 'no');
    await ready(page, 'fig-10-6b');
    // P = (√6/2, √6/2, 1): z_x = z_y = −x/z ≈ −1.225
    await expect(readout(page, 'fig-10-6b', 'zx')).toContainText('1.22');
    await expect(readout(page, 'fig-10-6b', 'fz0')).toHaveCount(0);
  });

  test('text steps drive the curve figure: the slope −x/y on the circle, F_y = 0 at the vertex, the crossing', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-6a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-6a"]');
    // Explore 3 (circle, sideparab, folium); idea (cubic); formula (circle t 2.09); theorem (sideparab vertex, with swap,
    // lemniscate crossing); level tangent (lemniscate t 0.3 with ∇F, t 0 with ∇F)
    await expect(steps).toHaveCount(10);

    // the circle at t = 2.09: (−0.992, 1.736), slope −x/y ≈ 0.5715
    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    await expect(readout(page, 'fig-10-6a', 'slope')).toContainText('0.57');

    // the vertex of x = y²: F_y = 0, no graph y(x) in any box
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-6a', 'fy0')).toBeVisible();
    await expect(readout(page, 'fig-10-6a', 'box')).toHaveAttribute('data-graph', 'no');

    // read as x(y): the horizontal-line test passes
    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'fig-10-6a', 'box')).toHaveAttribute('data-graph', 'yes');

    // the lemniscate's right end (√2, 0): F_y = 0, F_x = 4√2 ≈ 5.657
    await steps.nth(9).scrollIntoViewIfNeeded();
    await steps.nth(9).click();
    await expect(readout(page, 'fig-10-6a', 'fy0')).toBeVisible();
    await expect(readout(page, 'fig-10-6a', 'fx')).toContainText(/5\.6[56]/);
  });

  test('text steps drive the surface figure: z_y = 0 on the ellipsoid at (√3, 0, 1)', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-6b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-6b"]');
    await expect(steps).toHaveCount(2);
    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // z_x = −√3/3 ≈ −0.577, z_y = 0
    await expect(readout(page, 'fig-10-6b', 'zx')).toContainText(/0\.5[78]/);
    await expect(readout(page, 'fig-10-6b', 'zy')).toContainText(/\b0\b/);
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-6"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader shrinks the box on the circle to w = 0.15: the piece is a graph, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-6a');
    // the w slider is log10 w: −0.82 is w ≈ 0.151
    await slide(control(fig, 'w'), -0.82);
    await expect(readout(page, 'fig-10-6a', 'box')).toHaveAttribute('data-graph', 'yes');
    await expect.poll(() => done(page, 'fig-10-6a:ic-shrink')).toBeTruthy();
  });

  test('the reader moves to the vertex of x = y² and reads the curve as x(y): both tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-6a');
    await preset(fig).selectOption('sideparab');
    await slide(control(fig, 't'), 0);
    await expect(readout(page, 'fig-10-6a', 'fy0')).toBeVisible();
    await expect.poll(() => done(page, 'fig-10-6a:ic-vertical')).toBeTruthy();
    await fig.getByRole('button', { name: 'קריאה כ-x(y)', exact: true }).click();
    await expect(readout(page, 'fig-10-6a', 'box')).toHaveAttribute('data-graph', 'yes');
    await expect.poll(() => done(page, 'fig-10-6a:ic-swap')).toBeTruthy();
  });

  test('the reader moves P to the equator of the sphere: F_z = 0, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-6b');
    await slide(control(fig, 'h'), 0);
    await expect(readout(page, 'fig-10-6b', 'fz0')).toBeVisible();
    await expect(readout(page, 'fig-10-6b', 'zx')).toHaveCount(0);
    await expect.poll(() => done(page, 'fig-10-6b:is-equator')).toBeTruthy();
  });

  test('the Check has its five bank questions, and −2/3 is graded correct for Q-10.6-sphere', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.6-sphere', 'Q-10.6-circle-points', 'Q-10.6-zx-three', 'Q-10.6-defines-z', 'Q-10.6-sign-check']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.6-sphere"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('-2/3');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-6-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-6-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-6-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['implicit-idea', 'implicit-formula', 'implicit-theorem', 'level-tangent', 'three-variables', 'triple-product', 'implicit-physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
