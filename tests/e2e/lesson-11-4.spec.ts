import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-4/';
const FIGS = ['fig-11-4a', 'fig-11-4b'];
const TASKS = ['fig-11-4a:sc-refine', 'fig-11-4a:sc-flip', 'fig-11-4b:wk-run', 'fig-11-4b:wk-flip', 'fig-11-4b:wk-zero'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// LineIntLab's hooks (src/sims/LineIntLab.tsx, header comment):
//   buttons by name: "איפוס"; scalar and work: the toggle "היפוך הכיוון"; work: "כתיבה בדיפרנציאלים", "הפעלה"
//   [data-control=…]: preset (select), curve (select), n (scalar, 2…64), t (work, the curve's range)
//   [data-readout=…]: scalar fn, curve, scale, integrand, sum, integral, exact, reversed;
//                     work fn, curve, scale, point, rate (F·r′), angle, running (W(t)), total, exact, diff, reversed
//   wk-run: the learner's t visits both ends of the range since the last step / reset / change of direction.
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

test.describe('lesson 11.4: line integrals', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('אינטגרל קווי');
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

  test('the figures start on xy along the segment (2√5/3) and on (−y, x) along the semicircle (π)', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-11-4a');
    // f = xy on (2t, t), 0 ≤ t ≤ 1: ∫ 2t²·√5 dt = 2√5/3 ≈ 1.491
    await expect(readout(page, 'fig-11-4a', 'integral')).toContainText('1.491');
    await ready(page, 'fig-11-4b');
    // F = (−y, x) on (cos t, sin t), 0 ≤ t ≤ π: F·r′ = 1, the work is π ≈ 3.142
    await expect(readout(page, 'fig-11-4b', 'total')).toContainText('3.142');
  });

  test('text steps drive the scalar figure: x along the parabola gives (5√5 − 1)/12', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-4a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-4a"]');
    // Explore: xy on the segment, n 8; ds: n 64; the parabola with f = x
    await expect(steps).toHaveCount(3);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-4a', 'integral')).toContainText('0.848');
  });

  test('text steps drive the work figure: ½ on the diagonal, 0 on the corner, 2π around the circle', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-4b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-4b"]');
    // work: rotation on the semicircle; tangential: rotation on the corner; differentials: shear on the diagonal;
    // pieces: shear on the corner; reverse: rotation on the semicircle; closed: rotation and source on the circle
    await expect(steps).toHaveCount(7);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-4b', 'total')).toContainText('0.5');
    await expect(readout(page, 'fig-11-4b', 'diff')).toBeVisible();

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-11-4b', 'total')).toContainText(/\b0(\.0+)?\b/);

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-11-4b', 'total')).toContainText('6.283');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-11-4"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader refines the cut to 64 pieces: the Riemann sum nears 2√5/3, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-4a');
    await slide(control(fig, 'n'), 64);
    // Σ f(P_i)Δs_i with 64 chords ≈ 1.4906
    await expect(readout(page, 'fig-11-4a', 'sum')).toContainText('1.49');
    await expect.poll(() => done(page, 'fig-11-4a:sc-refine')).toBeTruthy();
  });

  test('the reader reverses the scalar curve: the integral stays 2√5/3, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-4a');
    await fig.getByRole('button', { name: 'היפוך הכיוון' }).click();
    await expect(readout(page, 'fig-11-4a', 'integral')).toContainText('1.491');
    // the readout writes ∫ over −C; the value itself keeps its sign
    await expect(readout(page, 'fig-11-4a', 'integral')).not.toContainText('−1.491');
    await expect(readout(page, 'fig-11-4a', 'reversed')).toBeVisible();
    await expect.poll(() => done(page, 'fig-11-4a:sc-flip')).toBeTruthy();
  });

  test('the reader runs the semicircle, reverses it and runs it again: the work changes sign', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-4b');
    const t = control(fig, 't');
    // the reset puts t at the start; the learner's own input must visit both ends
    await slide(t, Math.PI);
    await slide(t, 0);
    await expect.poll(() => done(page, 'fig-11-4b:wk-run')).toBeTruthy();
    await fig.getByRole('button', { name: 'היפוך הכיוון' }).click();
    await expect(readout(page, 'fig-11-4b', 'reversed')).toBeVisible();
    await expect(readout(page, 'fig-11-4b', 'total')).toContainText('−3.142');
    await slide(t, Math.PI);
    await slide(t, 0);
    await expect.poll(() => done(page, 'fig-11-4b:wk-flip')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 35/2 is graded correct for Q-11.4-ds-segment', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.4-ds-segment', 'Q-11.4-work-param', 'Q-11.4-reverse', 'Q-11.4-reverse-scalar', 'Q-11.4-differentials-ellipse'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.4-ds-segment"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('35/2');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-4-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-4-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-4-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['ds', 'ds-meaning', 'ds-direction', 'work', 'tangential', 'differentials', 'pieces', 'reverse', 'backward', 'reparam', 'closed', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
