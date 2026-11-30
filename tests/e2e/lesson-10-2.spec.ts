import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-2/';
const FIGS = ['fig-10-2a', 'fig-10-2b', 'fig-10-2c'];
const TASKS = [
  'fig-10-2a:pa-switch',
  'fig-10-2a:pa-flat',
  'fig-10-2b:dr-turn',
  'fig-10-2b:dr-zero',
  'fig-10-2b:dr-secant',
  'fig-10-2c:mx-shrink',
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

// SliceLab's hooks (src/sims/SliceLab.tsx, header comment):
//   buttons by name: modes "נגזרת חלקית", "נגזרת כיוונית", "נגזרת מעורבת"; direction toggle "מנת הפרש"; "איפוס"
//   [data-control=…]: preset (select, values = SP ids), axis (select 'x' / 'y'), deg (0…359), h (log10 h, −3…0)
//   [data-readout=…]: partial fn, a, value, section, slope; direction fn, a, u, grad, dirderiv, quotient, gap (with secant);
//                     mixed fn, a, h, corners, quotient, fxy, order-xy, order-yx, same
//   canvas: drag moves a; arrow keys move a by 0.05 (partial, mixed) or turn û by 1° (direction)
// Negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
const control = (fig: Locator, id: string, tag: 'input' | 'select') =>
  fig.locator(`[data-control="${id}"] ${tag}, ${tag}[data-control="${id}"]`).first();

test.describe('lesson 10.2: partial and directional derivatives', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('נגזרות חלקיות ונגזרות כיווניות');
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

  test('the figures start on the bowl at (1.5, 0.5), x²y at (1, 1) eastward, and x²y at (1, 2) with h = 0.5', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-2a');
    // the section y = 1/2 of 10 − x² − 4y² is z = 9 − x²; its slope at x = 1.5 is f_x = −3
    await expect(readout(page, 'fig-10-2a', 'slope')).toContainText('−3');
    await ready(page, 'fig-10-2b');
    // ∇(x²y)(1, 1) = (2, 1), û = (1, 0): D = 2
    await expect(readout(page, 'fig-10-2b', 'dirderiv')).toContainText(/\b2\b/);
    await expect(readout(page, 'fig-10-2b', 'quotient')).toHaveCount(0);
    await ready(page, 'fig-10-2c');
    // for x²y the mixed quotient is exactly 2x + h = 2.5; f_xy(1, 2) = 2
    await expect(readout(page, 'fig-10-2c', 'quotient')).toContainText('2.5');
    await expect(readout(page, 'fig-10-2c', 'fxy')).toContainText(/\b2\b/);
  });

  test('text steps drive the partial figure: f_y = −4 on the bowl, then slope 7 on x² + 3xy', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-2a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-2a"]');
    // Explore (bowl x); picture (bowl x); bowl y; poly at (2, 1)
    await expect(steps).toHaveCount(4);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-10-2a', 'slope')).toContainText('−4');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-2a', 'slope')).toContainText(/\b7\b/);
  });

  test('text steps drive the direction figure: 3/√2 at 45° with the chord, and −3/√2 at 225°', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-2b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-2b"]');
    // 0°; 45° secant h 0.5; 45° secant h 0.1; 225°
    await expect(steps).toHaveCount(4);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-2b', 'dirderiv')).toContainText('2.12');
    // φ(t) = (1 + t/√2)³: (φ(0.5) − 1)/0.5 ≈ 2.9597
    await expect(readout(page, 'fig-10-2b', 'quotient')).toContainText(/2\.959|2\.96/);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-2b', 'dirderiv')).toContainText('−2.12');
  });

  test('text steps drive the mixed figure: the quotient is 2.1 at h = 0.1', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-2c');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-2c"]');
    await expect(steps).toHaveCount(2);
    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-2c', 'quotient')).toContainText('2.1');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-2"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader switches to y: the section x = 1.5 has slope −4, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-2a');
    await control(fig, 'axis', 'select').selectOption('y');
    await expect(readout(page, 'fig-10-2a', 'slope')).toContainText('−4');
    await expect.poll(() => done(page, 'fig-10-2a:pa-switch')).toBeTruthy();
  });

  test('the reader moves the point to x = 0: the slope is 0, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-2a');
    const canvas = fig.locator('canvas').first();
    await canvas.focus();
    // from (1.5, 0.5), 30 steps of 0.05 to the left reach (0, 0.5), where f_x = −2x = 0
    for (let i = 0; i < 30; i++) await canvas.press('ArrowLeft');
    await expect.poll(() => done(page, 'fig-10-2a:pa-flat')).toBeTruthy();
  });

  test('the reader turns û to 117°: D ≈ 0, and the turn and zero tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-2b');
    // D = 2 cos θ + sin θ vanishes at θ ≈ 116.57°; at 117° it is ≈ −0.017
    await slide(control(fig, 'deg', 'input'), 117);
    await expect(readout(page, 'fig-10-2b', 'dirderiv')).toContainText('0.0');
    await expect.poll(() => done(page, 'fig-10-2b:dr-turn')).toBeTruthy();
    await expect.poll(() => done(page, 'fig-10-2b:dr-zero')).toBeTruthy();
  });

  test('the reader turns the chord on and shrinks h to 0.01: the quotient nears D, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-2b');
    await fig.getByRole('button', { name: 'מנת הפרש', exact: true }).click();
    // eastward, φ(t) = (1 + t)²: the quotient at h = 0.01 is 2.01
    await slide(control(fig, 'h', 'input'), -2);
    await expect(readout(page, 'fig-10-2b', 'quotient')).toContainText('2.01');
    await expect.poll(() => done(page, 'fig-10-2b:dr-secant')).toBeTruthy();
  });

  test('the reader shrinks the square to h = 0.01: the mixed quotient is 2.01, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-2c');
    await slide(control(fig, 'h', 'input'), -2);
    await expect(readout(page, 'fig-10-2c', 'quotient')).toContainText('2.01');
    await expect.poll(() => done(page, 'fig-10-2c:mx-shrink')).toBeTruthy();
  });

  test('the Check has its five bank questions, and −2 is graded correct for Q-10.2-slope-section', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.2-slope-section', 'Q-10.2-fy-exp', 'Q-10.2-dir-grad', 'Q-10.2-contour-sign', 'Q-10.2-mixed-check']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.2-slope-section"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('-2');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-2-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-2-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-2-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'partial-def',
      'partial-recipe',
      'partial-rules',
      'partial-contours',
      'three-variables',
      'directional',
      'unit-direction',
      'gradient-formula',
      'opposite-direction',
      'second-partials',
      'mixed-equal',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
