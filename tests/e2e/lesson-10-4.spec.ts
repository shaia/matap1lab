import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-4/';
const FIGS = ['fig-10-4a', 'fig-10-4b'];
const TASKS = [
  'fig-10-4a:gs-max',
  'fig-10-4a:gs-level',
  'fig-10-4a:gs-down',
  'fig-10-4a:gf-path',
  'fig-10-4b:sf-move',
  'fig-10-4b:sf-kind',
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

// GradLab's hooks (src/sims/GradLab.tsx, header comment):
//   buttons by name: modes "הכיוון התלול", "שדה הגרדיאנטים", "משטח גובה"; field toggle "מסלול העלייה התלולה"; "איפוס"
//   [data-control=…]: preset (select: GD ids or LS ids), deg (steep), theta, h, a, az, el (surface)
//   [data-readout=…]: steep fn, scale, point, grad, len, dir, rate, angle | zero; field fn, scale, point, grad, len, path;
//                     surface fn, kind (hyper), scale, point, grad, plane | noplane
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

test.describe('lesson 10.4: the gradient and its meaning', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('הגרדיאנט ומשמעותו');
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

  test('the figures start on the hill at (2, 1) facing east (D = −4) and on the sphere at (2, 2, 1)', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-4a');
    // f = 9 − x² − 2y²: ∇f(2, 1) = (−4, −4), |∇f| = 4√2 ≈ 5.657; û = (1, 0): D = −4, angle 135°
    await expect(readout(page, 'fig-10-4a', 'grad')).toContainText(/\(\s*−4,\s*−4\s*\)/);
    await expect(readout(page, 'fig-10-4a', 'len')).toContainText('5.657');
    await expect(readout(page, 'fig-10-4a', 'rate')).toContainText('−4');
    await expect(readout(page, 'fig-10-4a', 'angle')).toContainText('135');
    await ready(page, 'fig-10-4b');
    // x² + y² + z² = 9 at θ = 45°, h = 1: P = (2, 2, 1), ∇F = (4, 4, 2), plane 4x + 4y + 2z = 18
    await expect(readout(page, 'fig-10-4b', 'grad')).toContainText(/\(\s*4,\s*4,\s*2\s*\)/);
    await expect(readout(page, 'fig-10-4b', 'plane')).toContainText('4x + 4y + 2z = 18');
  });

  test('text steps drive the plane figure: the steepest direction at 225° gives D = 4√2', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-4a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-4a"]');
    // Explore: deg 0, deg 90, field with path; steepest deg 225; descent deg 45; perp-level deg 315; spacing field;
    // the steepest-ascent path
    await expect(steps).toHaveCount(8);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-4a', 'rate')).toContainText('5.657');
    await expect(readout(page, 'fig-10-4a', 'angle')).toContainText(/\b0(\.0+)?°/);

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    await expect(readout(page, 'fig-10-4a', 'rate')).toContainText('−5.657');

    await steps.nth(7).scrollIntoViewIfNeeded();
    await steps.nth(7).click();
    await expect(readout(page, 'fig-10-4a', 'path')).toBeVisible();
  });

  test('text steps drive the surface figure: the cone vertex has no tangent plane', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-4b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-4b"]');
    // sphere (2, 2, 1); hyper a = 1 at (√2, 0, 1); a = 0 at the vertex; a = −1 at (√3, 0, 2)
    await expect(steps).toHaveCount(4);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-4b', 'plane')).toContainText('2.828x − 2z = 2');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-10-4b', 'noplane')).toBeVisible();
    await expect(readout(page, 'fig-10-4b', 'plane')).toHaveCount(0);
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-4"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader turns û to the gradient (225°): D = |∇f|, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-4a');
    await slide(control(fig, 'deg'), 225);
    await expect(readout(page, 'fig-10-4a', 'rate')).toContainText('5.657');
    await expect.poll(() => done(page, 'fig-10-4a:gs-max')).toBeTruthy();
  });

  test('the reader turns û along the level curve (315°): D = 0, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-4a');
    await slide(control(fig, 'deg'), 315);
    await expect(readout(page, 'fig-10-4a', 'angle')).toContainText('90');
    await expect.poll(() => done(page, 'fig-10-4a:gs-level')).toBeTruthy();
  });

  test('the reader moves a through all three kinds of x² + y² − z² = a, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-4b');
    await fig.locator('[data-control="preset"] select, select[data-control="preset"]').first().selectOption('hyper');
    // the reset value a = 1 (one sheet) counts as visited; then the cone and two sheets
    await slide(control(fig, 'a'), 0);
    await expect(readout(page, 'fig-10-4b', 'kind')).toContainText('חרוט');
    await slide(control(fig, 'a'), -1);
    await expect(readout(page, 'fig-10-4b', 'kind')).toContainText('דו-יריעתי');
    await expect.poll(() => done(page, 'fig-10-4b:sf-kind')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 2√5 is graded correct for Q-10.4-max-rate', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-10.4-grad-component', 'Q-10.4-max-rate', 'Q-10.4-perp-circle', 'Q-10.4-arrow', 'Q-10.4-ellipsoid-plane'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-10.4-max-rate"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('2√5');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-4-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-4-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-4-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'steepest',
      'max-rate',
      'descent',
      'summit',
      'perp-level',
      'tangent-line-level',
      'spacing',
      'steepest-path',
      'level-surfaces',
      'tangent-plane-level',
      'not-a-graph',
      'graph-level',
      'two-gradients',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
