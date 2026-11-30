import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-7/';
const FIGS = ['fig-10-7a', 'fig-10-7b'];
const TASKS = [
  'fig-10-7a:qf-saddle',
  'fig-10-7a:qf-max',
  'fig-10-7a:qf-zero',
  'fig-10-7b:cl-all',
  'fig-10-7b:cl-zoom',
  'fig-10-7b:cl-quad',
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

// CriticalLab's hooks (src/sims/CriticalLab.tsx, header comment):
//   buttons by name: modes "התבנית הריבועית", "סיווג נקודות קריטיות"; classify toggles "קירוב ריבועי" (quad), "הצגת הסוג"
//   (reveal); "איפוס"
//   [data-control=…]: quadratic A, B, C (−3…3, step 0.5), az; classify preset (select), pt (select), w (log10 w)
//   [data-readout=…]: quadratic fn, q, abc, disc, verdict; classify fn, point, value, abc, disc, verdict ("מוסתר" while
//                     reveal is off), w; data-verdict = min | max | saddle | undecided | hidden on the verdict readout
// Negative numbers use U+2212.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const control = (fig: Locator, id: string, tag: 'input' | 'select') => fig.locator(`[data-control="${id}"] ${tag}, ${tag}[data-control="${id}"]`).first();
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 10.7: critical points and Taylor in two variables', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('נקודות קריטיות וטיילור בשני משתנים');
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

  test('the figures start on the bowl 2Δx² + Δy² (D = 2) and on xy·e^(−(x²+y²)/2) at the origin with the kind hidden', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-7a');
    // A = 2, B = 0, C = 1: D = 2 > 0 and A > 0, a minimum
    await expect(readout(page, 'fig-10-7a', 'disc')).toContainText('2');
    await expect(readout(page, 'fig-10-7a', 'verdict')).toHaveAttribute('data-verdict', 'min');
    await ready(page, 'fig-10-7b');
    // the origin of xy·e^(−(x²+y²)/2): A = C = 0, B = 1, D = −1; the verdict is hidden until reveal
    await expect(readout(page, 'fig-10-7b', 'disc')).toContainText('−1');
    await expect(readout(page, 'fig-10-7b', 'verdict')).toHaveAttribute('data-verdict', 'hidden');
    await expect(readout(page, 'fig-10-7b', 'verdict')).toContainText('מוסתר');
  });

  test('text steps drive the quadratic figure: x² + 3xy + y² is a saddle (D = −5), A = B = C = 1 is undecided', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-7a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-7a"]');
    // Explore (2, 0, 1), (2, 0, −1); the test: (1, 0, 1), the predict (2, 3, 2), a maximum (−1, ½, −2), D = 0 (1, 1, 1)
    await expect(steps).toHaveCount(6);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-7a', 'disc')).toContainText(/−\s*5/);
    await expect(readout(page, 'fig-10-7a', 'verdict')).toHaveAttribute('data-verdict', 'saddle');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-7a', 'verdict')).toHaveAttribute('data-verdict', 'undecided');
  });

  test('text steps drive the classify figure: (1, 1) is a maximum, and x⁴ + y⁴ leaves the test undecided', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-7b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-7b"]');
    // classify: xye pt 0 hidden, pt 1 revealed, pt 0 revealed; level curves: saddle zoom, max zoom with quad;
    // test silent: quartic, monkey
    await expect(steps).toHaveCount(7);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-7b', 'verdict')).toHaveAttribute('data-verdict', 'max');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-7b', 'verdict')).toHaveAttribute('data-verdict', 'undecided');
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-7"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader raises B to 1.5 with A = 2, C = 1: the bowl breaks into a saddle, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-7a');
    // D = 2·1 − 1.5² = −0.25 < 0
    await slide(control(fig, 'B', 'input'), 1.5);
    await expect(readout(page, 'fig-10-7a', 'verdict')).toHaveAttribute('data-verdict', 'saddle');
    await expect(readout(page, 'fig-10-7a', 'disc')).toContainText('−0.25');
    await expect.poll(() => done(page, 'fig-10-7a:qf-saddle')).toBeTruthy();
  });

  test('the reader turns the quadratic approximation on at the saddle, then zooms in: both tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-7b');
    // after the reset: xye, point 0 (the origin, a saddle, D = −1)
    await fig.getByRole('button', { name: 'קירוב ריבועי', exact: true }).click();
    await expect.poll(() => done(page, 'fig-10-7b:cl-quad')).toBeTruthy();
    // the slider is log10 w: −1.1 is w ≈ 0.079 ≤ 0.1, at a point the test decides
    await slide(control(fig, 'w', 'input'), -1.1);
    await expect.poll(() => done(page, 'fig-10-7b:cl-zoom')).toBeTruthy();
  });

  test('the reader picks a minimum of xy·e^(−(x²+y²)/2) and reveals its kind', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-7b');
    // point 3 is (1, −1): A = C = 2/e, B = 0, D = 4/e² ≈ 0.541, a minimum with f = −1/e
    await control(fig, 'pt', 'select').selectOption('3');
    await fig.getByRole('button', { name: 'הצגת הסוג', exact: true }).click();
    await expect(readout(page, 'fig-10-7b', 'verdict')).toHaveAttribute('data-verdict', 'min');
    // −1/e at 4 significant figures
    await expect(readout(page, 'fig-10-7b', 'value')).toContainText('−0.3679');
  });

  test('the Check has its five bank questions, and 27 is graded correct for Q-10.7-disc', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.7-crit-points', 'Q-10.7-crit-not-extremum', 'Q-10.7-taylor-shape', 'Q-10.7-disc', 'Q-10.7-taylor-exp']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.7-disc"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('27');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-7-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-7-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-7-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'critical-points',
      'saddle',
      'critical-recipe',
      'taylor-2',
      'mixed-term',
      'second-derivative-test',
      'sections-mislead',
      'classify-map',
      'level-curves-near',
      'test-silent',
      'critical-physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
