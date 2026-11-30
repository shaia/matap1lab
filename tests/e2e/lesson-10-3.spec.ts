import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-3/';
const FIGS = ['fig-10-3a', 'fig-10-3b'];
const TASKS = ['fig-10-3a:zm-in', 'fig-10-3a:zm-rotate', 'fig-10-3a:zm-fold', 'fig-10-3b:ap-small', 'fig-10-3b:ap-ratio'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// PlaneLab's hooks (src/sims/PlaneLab.tsx, header comment):
//   buttons by name: modes "הגדלה", "קירוב"; "איפוס"
//   [data-control=…]: preset (select, values = TP ids), w (log10 w, −3…log10 2), h, k (−1…1), az, el
//   [data-readout=…]: zoom fn, point, w, partials, plane, sup, none, note; approx fn, point, step, df-big, df, psi, ratio,
//                     zscale
// Negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string, tag: 'input' | 'select' = 'input') =>
  fig.locator(`[data-control="${id}"] ${tag}, ${tag}[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 10.3: differentiability and the tangent plane', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('דיפרנציאביליות והמישור המשיק');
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

  test('the figures start on the paraboloid at (1, 1): plane z = 2 + 2(x − 1) + 2(y − 1), and the step (0.5, 0.5) with ψ = 0.5', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-3a');
    await expect(readout(page, 'fig-10-3a', 'plane')).toBeVisible();
    await expect(readout(page, 'fig-10-3a', 'none')).toHaveCount(0);
    // on the circle of radius w the gap of x² + y² is exactly w², so the ratio is w = 1
    await expect(readout(page, 'fig-10-3a', 'sup')).toContainText(/\b1\b/);
    await ready(page, 'fig-10-3b');
    // Δf = f(1.5, 1.5) − 2 = 2.5, df = 2·0.5 + 2·0.5 = 2, ψ = h² + k² = 0.5, ratio = √0.5 ≈ 0.7071
    await expect(readout(page, 'fig-10-3b', 'df-big')).toContainText('2.5');
    await expect(readout(page, 'fig-10-3b', 'df')).toContainText(/=\s*2\b/);
    await expect(readout(page, 'fig-10-3b', 'psi')).toContainText('0.5');
    await expect(readout(page, 'fig-10-3b', 'ratio')).toContainText('0.7071');
  });

  test('text steps drive the zoom figure: the fold has no tangent plane, and its ratio stays ½', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-3a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-3a"]');
    // Explore: paraboloid w 1, fold w 1; zoom: paraboloid w 0.05; definition: xy2 w 0.1;
    // partials-not-enough: propeller, fold, cone (w 0.5)
    await expect(steps).toHaveCount(7);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-10-3a', 'sup')).toContainText('0.05');

    // the fold: f = r cos θ sin θ, so |ψ|/r = |cos θ sin θ|, largest ½ on the diagonal, at every w
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-3a', 'none')).toBeVisible();
    await expect(readout(page, 'fig-10-3a', 'sup')).toContainText('0.5');

    // the cone: no partials at the origin, so no candidate plane
    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'fig-10-3a', 'none')).toBeVisible();
    await expect(readout(page, 'fig-10-3a', 'partials')).toHaveCount(0);
  });

  test('text steps drive the approx figure: the differential example and the step t·û', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-3b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-3b"]');
    // tangent plane (0.5, 0.5); differential (0.1, −0.05); directional why (0.3, 0.4)
    await expect(steps).toHaveCount(3);

    // f(1.1, 0.95): Δf = 0.1125, df = 0.1, ψ = 0.0125
    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-3b', 'df-big')).toContainText('0.1125');
    await expect(readout(page, 'fig-10-3b', 'psi')).toContainText('0.0125');

    // (h, k) = 0.5·(0.6, 0.8): Δf = 1.65, df = 1.4, ψ = 0.25
    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-10-3b', 'df-big')).toContainText('1.65');
    await expect(readout(page, 'fig-10-3b', 'df')).toContainText('1.4');
    await expect(readout(page, 'fig-10-3b', 'psi')).toContainText('0.25');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-3"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader shrinks w to below 0.01 on the paraboloid: the ratio shrinks with w, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-3a');
    // the slider is log10 w: −2.1 is w ≈ 0.0079, and for x² + y² the ratio equals w
    await slide(control(fig, 'w'), -2.1);
    await expect(readout(page, 'fig-10-3a', 'sup')).toContainText('7.94');  // sci() writes 7.94·10⁻³ below 0.01
    await expect.poll(() => done(page, 'fig-10-3a:zm-in')).toBeTruthy();
  });

  test('the reader shrinks w by 100 on the fold: the ratio stays ½, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-3a');
    await control(fig, 'preset', 'select').selectOption('fold');
    await slide(control(fig, 'w'), -2.1);
    await expect(readout(page, 'fig-10-3a', 'none')).toBeVisible();
    await expect(readout(page, 'fig-10-3a', 'sup')).toContainText('0.5');
    await expect.poll(() => done(page, 'fig-10-3a:zm-fold')).toBeTruthy();
  });

  test('the reader shortens the step below 0.05: Δf and df almost agree, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-3b');
    await slide(control(fig, 'h'), 0.03);
    await slide(control(fig, 'k'), 0.03);
    // ψ = h² + k² = 0.0018, ratio = √0.0018 ≈ 0.04243
    await expect(readout(page, 'fig-10-3b', 'psi')).toContainText('1.8');  // sci() writes 1.8·10⁻³
    await expect.poll(() => done(page, 'fig-10-3b:ap-small')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 5.04 is graded correct for Q-10.3-approx', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.3-definition', 'Q-10.3-plane', 'Q-10.3-remainder-check', 'Q-10.3-approx', 'Q-10.3-theorem']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.3-approx"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('5.04');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-3-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-3-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-3-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'zoom',
      'definition',
      'partials-are-ab',
      'recipe-definition',
      'remainder-ratio',
      'partials-not-enough',
      'continuous-not-enough',
      'theorem',
      'tangent-plane',
      'normal',
      'differential',
      'max-error',
      'directional-why',
      'diff-continuous',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
