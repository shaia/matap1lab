import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/13-1/';
const FIG = 'fig-13-1a';
const TASKS = ['fig-13-1a:ar-refine', 'fig-13-1a:ar-shadow', 'fig-13-1a:ar-switch'];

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

test.describe('lesson 13.1: surface area and scalar surface integrals', () => {
  test('the page loads with its title, enrichment chips, and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('שטח פנים ואינטגרל משטחי של פונקציה');
    await expect(page.locator('.lesson-meta')).toContainText('העשרה');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the figure hydrates and draws both panels in LTR math space', async ({ page }) => {
    await page.goto(LESSON);
    for (const panel of ['param', 'space']) {
      const c = page.locator(`#${FIG} canvas[data-panel="${panel}"]`);
      await c.scrollIntoViewIfNeeded();
      await hydrated(c);
      await expect(c).toHaveCSS('direction', 'ltr');
      await expect.poll(() => inked(c)).toBeGreaterThan(200);
    }
  });

  test('the figure starts on the tilted plane z = x with exact area √2', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page);
    await expect(readout(page, 'formula')).toContainText('dS = √2 dx dy');
    await expect(readout(page, 'exact')).toContainText('√2');
  });

  test('text steps drive the figure through the surfaces and never tick a task', async ({ page }) => {
    await page.goto(LESSON);
    const f = page.locator(`#${FIG}`);
    await f.scrollIntoViewIfNeeded();
    await hydrated(f.locator('canvas').first());
    const steps = page.locator(`.step[data-fig="${FIG}"]`);
    await expect(steps).toHaveCount(5);

    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(readout(page, 'exact')).toContainText('8π');

    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('learner actions tick ar-refine, ar-shadow, and ar-switch', async ({ page }) => {
    await page.goto(LESSON);
    const f = await ready(page);

    await f.getByRole('button', { name: 'הצל במישור xy' }).click();
    await expect.poll(() => done(page, 'fig-13-1a:ar-shadow')).toBeTruthy();

    await slide(control(f, 'n'), 12);
    await expect(readout(page, 'approx')).toContainText('12×12');
    await expect.poll(() => done(page, 'fig-13-1a:ar-refine')).toBeTruthy();

    await f.locator('[data-control="surf"] select').selectOption('cone');
    await expect(readout(page, 'exact')).toContainText('√5 π');
    await expect.poll(() => done(page, 'fig-13-1a:ar-switch')).toBeTruthy();
  });

  test('the Check has its five bank questions and grades Q-13.1-graph-plane (3π) right', async ({ page }) => {
    await page.goto(LESSON);
    const ids = ['Q-13.1-dS-def', 'Q-13.1-graph-plane', 'Q-13.1-triangle', 'Q-13.1-symmetry', 'Q-13.1-mass'];
    for (const id of ids) await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);

    const card = page.locator('[data-qid="Q-13.1-graph-plane"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('3π');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('all six worked examples exist with solutions closed until opened, and all remedy anchors & videos exist', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-13-1-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const sol = page.locator(`[id="ex-13-1-${n}"] details.solution`);
      await expect(sol).toHaveCount(1);
      await expect(sol).not.toHaveAttribute('open', '');
    }
    for (const id of ['surface-element', 'graph-area', 'scalar-integral', 'symmetry', 'shell-mass']) {
      await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    }
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
