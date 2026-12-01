import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-6/';
const FIG = 'fig-12-6a';
const TASKS = [`${FIG}:cv-cell`, `${FIG}:cv-refine`, `${FIG}:cv-noj`, `${FIG}:cv-switch`];

// ChangeLab's hooks (src/sims/ChangeLab.tsx, header comment):
//   root `.sim`: data-f (the CV id), data-n, data-cell ("i,j", 0-based), data-noj ("true"/"false")
//   buttons by name: toggles "הקירוב הלינארי", "בלי היעקוביאן", "הערך המדויק" (aria-pressed); "איפוס"
//   [data-control="preset"] select (CV ids), [data-control="n"] input (1 … 16)
//   canvas[data-panel="uv"], canvas[data-panel="xy"]: with focus, ←/→/↑/↓ move the selected cell
//   [data-readout=…]: map, inverse, region, jac, jinv, cell, area, jarea, integrand, sum, value (only with showValue)
// Numbers use U+2212 for minus.
const sim = (page: Page) => page.locator(`#${FIG} .sim`).first();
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

test.describe('lesson 12.6: general change of variables', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('החלפת משתנים כללית');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('both panels hydrate and draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const panel of ['uv', 'xy']) {
      const c = page.locator(`#${FIG} canvas[data-panel="${panel}"]`);
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figure starts on polar coordinates, cell (1, 1) of a 4 × 4 grid, with the exact value hidden', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    await expect(sim(page)).toHaveAttribute('data-f', 'polar');
    await expect(sim(page)).toHaveAttribute('data-n', '4');
    await expect(sim(page)).toHaveAttribute('data-cell', '1,1');
    await expect(sim(page)).toHaveAttribute('data-noj', 'false');
    // polar: ∂(x, y)/∂(u, v) = u; the cell's middle has u* = 1 + 1.5 · 0.25 = 1.375
    await expect(readout(page, 'jac')).toContainText('1.375');
    await expect(readout(page, 'sum')).toBeVisible();
    await expect(readout(page, 'value')).toHaveCount(0);
  });

  test('text steps drive the figure: the hyperbola map, then the parallelogram with Jacobians 1/3 and 3', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // explore: polar (0, 1), rotated (1, 1); formula: hyperbola (0, 3) with lin, rotated (1, 1), polar (3, 1);
    // choose: hyperbola (3, 0); inverse: parallelogram n = 3, (1, 1)
    await expect(steps).toHaveCount(7);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(sim(page)).toHaveAttribute('data-f', 'hyperbola');
    await expect(sim(page)).toHaveAttribute('data-cell', '0,3');

    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(sim(page)).toHaveAttribute('data-f', 'parallelogram');
    await expect(sim(page)).toHaveAttribute('data-n', '3');
    // u = 2x − y, v = x + y: ∂(u, v)/∂(x, y) = 3, and the product of the two Jacobians is 1
    await expect(readout(page, 'jinv')).toContainText('3');
    await expect(readout(page, 'jac')).toContainText('0.333');
    await expect(readout(page, 'value')).toHaveCount(0);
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

  test('the reader selects three cells with the keys, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const uv = fig.locator('canvas[data-panel="uv"]');
    await uv.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowLeft');
    await expect(sim(page)).toHaveAttribute('data-cell', '1,2');
    await expect.poll(() => done(page, `${FIG}:cv-cell`)).toBeTruthy();
  });

  test('the reader refines the grid to n = 12, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await slide(fig.locator('[data-control="n"] input').first(), 12);
    await expect(sim(page)).toHaveAttribute('data-n', '12');
    await expect.poll(() => done(page, `${FIG}:cv-refine`)).toBeTruthy();
  });

  test('the reader turns "without the Jacobian" on and off: the sum says it lacks the factor, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const noJ = fig.getByRole('button', { name: 'בלי היעקוביאן' });
    await noJ.click();
    await expect(sim(page)).toHaveAttribute('data-noj', 'true');
    await expect(readout(page, 'sum')).toContainText('בלי היעקוביאן');
    await noJ.click();
    await expect(sim(page)).toHaveAttribute('data-noj', 'false');
    await expect.poll(() => done(page, `${FIG}:cv-noj`)).toBeTruthy();
  });

  test('the reader switches to the hyperbola map: J = −1/(2u) at the cell, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.locator('[data-control="preset"] select').selectOption('hyperbola');
    await expect(sim(page)).toHaveAttribute('data-f', 'hyperbola');
    // D* = [½, 3] × [1, 5], n = 4, cell (1, 1): u* = ½ + 1.5 · 0.625 = 1.4375, J = −1/(2u*) ≈ −0.348
    await expect(readout(page, 'jac')).toContainText('−0.34');
    await expect.poll(() => done(page, `${FIG}:cv-switch`)).toBeTruthy();
  });

  test('the Check has its five bank questions, and 1/7 is graded correct for Q-12.6-inverse', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.6-ellipse-area', 'Q-12.6-inverse', 'Q-12.6-parallelogram', 'Q-12.6-inverse-twotier', 'Q-12.6-rank'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.6-inverse"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('1/7');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-6-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-6-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-6-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['formula', 'conditions', 'abs', 'choose', 'integrand', 'inverse', 'recipe', 'three-d', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
