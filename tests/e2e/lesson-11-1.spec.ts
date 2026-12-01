import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-1/';
const FIGS = ['fig-11-1a', 'fig-11-1b'];
const TASKS = [
  'fig-11-1a:ar-probe',
  'fig-11-1a:ar-unit',
  'fig-11-1a:ar-perp',
  'fig-11-1b:fl-seed',
  'fig-11-1b:fl-play',
  'fig-11-1b:fl-grad',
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

// FieldLab's hooks (src/sims/FieldLab.tsx, header comment):
//   buttons by name: modes "חצים", "קווי זרימה", "מעגל קטן"; arrows: toggle "חצים באורך אחיד"; "קווי הגובה" (presets with a
//     potential); flow: "ניקוי", "הפעלה" / "עצירה" (not in still mode); "איפוס"
//   [data-control=…]: preset (select "השדה", VF ids), t (flow slider), show, rho (probe)
//   canvas: arrows ←/→/↑/↓ move p by 0.1; flow: a click adds a seed, ←/→ move t by 0.05
//   [data-readout=…]: arrows fn, scale, point, value (F(p)), len (|F(p)|), undefined, levels;
//                     flow fn, scale, kind, seeds, empty, t, r, dr, F, levels
// Numbers are printed to 3 decimals with trailing zeros dropped; negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 11.1: vector fields', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('שדות וקטוריים');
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

  test('the figures start on (−y, x): F(1, 1) = (−1, 1), and the flow line from (1, 0) is exact', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-11-1a');
    // F(1, 1) = (−1, 1), |F| = √2 ≈ 1.414
    await expect(readout(page, 'fig-11-1a', 'value')).toContainText(/\(\s*−1,\s*1\s*\)/);
    await expect(readout(page, 'fig-11-1a', 'len')).toContainText('1.414');
    await ready(page, 'fig-11-1b');
    // r(t) = (cos t, sin t): at t = 0, r = (1, 0) and r′ = F(r) = (0, 1)
    await expect(readout(page, 'fig-11-1b', 'kind')).toContainText('נוסחה מדויקת');
    await expect(readout(page, 'fig-11-1b', 'r')).toContainText(/\(\s*1,\s*0\s*\)/);
    await expect(readout(page, 'fig-11-1b', 'dr')).toContainText(/\(\s*0,\s*1\s*\)/);
  });

  test('text steps drive the arrows figure: (−y, x) at (2, 1), the vortex at (2, 0), the saddle with levels', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-1a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-1a"]');
    // Explore: rotation (1, 1), saddle with levels; sketch: rotation (2, 1); basic: const, radial (2, 1), rotation (0, 2),
    // vortex (2, 0); gradient: saddle with levels (1, 0.5), radial with levels (2, 1)
    await expect(steps).toHaveCount(9);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-1a', 'value')).toContainText(/\(\s*−1,\s*2\s*\)/);
    await expect(readout(page, 'fig-11-1a', 'len')).toContainText('2.236');

    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'fig-11-1a', 'value')).toContainText(/\(\s*0,\s*0\.5\s*\)/);
    await expect(readout(page, 'fig-11-1a', 'len')).toContainText('0.5');

    await steps.nth(7).scrollIntoViewIfNeeded();
    await steps.nth(7).click();
    await expect(readout(page, 'fig-11-1a', 'value')).toContainText(/\(\s*1,\s*−0\.5\s*\)/);
    await expect(readout(page, 'fig-11-1a', 'levels')).toBeVisible();
  });

  test('text steps drive the flow figure: the circle at t = 1, the ray at t = 0.5, the saddle hyperbola', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-1b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-1b"]');
    // rotation t = 1; radial t = 0.5 from (1, 0.5); vortex with two seeds; spiral; saddle with levels
    await expect(steps).toHaveCount(5);

    await steps.nth(0).scrollIntoViewIfNeeded();
    await steps.nth(0).click();
    // (cos 1, sin 1) ≈ (0.540, 0.841), r′ = (−sin 1, cos 1)
    await expect(readout(page, 'fig-11-1b', 'r')).toContainText(/\(\s*0\.54,\s*0\.841\s*\)/);
    await expect(readout(page, 'fig-11-1b', 'dr')).toContainText(/\(\s*−0\.841,\s*0\.54\s*\)/);
    await expect(readout(page, 'fig-11-1b', 'F')).toContainText(/\(\s*−0\.841,\s*0\.54\s*\)/);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // (e^0.5, 0.5 e^0.5) ≈ (1.649, 0.824)
    await expect(readout(page, 'fig-11-1b', 'r')).toContainText(/\(\s*1\.649,\s*0\.824\s*\)/);

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    // (0.5 e^t, 2 e^−t) at t = 0: r = (0.5, 2), r′ = F = (0.5, −2)
    await expect(readout(page, 'fig-11-1b', 'dr')).toContainText(/\(\s*0\.5,\s*−2\s*\)/);
    await expect(readout(page, 'fig-11-1b', 'levels')).toBeVisible();
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-11-1"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader moves p by two units with the keys, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-1a');
    const c = fig.locator('canvas').first();
    await c.focus();
    for (let k = 0; k < 22; k++) await c.press('ArrowLeft');
    // p = (1, 1) → (−1.2, 1): F = (−1, −1.2)
    await expect(readout(page, 'fig-11-1a', 'point')).toContainText(/\(\s*−1\.2,\s*1\s*\)/);
    await expect.poll(() => done(page, 'fig-11-1a:ar-probe')).toBeTruthy();
  });

  test('the reader turns on unit arrows: the readout says so, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-1a');
    await fig.getByRole('button', { name: 'חצים באורך אחיד' }).click();
    await expect(readout(page, 'fig-11-1a', 'scale')).toContainText('חצים באורך אחיד');
    // the true length is still printed
    await expect(readout(page, 'fig-11-1a', 'len')).toContainText('1.414');
    await expect.poll(() => done(page, 'fig-11-1a:ar-unit')).toBeTruthy();
  });

  test('the reader adds a seed and runs t on the flow figure, and both tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-1b');
    const c = fig.locator('canvas').first();
    const box = await c.boundingBox();
    if (!box) throw new Error('no canvas box');
    // an empty spot in the upper right quadrant, away from the seed (1, 0)
    await page.mouse.click(box.x + box.width * 0.78, box.y + box.height * 0.22);
    await expect(readout(page, 'fig-11-1b', 'seeds')).toContainText('2');
    await expect.poll(() => done(page, 'fig-11-1b:fl-seed')).toBeTruthy();
    const t = control(fig, 't');
    await slide(t, 1.5);
    await slide(t, -0.5);
    await expect.poll(() => done(page, 'fig-11-1b:fl-play')).toBeTruthy();
  });

  test('the Check has its four bank questions, and 1 is graded correct for Q-11.1-grad-length', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.1-value', 'Q-11.1-grad-length', 'Q-11.1-flow-def', 'Q-11.1-flow-curve'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.1-grad-length"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('1');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-1-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-1-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-1-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'field-def',
      'field-length',
      'sketch',
      'sketch-points',
      'basic-fields',
      'gradient-field',
      'grad-order',
      'grad-rate',
      'flow-lines',
      'flow-speed',
      'flow-shape',
      'basic-flows',
      'vortex-period',
      'no-crossing',
      'grad-flow',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
