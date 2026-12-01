import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-5/';
const FIG = 'fig-11-5a';
const TASKS = [`${FIG}:pa-bend`, `${FIG}:pa-rot`, `${FIG}:pa-hole`];

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// LineIntLab's hooks (src/sims/LineIntLab.tsx, header comment), mode `paths`:
//   buttons by name: mode "מסלולים"; toggles "קווי גובה" (cons, saddle, source) and "מסלול סגור" (loop); "איפוס"
//   [data-control=…]: preset (select "השדה", LF ids), bulge (−1.5 … 1.5, step 0.05; without loop), R (0.3 … 2; with loop)
//   [data-readout=…]: fn, curl ("P_y = Q_x" / "P_y ≠ Q_x"), scale; without loop: ends, w1, w2, gap (W₁ − W₂), potential
//   (φ(B) − φ(A)); with loop: loop (∮), encloses (vortex, source); undefined (a path within 0.05 of the origin)
// Numbers are 4 significant figures, U+2212 for minus.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const preset = (fig: Locator) => fig.locator('[data-control="preset"] select, select[data-control="preset"]').first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 11.5: conservative fields and potentials', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('שדות משמרים ופוטנציאל');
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

  test('the figure starts on (2xy, x² + 1) from (−1.5, −1) to (1.5, 1): φ(B) − φ(A) = 6.5 and P_y = Q_x', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    // φ = x²y + y: φ(1.5, 1) − φ(−1.5, −1) = 3.25 − (−3.25) = 6.5 on both paths
    await expect(readout(page, 'potential')).toContainText('6.5');
    await expect(readout(page, 'w1')).toContainText('6.5');
    await expect(readout(page, 'w2')).toContainText('6.5');
    await expect(readout(page, 'curl')).not.toContainText('≠');
  });

  test('text steps drive the figure: the vortex loop around the origin gives 2π, the source loop 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore: cons, rotation (bulge 0), vortex loop; ftli: cons with levels, bulge −1.2; test: shear;
    // hole: vortex loop; hole-not-always: source loop
    await expect(steps).toHaveCount(7);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'w2')).toContainText('6.5');
    await expect(readout(page, 'potential')).toContainText('6.5');

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    await expect(readout(page, 'curl')).toContainText('≠');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'loop')).toContainText('6.283');
    await expect(readout(page, 'encloses')).toContainText('המעגל מקיף את הראשית');

    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'loop')).toContainText(/≈\s*0(?![.\d])/);
    await expect(readout(page, 'encloses')).toContainText('המעגל מקיף את הראשית');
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

  test('the reader bends path 2 on the conservative field: W₂ stays 6.5, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await slide(control(fig, 'bulge'), -0.9); // from the reset bulge 0.6: a change of 1.5
    await expect(readout(page, 'w2')).toContainText('6.5');
    await expect.poll(() => done(page, `${FIG}:pa-bend`)).toBeTruthy();
  });

  test('the reader bends path 2 on the rotation field: W₁ ≠ W₂, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await preset(fig).selectOption('rotation');
    // the segment from (−1.5, −1) to (1.5, 1) passes through the origin: W₁ = 0; bulge 1.5 gives W₂ = −13 (sympy)
    await slide(control(fig, 'bulge'), 0);
    await expect(readout(page, 'w1')).toContainText(/≈\s*0(?![.\d])/);
    await slide(control(fig, 'bulge'), 1.5);
    await expect(readout(page, 'w2')).toContainText('−13');
    await expect.poll(() => done(page, `${FIG}:pa-rot`)).toBeTruthy();
  });

  test('the Check has its five bank questions, and 11 is graded correct for Q-11.5-ftli', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.5-which', 'Q-11.5-potential', 'Q-11.5-find-a', 'Q-11.5-ftli', 'Q-11.5-multi'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.5-ftli"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('11');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-5-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-5-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-5-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'potential-def',
      'ftli',
      'path-independence',
      'converse',
      'mixed-partials',
      'wrong-pair',
      'sufficient',
      'three-d',
      'hole',
      'hole-not-always',
      'find-potential',
      'g-of-y',
      'overlap',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
