import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/11-6/';
const FIG = 'fig-11-6a';
const TASKS = ['fig-11-6a:pr-shrink', 'fig-11-6a:pr-curl', 'fig-11-6a:pr-vortex'];

/** Bring the figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page) {
  const f = page.locator(`#${FIG}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

// FieldLab's hooks (src/sims/FieldLab.tsx, header comment), mode probe:
//   buttons by name: "מעגל קטן" (mode), "הפעלה" / "עצירה" (show curl, not in still mode), "איפוס"
//   [data-control=…]: preset (select "השדה", VF ids), show (select "מה מודדים": div, curl), rho (input: log10 ρ, step 0.01)
//   canvas: drag moves p (snaps to 0.1); ←/→/↑/↓ move p by 0.1
//   [data-readout=…]: fn, scale, point, rho, encloses (vortex, source), near; div: flux, flux-area, div;
//                     curl: circ, circ-area, curl, sense (.rtl-q)
// The probes (flux, circ and their quotients) print 4 significant digits; exact values 3 decimals with trailing zeros
// dropped; negative numbers use U+2212.
const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();
const select = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] select, select[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 11.6: divergence and curl', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('דיברגנץ ורוטור');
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

  test('the figure starts on the radial field at (1, 1), ρ = 0.5: outflow π/2, per area 2 = ∇·F', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    // F = (x, y): ∮ F·n ds = 2·π·0.25 = π/2 ≈ 1.571 on every circle of radius 0.5; quotient 2; ∇·F = 2
    await expect(readout(page, 'flux')).toContainText('1.571');
    await expect(readout(page, 'flux-area')).toContainText('2');
    await expect(readout(page, 'div')).toContainText('2');
  });

  test('text steps drive the figure: the shear turns the wheel clockwise, the vortex has circulation 2π around 0', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator(`#${FIG}`);
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    // Explore: radial div, wave curl, vortex ρ 1.5; divergence: radial, source ρ 0.5, source ρ 1.5; curl: rotation, shear,
    // vortex ρ 0.5, vortex ρ 1.5; two numbers: rotation div, radial curl
    await expect(steps).toHaveCount(12);

    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    // source (x, y)/(x² + y²), circle about (1, 0) of radius 1.5 encloses 0: outflow 2π ≈ 6.283
    await expect(readout(page, 'flux')).toContainText('6.283');
    await expect(readout(page, 'encloses')).toContainText('מקיף את הראשית');
    await expect(readout(page, 'encloses')).not.toContainText('לא מקיף');

    await steps.nth(7).scrollIntoViewIfNeeded();
    await steps.nth(7).click();
    // shear (y, 0): circulation −π/4 ≈ −0.7854, Q_x − P_y = −1, clockwise
    await expect(readout(page, 'circ')).toContainText('−0.7854');
    await expect(readout(page, 'curl')).toContainText('−1');
    await expect(readout(page, 'sense')).toContainText('עם כיוון השעון');

    await steps.nth(8).scrollIntoViewIfNeeded();
    await steps.nth(8).click();
    // vortex, circle about (1, 0) of radius 0.5: circulation 0, curl 0, the wheel does not turn
    await expect(readout(page, 'sense')).toContainText('לא מסתובב');

    await steps.nth(9).scrollIntoViewIfNeeded();
    await steps.nth(9).click();
    // the same vortex, ρ = 1.5: the circle encloses 0, circulation 2π ≈ 6.283
    await expect(readout(page, 'circ')).toContainText('6.283');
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

  test('the reader shrinks ρ to 0.1: the outflow per area stays 2, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await slide(control(fig, 'rho'), -1); // log10 ρ: ρ = 0.1
    await expect(readout(page, 'flux-area')).toContainText('2');
    await expect.poll(() => done(page, 'fig-11-6a:pr-shrink')).toBeTruthy();
  });

  test('the reader moves the wheel across the shear: it keeps turning clockwise, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await select(fig, 'preset').selectOption('shear');
    await select(fig, 'show').selectOption('curl');
    const c = fig.locator('canvas').first();
    await c.focus();
    for (let k = 0; k < 12; k++) await c.press('ArrowLeft');
    await expect(readout(page, 'sense')).toContainText('עם כיוון השעון');
    await expect.poll(() => done(page, 'fig-11-6a:pr-curl')).toBeTruthy();
  });

  test('the reader moves the circle off the vortex origin: circulation 0, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page);
    await select(fig, 'preset').selectOption('vortex');
    await select(fig, 'show').selectOption('curl');
    const c = fig.locator('canvas').first();
    await c.focus();
    // from p = (1, 1) (ρ = 0.5, not enclosing 0) to (1.3, 1): still off the origin, now by the reader's own move
    for (let k = 0; k < 3; k++) await c.press('ArrowRight');
    await expect(readout(page, 'encloses')).toContainText('לא מקיף');
    await expect(readout(page, 'sense')).toContainText('לא מסתובב');
    await expect.poll(() => done(page, 'fig-11-6a:pr-vortex')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 13 is graded correct for Q-11.6-div', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-11.6-div', 'Q-11.6-scalar-vector', 'Q-11.6-curl-expr', 'Q-11.6-incompressible', 'Q-11.6-identities'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    const card = page.locator('[data-qid="Q-11.6-div"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('13');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-11-6-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-11-6-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-11-6-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'divergence',
      'div-scalar',
      'div-compute',
      'div-box',
      'div-source',
      'curl',
      'paddle-wheel',
      'shear',
      'vortex',
      'curl-3d',
      'two-numbers',
      'identities',
      'laplacian',
      'physics',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
