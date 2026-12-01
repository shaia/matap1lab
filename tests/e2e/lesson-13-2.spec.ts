import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/13-2/';
const FIG = 'fig-13-2a';
const TASKS = ['fig-13-2a:fl-zero', 'fig-13-2a:fl-flip', 'fig-13-2a:fl-switch'];

async function ready(page: Page, fig = FIG) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('canvas').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

const readout = (page: Page, id: string) => page.locator(`#${FIG} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string) => fig.locator(`[data-control="${id}"] input, input[data-control="${id}"]`).first();

const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

test.describe('lesson 13.2: flux of a vector field', () => {
  test('the page loads with its title, enrichment chips, and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('שטף של שדה וקטורי');
    await expect(page.locator('.lesson-meta')).toContainText('העשרה');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the figure hydrates and draws both panels in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const panel of ['space', 'decomp']) {
      const c = page.locator(`#${FIG} canvas[data-panel="${panel}"]`);
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figure starts on the tilted hoop at 30° with exact flux √3 π', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    await expect(readout(page, 'exact')).toContainText('√3 π');
  });

  test('text steps drive the figure through the flux presets and never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    const f = page.locator(`#${FIG}`);
    await f.scrollIntoViewIfNeeded();
    await hydrated(f.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    await expect(steps).toHaveCount(6);

    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'exact')).toContainText('Φ = 0');

    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('learner actions tick fl-zero, fl-flip, and fl-switch', async ({ page }) => {
    await page.goto(LESSON);
    const f = await ready(page);

    await slide(control(f, 'tilt'), 90);
    await expect(readout(page, 'exact')).toContainText('Φ = 0');
    await expect.poll(() => done(page, 'fig-13-2a:fl-zero')).toBeTruthy();

    await slide(control(f, 'tilt'), 0);
    await expect(readout(page, 'exact')).toContainText('2π');
    await f.getByRole('button', { name: 'היפוך כיוון הנורמל' }).click();
    await expect(readout(page, 'exact')).toContainText('−2π');
    await expect.poll(() => done(page, 'fig-13-2a:fl-flip')).toBeTruthy();

    await f.locator('[data-control="preset"] select').selectOption('sphere-radial');
    await expect(readout(page, 'exact')).toContainText('−4π');
    await expect.poll(() => done(page, 'fig-13-2a:fl-switch')).toBeTruthy();
  });

  test('the Check has its five bank questions and grades Q-13.2-sphere (32π) right', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-13.2-def', 'Q-13.2-orientation', 'Q-13.2-sphere', 'Q-13.2-cylinder', 'Q-13.2-meaning'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);

    const card = page.locator('[data-qid="Q-13.2-sphere"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('32π');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('all six worked examples exist with solutions closed until opened, and all remedy anchors & videos exist', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-13-2-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const sol = page.locator(`[id="ex-13-2-${n}"] details.solution`);
      await expect(sol).toHaveCount(1);
      await expect(sol).not.toHaveAttribute('open', '');
    }
    for (const id of ['orientation', 'normal-only', 'flux-recipe']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
