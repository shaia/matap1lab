import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-8/';
const FIG = 'fig-10-8a';
const TASKS = ['fig-10-8a:rg-walk', 'fig-10-8a:rg-cands', 'fig-10-8a:rg-min'];

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// ExtremeLab's hooks (src/sims/ExtremeLab.tsx, header comment), region mode:
//   buttons by name: "המועמדים" (cands, aria-pressed), "הפעלה" / "עצירה", "איפוס"
//   [data-control="preset"] select (RG ids), [data-control="s"] input: the boundary parameter, SHOWN to the learner as t
//     (s is reserved for arc length): a polygon edge i is t = i + u; the disk is t = φ. The step key is still `s`.
//   [data-readout=…]: fn, region, piece, restricted, s (reads "t = …"), point, value, cands (the table, with cands on):
//     tr[data-cand] with data-source="interior|edge|corner", data-extreme="max|min", data-inside="false" outside the region
// Negative numbers use U+2212.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);
const sSlider = (f: Locator) => f.locator('[data-control="s"] input, input[data-control="s"]').first();
const preset = (f: Locator) => f.locator('[data-control="preset"] select, select[data-control="preset"]').first();

test.describe('lesson 10.8: absolute extrema on a closed bounded region', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('מקסימום ומינימום מוחלטים בתחום סגור וחסום');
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

  test('the figure starts on the notes triangle at the corner (0, 0), t = 0, f = 0, candidates hidden', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    // the parameter is shown as t, never s (s is arc length)
    await expect(readout(page, 's')).toContainText(/^\s*t\s*=\s*0\b/);
    await expect(readout(page, 'point')).toContainText(/\(0,\s*0\)/);
    await expect(readout(page, 'value')).toContainText(/\b0\b/);
    await expect(readout(page, 'cands')).toHaveCount(0);
  });

  test('text steps drive the figure: the hypotenuse point, the triangle table, and the plate minimum', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore 3 (notes-tri, notes-tri, notes-disk); interior vs boundary: xy-tri s 1.5 with cands; recipe: notes-tri s 0,
    // s 1.5 (the hypotenuse), s 1 with cands; circle: saddle-disk s 0, s π/2 with cands; the plate: notes-disk s 5π/4 with cands
    await expect(steps).toHaveCount(10);

    // xy on the triangle at the middle of the hypotenuse: f = 9/4, the maximum, with ∇f ≠ 0
    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'value')).toContainText(/9\/4|2\.25/);

    // the notes triangle on its hypotenuse, s = 1.5: the point (−3/2, −3/2), f = −3/4
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'value')).toContainText(/−0\.75|−¾|−3\/4/);

    // the comparison table: the minimum −1 is the interior point, the maximum 6 at two corners
    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    const rows = readout(page, 'cands').locator('tr[data-cand]');
    await expect(rows.and(page.locator('[data-extreme="min"]'))).toHaveAttribute('data-source', 'interior');
    await expect(rows.and(page.locator('[data-extreme="max"]')).first()).toHaveAttribute('data-source', 'corner');

    // the plate: (−1, −1) is outside the disk; the minimum ½ − √2 ≈ −0.914 on the boundary
    await steps.nth(9).scrollIntoViewIfNeeded();
    await steps.nth(9).click();
    await expect(readout(page, 'cands').locator('tr[data-cand][data-inside="false"]')).toHaveCount(1);
    await expect(readout(page, 'value')).toContainText('0.914');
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

  test('the reader walks the whole triangle boundary: the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const s = sSlider(fig);
    // three edges, t = i + u (the slider is still data-control="s"): from (0, 0) at t = 0 round to t = 3, back at (0, 0)
    for (const v of [0.5, 1, 1.5, 2, 2.5, 3]) await slide(s, v);
    await expect(readout(page, 'point')).toContainText(/\(0,\s*0\)/);
    await expect.poll(() => done(page, 'fig-10-8a:rg-walk')).toBeTruthy();
  });

  test('the reader turns the candidates on: seven rows, min −1 inside, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.getByRole('button', { name: 'המועמדים', exact: true }).click();
    const rows = readout(page, 'cands').locator('tr[data-cand]');
    await expect(rows).toHaveCount(7);
    await expect(rows.and(page.locator('[data-extreme="min"]'))).toContainText('−1');
    await expect.poll(() => done(page, 'fig-10-8a:rg-cands')).toBeTruthy();
  });

  test('the reader finds the coldest point of the plate at φ = 5π/4: ½ − √2, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await preset(fig).selectOption('notes-disk');
    // 5π/4 ≈ 3.927; the learner's slider rounds to 0.01
    await slide(sSlider(fig), 3.93);
    await expect(readout(page, 'value')).toContainText('0.914');
    await expect.poll(() => done(page, 'fig-10-8a:rg-min')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 3 is graded correct for Q-10.8-rectangle', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.8-exists', 'Q-10.8-recipe', 'Q-10.8-rectangle', 'Q-10.8-parabola-min', 'Q-10.8-cube']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.8-rectangle"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('3');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-8-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-8-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-8-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['existence', 'interior-vs-boundary', 'recipe', 'inside-only', 'edges', 'corners', 'circle', 'space']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
