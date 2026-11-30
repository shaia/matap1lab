import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-9/';
const FIG = 'fig-10-9a';
const TASKS = ['fig-10-9a:lg-parallel', 'fig-10-9a:lg-level', 'fig-10-9a:sw-touch', 'fig-10-9a:sw-count'];

// ExtremeLab's hooks (src/sims/ExtremeLab.tsx, header comment):
//   buttons by name: modes "כופלי לגרנז׳", "סריקת קווי גובה"; toggles "המועמדים", "קו הגובה"; "הפעלה" / "עצירה"; "איפוס"
//   [data-control=…]: preset (select "הבעיה", LG ids in lagrange and sweep), s (lagrange), c (sweep)
//   [data-readout=…]: lagrange fn, constraint, s, point, gradf, gradg, angle, value, cands (tr[data-cand]);
//                     sweep fn, constraint, c, count (data-count, data-touch = max | min | none), touch
// Negative numbers use U+2212.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
const control = (f: Locator, id: string, tag: 'input' | 'select') =>
  f.locator(`[data-control="${id}"] ${tag}, ${tag}[data-control="${id}"]`).first();

test.describe('lesson 10.9: Lagrange multipliers', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('כופלי לגרנז׳');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the figure hydrates and draws, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    const c = page.locator(`#${FIG} canvas`).first();
    await c.scrollIntoViewIfNeeded();
    await hydrated(c);
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
  });

  test('the figure starts on xy over x² + y² = 2 at (√2, 0): the gradients are perpendicular and f = 0', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    // ∇f = (y, x) = (0, √2), ∇g = (2x, 2y) = (2√2, 0): the angle is 90°
    await expect(readout(page, 's')).toContainText('t = 0');
    await expect(readout(page, 'angle')).toContainText('90');
    await expect(readout(page, 'value')).toContainText('0');
    await expect(readout(page, 'cands')).toHaveCount(0);
  });

  test('text steps drive the figure: the touching circle of x² + y² on the line, and four meeting points at a vertex', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore 3 (xy-circle s 0; s 1.2 with level; sweep line-dist c 12); condition s 0.4, s 0.785;
    // candidates: sweep line-dist c 5; all-solutions: sweep notes-quad c 1
    await expect(steps).toHaveCount(7);

    // line-dist at c = 5: the circle x² + y² = 5 touches x + 2y = 5 at (1, 2), the minimum
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'count')).toHaveAttribute('data-touch', 'min');

    // notes-quad at c = 1: the level x² + y² + xy = 1 meets x² + 4y² = 1 at (±1, 0) and ±(3/√13, 1/√13)
    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'count')).toHaveAttribute('data-count', '4');
    await expect(readout(page, 'count')).toHaveAttribute('data-touch', 'none');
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

  test('the reader moves the point to (1, 1): the gradients are parallel, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    // s = 0.79 ≈ π/4: the angle is arccos(sin 1.58) ≈ 0.5°, within the task's 2°
    await slide(control(fig, 's', 'input'), 0.79);
    // the figure shows the curve parameter as t (s is arc length in chapter 9); the prop and the control keep the key s
    await expect(readout(page, 's')).toContainText('t = 0.79');
    await expect(readout(page, 'angle')).toContainText(/\b0\.\d/);
    await expect.poll(() => done(page, 'fig-10-9a:lg-parallel')).toBeTruthy();
  });

  test('the reader sweeps x² + y² over the line to c = 5: the circle touches, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'סריקת קווי גובה', exact: true }).click();
    await control(fig, 'preset', 'select').selectOption('line-dist');
    await slide(control(fig, 'c', 'input'), 5);
    await expect(readout(page, 'count')).toHaveAttribute('data-touch', 'min');
    await expect(readout(page, 'touch')).toContainText('הקו נוגע באילוץ');
    await expect.poll(() => done(page, 'fig-10-9a:sw-touch')).toBeTruthy();
  });

  test('the candidates list the four Lagrange points of xy on the circle', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'המועמדים', exact: true }).click();
    await expect(readout(page, 'cands').locator('tr[data-cand][data-source="lagrange"]')).toHaveCount(4);
  });

  test('the Check has its five bank questions, and 0 is graded correct for Q-10.9-ring', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.9-geometry', 'Q-10.9-two-count', 'Q-10.9-recipe', 'Q-10.9-candidates', 'Q-10.9-ring']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.9-ring"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('0');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-9-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-9-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-9-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['condition', 'predict-answer', 'system', 'solving', 'candidates', 'distance', 'all-solutions', 'two-constraints', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
