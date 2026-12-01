import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/12-5/';
const FIG = 'fig-12-5a';
const TASKS = ['fig-12-5a:cd-sweep', 'fig-12-5a:cd-shrink', 'fig-12-5a:cd-switch'];

// TripleLab's hooks (src/sims/TripleLab.tsx, header comment), coords mode:
//   canvases [data-panel="space"] (3D) and [data-panel="plane"] (the profile); buttons by name: "איפוס", the toggle
//   "הצגת הנפח"; [data-control="preset"] select (CS ids); [data-control="pt0"] (cyl r₀ 0.1 … R, sph θ₀ 0 … 180°),
//   [data-control="pt1"] (the azimuth), [data-control="d"] (0.05 … 0.5); [data-readout=…]: solid, dv, iter, column, edges,
//   product, exact, ratio, volume (with showVolume).
// The lesson opens the figure on the bowl r² ≤ z ≤ 4 at pt [1, 120]. The volume stays hidden (a figure's default
// state shows no exact volume), and no step shows a volume. Numbers use U+2212 for minus.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) =>
  fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 12.5: cylindrical and spherical coordinates in triple integrals', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('קואורדינטות גליליות וכדוריות באינטגרל משולש');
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

  test('the figure starts on the bowl, its column from z = 1 to z = 4, the volume hidden', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await expect(fig.locator('[data-control="preset"]')).toHaveValue('bowl');
    // r₀ = 1: the column runs from the paraboloid z = r² = 1 to the plane z = 4
    await expect(readout(page, 'column')).toContainText('4');
    await expect(readout(page, 'dv')).toBeVisible();
    await expect(readout(page, 'iter')).toBeVisible();
    await expect(readout(page, 'ratio')).toBeVisible();
    // a figure's default state shows no bank answer: the volume waits behind its toggle
    await expect(readout(page, 'volume')).not.toBeVisible();
  });

  test('text steps drive the figure: two paraboloids, the ball, the cone, the shell, the ball in a cylinder', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore: bowl; cylindrical: paraboloids; spherical: ball, cone-ice, shell; choose: ball-cyl
    await expect(steps).toHaveCount(6);

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(fig.locator('[data-control="preset"]')).toHaveValue('paraboloids');
    // r₀ = 0.5: from z = r² = 0.25 to z = 2 − r² = 1.75
    await expect(readout(page, 'column')).toContainText('1.75');

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(fig.locator('[data-control="preset"]')).toHaveValue('ball');

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(fig.locator('[data-control="preset"]')).toHaveValue('cone-ice');

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(fig.locator('[data-control="preset"]')).toHaveValue('ball-cyl');
    // r₀ = 0.5: z = ±√(4 − 0.25) ≈ ±1.936
    await expect(readout(page, 'column')).toContainText('1.93');
    await expect(readout(page, 'volume')).not.toBeVisible();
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

  test('the reader sweeps r₀ on the bowl from 1 to 1.95, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    // r₀'s range is [0.1, 2]: half of it is 0.95
    await slide(control(fig, 'pt0'), 1.95);
    await expect.poll(() => done(page, `${FIG}:cd-sweep`)).toBeTruthy();
  });

  test('the reader shrinks the cell to d = 0.1, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await slide(control(fig, 'd'), 0.1);
    await expect(readout(page, 'edges')).toContainText('0.1');
    await expect.poll(() => done(page, `${FIG}:cd-shrink`)).toBeTruthy();
  });

  test('the reader switches to a spherical solid, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await fig.locator('[data-control="preset"]').selectOption('ball');
    await expect(readout(page, 'solid')).toBeVisible();
    await expect.poll(() => done(page, `${FIG}:cd-switch`)).toBeTruthy();
  });

  test('the Check has its five bank questions, and 18π is graded correct for Q-12.5-cyl-z', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-12.5-cyl-z', 'Q-12.5-ball-volume', 'Q-12.5-ranges-zero', 'Q-12.5-two-r', 'Q-12.5-choose'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-12.5-cyl-z"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('18π');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-12-5-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-12-5-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-12-5-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = ['cylindrical', 'spherical', 'two-systems', 'ranges', 'notes-latitude', 'choose', 'physics'];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
