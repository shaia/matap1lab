import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-2/';
const FIGS = ['fig-11-2a', 'fig-11-2b'];
const TASKS = ['fig-11-2a:gr-move', 'fig-11-2a:gr-rotate', 'fig-11-2a:gr-switch', 'fig-11-2b:nm-pole', 'fig-11-2b:nm-plane'];

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// PatchLab's hooks (src/sims/PatchLab.tsx, header comment):
//   buttons by name: modes "קווי הרשת", "הנורמל"; normal toggle "המישור המשיק"; "איפוס"
//   [data-control=…]: preset (select "המשטח", values = PS ids), u, v (step 0.05), az, el
//   [data-panel="param"] canvas (the rectangle), [data-panel="space"] canvas (the 3D view)
//   [data-readout=…]: surface, uv, point; grid ucurve, vcurve; normal ru, rv, n, len, scale, plane, degenerate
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

test.describe('lesson 11.2: parametrised surfaces', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('משטחים בפרמטריזציה');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('both figures hydrate and draw their two panels, in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const fig of FIGS) {
      for (const panel of ['param', 'space']) {
        const c = page.locator(`#${fig} canvas[data-panel="${panel}"]`);
        await c.scrollIntoViewIfNeeded();
        await hydrated(c);
        await expect(c).toHaveCSS('direction', 'ltr');
        await expect.poll(() => inked(c)).toBeGreaterThan(200);
      }
    }
  });

  test('the figures start on the sphere of radius 2 at (π/3, π/4): P = (√6/2, √6/2, 1), |n| = 2√3', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-11-2a');
    await expect(readout(page, 'fig-11-2a', 'point')).toContainText('√6/2');
    await expect(readout(page, 'fig-11-2a', 'ucurve')).toBeVisible();
    await expect(readout(page, 'fig-11-2a', 'vcurve')).toBeVisible();
    await ready(page, 'fig-11-2b');
    // n = 2 sin θ · r = √3 (√6/2, √6/2, 1) = (3√2/2, 3√2/2, √3), |n| = 4 sin θ = 2√3 ≈ 3.464
    await expect(readout(page, 'fig-11-2b', 'n')).toContainText('3√2/2');
    await expect(readout(page, 'fig-11-2b', 'len')).toContainText('2√3');
    await expect(readout(page, 'fig-11-2b', 'degenerate')).toHaveCount(0);
  });

  test('text steps drive the grid figure through the catalogue', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-2a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-2a"]');
    // Explore: sphere, cylinder; plane (0, 0); graph (1, 0.5); sphere equator; cylinder (0, 0.5); cone; torus; helicoid
    await expect(steps).toHaveCount(9);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-2a', 'point')).toContainText(/\(\s*1,\s*1,\s*0\s*\)/);

    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    await expect(readout(page, 'fig-11-2a', 'point')).toContainText(/\(\s*2,\s*0,\s*0\s*\)/);
  });

  test('text steps drive the normal figure: the pole degenerates, the saddle has z = 2x − 2y', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-11-2b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-11-2b"]');
    // sphere (π/3, π/4); sphere pole; graph (1, 1) with the tangent plane. (No step shows the cone's normal: its |n|
    // readout would answer the Check question Q-11.2-cone-normal.)
    await expect(steps).toHaveCount(3);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-11-2b', 'degenerate')).toBeVisible();

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'fig-11-2b', 'degenerate')).toHaveCount(0);
    // n = (−2, 2, 1) at P = (1, 1, 0): −2x + 2y + z = 0
    await expect(readout(page, 'fig-11-2b', 'n')).toContainText(/\(\s*−2,\s*2,\s*1\s*\)/);
    await expect(readout(page, 'fig-11-2b', 'plane')).toContainText(/−2x \+ 2y \+ z = 0/);
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-11-2"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader moves the point on the parameter rectangle, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-2a');
    await slide(control(fig, 'u'), 2);
    await expect(readout(page, 'fig-11-2a', 'uv')).toContainText('2');
    await expect.poll(() => done(page, 'fig-11-2a:gr-move')).toBeTruthy();
  });

  test('the reader moves to the sphere pole: n = 0, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-2b');
    await slide(control(fig, 'u'), 0);
    await expect(readout(page, 'fig-11-2b', 'degenerate')).toBeVisible();
    await expect(readout(page, 'fig-11-2b', 'plane')).toHaveCount(0);
    await expect.poll(() => done(page, 'fig-11-2b:nm-pole')).toBeTruthy();
  });

  test('the reader turns the tangent plane on and moves the point, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-11-2b');
    await fig.getByRole('button', { name: 'המישור המשיק' }).click();
    await expect(readout(page, 'fig-11-2b', 'plane')).toBeVisible();
    await slide(control(fig, 'u'), 1.5);
    await expect.poll(() => done(page, 'fig-11-2b:nm-plane')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 2√2 is graded correct for Q-11.2-cone-normal', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.2-sphere-z', 'Q-11.2-cylinder', 'Q-11.2-graph-normal', 'Q-11.2-cone-normal', 'Q-11.2-tplane-surface'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.2-cone-normal"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('2√2');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-2-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-2-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-2-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'definition',
      'catalog',
      'plane-param',
      'graph-param',
      'sphere-param',
      'cylinder-param',
      'cone-param',
      'revolution',
      'tangent-vectors',
      'normal',
      'sphere-normal',
      'cell-area',
      'normal-direction',
      'degenerate',
      'tangent-plane-param',
      'point-and-normal',
      'graph-normal',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
