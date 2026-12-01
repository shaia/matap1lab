import { expect, test, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-4/';
const FIG = 'fig-12-4a';
const TASKS = ['fig-12-4a:co-move', 'fig-12-4a:co-order', 'fig-12-4a:co-rotate'];

// TripleLab's hooks (src/sims/TripleLab.tsx, header comment), column mode:
//   canvases [data-panel="space"] (3D: ←/→ turn the azimuth by 5°) and [data-panel="plane"] (the shadow: ←/→ move p by
//   0.05, with Shift by 0.25); buttons by name: "איפוס", the order buttons "z" / "y" / "x" (box and tetra only), the toggle
//   "הצגת הנפח"; [data-control="preset"] select; [data-readout=…]: solid, iter, point, strip, column, length, volume.
// The lesson opens the figure on the box [0,3]×[0,5]×[0,2] in order z (default p [1, 2]), never on the tetrahedron in
// order z: its iterated integral is the answer of Q-12.4-order-limits. Negative numbers use U+2212.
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

test.describe('lesson 12.4: triple integrals', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('אינטגרל משולש');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('both panels of the figure hydrate and draw, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const panel of ['space', 'plane']) {
      const c = page.locator(`#${FIG} [data-panel="${panel}"]`);
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figure starts on the box with columns in z: length 2, the volume hidden', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    await expect(page.locator(`#${FIG} [data-control="preset"]`)).toHaveValue('box');
    // every column of the box runs from z = 0 to z = 2
    await expect(readout(page, 'length')).toContainText('2');
    await expect(readout(page, 'iter')).toBeVisible();
    // a figure's default state shows no bank answer: the volume waits behind its toggle
    await expect(readout(page, 'volume')).not.toBeVisible();
    await page.locator(`#${FIG}`).getByRole('button', { name: 'הצגת הנפח' }).click();
    await expect(readout(page, 'volume')).toContainText('30');
  });

  test('text steps drive the figure: the lens, the slanted roof, and the box in order x', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore: box z; box: box z, box y; columns: paraboloids at (0.5, 0), wedge at (1, 2); order: box x
    await expect(steps).toHaveCount(6);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    // the column over (0.5, 0) runs from 0.25 (the bowl) to 1.75 (the dome)
    await expect(readout(page, 'column')).toContainText('0.25');
    await expect(readout(page, 'column')).toContainText('1.75');
    await expect(readout(page, 'length')).toContainText('1.5');

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    // under the roof z = 8 − 5x/4 − 8y/5 at (1, 2): 3.55
    await expect(readout(page, 'length')).toContainText('3.55');
    await expect(readout(page, 'volume')).not.toBeVisible();

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // columns along x through the box run from x = 0 to x = 3
    await expect(readout(page, 'length')).toContainText('3');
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

  test('the reader moves p across the box: the column keeps its ends, and co-move is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    const plane = fig.locator('[data-panel="plane"]');
    await plane.focus();
    // x 1 → 2.5 on a shadow 3 wide
    for (let i = 0; i < 6; i++) await plane.press('Shift+ArrowRight');
    await expect(readout(page, 'length')).toContainText('2');
    await expect.poll(() => done(page, 'fig-12-4a:co-move')).toBeTruthy();
  });

  test('the reader turns the columns to y and rotates the view: co-order and co-rotate are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.locator('[data-control="order"]').getByRole('button', { name: 'y', exact: true }).click();
    // columns along y through the box run from y = 0 to y = 5
    await expect(readout(page, 'length')).toContainText('5');
    await expect.poll(() => done(page, 'fig-12-4a:co-order')).toBeTruthy();
    const space = fig.locator('[data-panel="space"]');
    await space.focus();
    for (let i = 0; i < 6; i++) await space.press('ArrowRight');
    await expect.poll(() => done(page, 'fig-12-4a:co-rotate')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 1/6 is graded correct for Q-12.4-tetra-volume', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.4-inner-z', 'Q-12.4-tetra-volume', 'Q-12.4-cube-mass', 'Q-12.4-order-limits', 'Q-12.4-top-only'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.4-tetra-volume"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('1/6');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-4-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-4-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-4-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['boxes', 'box', 'columns', 'volume', 'order', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
