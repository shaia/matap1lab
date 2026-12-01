import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-1/';
const FIGS = ['fig-12-1a', 'fig-12-1b'];
const TASKS = ['fig-12-1a:ri-refine', 'fig-12-1a:ri-sample', 'fig-12-1a:ri-sign', 'fig-12-1b:sl-sweep', 'fig-12-1b:sl-order'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// DoubleLab's hooks (src/sims/DoubleLab.tsx, header comment):
//   buttons by name: "איפוס", "הערך המדויק" (showValue); slice: "פרוסות לפי x", "פרוסות לפי y"
//   [data-control=…]: preset (select: dome, plane, tilt, trig), sample (select: ll, ur, mid), n (riemann, 1…20),
//                     s (slice, the current range), az, el
//   [data-panel=…]: riemann top, space; slice space, graph
//   [data-readout=…]: riemann fn, boxes, dA, sum, with showValue value, err; slice fn, slice, at, cum, with showValue value
//   ri-sign: preset tilt, then the learner turns the 3D view by ≥ 30° (focus space, ArrowRight × 6 = 30°).
// Negative numbers use U+2212.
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

test.describe('lesson 12.1: double integrals over a rectangle', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('אינטגרל כפול');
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

  test('the figures start on the dome: a 4 × 4 midpoint sum of 21.5, and the slice x = 1 with A(1) = 34/3', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-12-1a');
    // 8 − x² − y² on [0, 2]², 16 cells of area ¼, midpoints: 43/2
    await expect(readout(page, 'fig-12-1a', 'sum')).toContainText('21.5');
    await expect(readout(page, 'fig-12-1a', 'boxes')).toContainText('16');
    // the default state shows no exact value
    await expect(readout(page, 'fig-12-1a', 'value')).toHaveCount(0);
    await ready(page, 'fig-12-1b');
    // A(x) = 40/3 − 2x², A(1) = 34/3 ≈ 11.33
    await expect(readout(page, 'fig-12-1b', 'at')).toContainText(/11\.33|34\/3/);
    await expect(readout(page, 'fig-12-1b', 'value')).toHaveCount(0);
  });

  test('text steps drive the Riemann figure: n = 20 nears 64/3, and x − y gives 3', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-1a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-1a"]');
    // Explore: dome n 4; riemann-2d: dome n 4, dome n 20; signed: tilt n 6
    await expect(steps).toHaveCount(4);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    // midpoint sum with 400 cells: 1067/50 = 21.34
    await expect(readout(page, 'fig-12-1a', 'sum')).toContainText('21.34');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // x − y is linear: the midpoint sum is exactly ∬ = 3
    // KaTeX text: "f(x,y)=x−y" (no spaces, U+2212), with the tex annotation "x-y"
    await expect(readout(page, 'fig-12-1a', 'fn')).toContainText(/x\s*[−-]\s*y/);
    await expect(readout(page, 'fig-12-1a', 'sum')).toContainText('3');
  });

  test('text steps drive the slice figure: the plane in both orders, the dome with its value', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-12-1b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-12-1b"]');
    // fubini: plane x, plane y, dome (showValue), tilt x; product: trig x
    await expect(steps).toHaveCount(5);

    await steps.nth(0).scrollIntoViewIfNeeded();
    await steps.nth(0).click();
    // x + y on [0, 2] × [0, 4], slice x = 1: A(1) = 4 + 8 = 12
    await expect(readout(page, 'fig-12-1b', 'at')).toContainText('12');

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    // slice y = 1: A(1) = 2 + 2 = 4
    await expect(readout(page, 'fig-12-1b', 'at')).toContainText('4');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-12-1b', 'value')).toContainText(/21\.33|64\/3/);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // x − y, slice x = ½: A = 2·½ − 2 = −1
    await expect(readout(page, 'fig-12-1b', 'at')).toContainText('−1');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-12-1"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader refines the grid to 12 × 12 and changes the sample point: both tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-1a');
    await slide(control(fig, 'n'), 12);
    await expect(readout(page, 'fig-12-1a', 'boxes')).toContainText('144');
    await expect.poll(() => done(page, 'fig-12-1a:ri-refine')).toBeTruthy();
    await select(fig, 'sample').selectOption('ll');
    await expect.poll(() => done(page, 'fig-12-1a:ri-sample')).toBeTruthy();
  });

  test('the reader picks x − y and turns the 3D view: the sign task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-1a');
    await select(fig, 'preset').selectOption('tilt');
    const space = fig.locator('[data-panel="space"]');
    await space.focus();
    for (let k = 0; k < 6; k++) await page.keyboard.press('ArrowRight');
    await expect.poll(() => done(page, 'fig-12-1a:ri-sign')).toBeTruthy();
  });

  test('the reader sweeps the slice, switches the order and sweeps again: the same total, both tasks ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-12-1b');
    const s = control(fig, 's');
    await slide(s, 0);
    await slide(s, 2);
    await expect.poll(() => done(page, 'fig-12-1b:sl-sweep')).toBeTruthy();
    await fig.getByRole('button', { name: 'הערך המדויק' }).click();
    await expect(readout(page, 'fig-12-1b', 'value')).toContainText(/21\.33|64\/3/);
    await fig.getByRole('button', { name: 'פרוסות לפי y' }).click();
    await slide(s, 0);
    await slide(s, 2);
    await expect.poll(() => done(page, 'fig-12-1b:sl-order')).toBeTruthy();
    await expect(readout(page, 'fig-12-1b', 'value')).toContainText(/21\.33|64\/3/);
  });

  test('the Check has its five bank questions, and 36 is graded correct for Q-12.1-riemann', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.1-volume-meaning', 'Q-12.1-riemann', 'Q-12.1-inner', 'Q-12.1-fubini-orders', 'Q-12.1-separable-which'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.1-riemann"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('36');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-1-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-1-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-1-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['riemann-2d', 'meaning', 'signed', 'fubini', 'notation', 'inner', 'order', 'product', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
