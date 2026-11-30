import { expect, test, type Locator, type Page } from '@playwright/test';
import { freezeSteps, hydrated, inked, progress } from './helpers';

const LESSON = '/lessons/10-5/';
const TASKS = [
  'fig-10-5a:ch-move',
  'fig-10-5a:ch-perp',
  'fig-10-5a:ch-switch',
  'fig-10-5b:tr-target',
  'fig-10-5b:tr-three',
  'fig-10-5b:po-theta',
  'fig-10-5b:po-along',
];

// ChainLab's hooks (src/sims/ChainLab.tsx, header comment):
//   buttons by name: modes "לאורך עקום", "קואורדינטות קוטביות", "עץ התלויות"; tree targets "לפי t", "לפי s", "לפי r", "לפי θ",
//   "מסלול אחר מסלול", "המסלול הבא", "כל המסלולים"; "הפעלה" / "עצירה"; "איפוס"
//   [data-control=…]: fn, curve, along, tree (selects inside a label), t, r, theta (range inputs)
//   svg[data-tree] (the tree id), g[data-edge][data-path]
//   [data-readout=…]: curve fn, curve, scale, t, r, rprime, grad | nograd, p1, p2, sum; polar fn, point, xy, grad, fr,
//                     ftheta, identity; tree situation, hint | count, formula ([data-term=n] per path)
// Numbers use U+2212 for minus and 3 significant digits.
const readout = (page: Page, fig: string, id: string) => page.locator(`#${fig} [data-readout="${id}"]`);
const done = async (page: Page, task: string) => ((await progress(page))?.tasks ?? {})[task];
const control = (fig: Locator, id: string, tag: 'select' | 'input') =>
  fig.locator(`[data-control="${id}"] ${tag}, ${tag}[data-control="${id}"]`).first();

/** Set a range input as a student would: the value, then an input event. */
const slide = (s: Locator, v: number) =>
  s.evaluate((el: HTMLInputElement, value) => {
    el.value = String(value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }, v);

/** Bring a figure into view, wait for its island, stop text steps from driving it, and reset it. */
async function ready(page: Page, fig: string) {
  const f = page.locator(`#${fig}`);
  await f.scrollIntoViewIfNeeded();
  await hydrated(f.locator('[data-readout]').first());
  await freezeSteps(page);
  await f.getByRole('button', { name: 'איפוס' }).click();
  return f;
}

test.describe('lesson 10.5: the chain rule', () => {
  test('the page loads with its title and no KaTeX error', async ({ page }) => {
    const res = await page.goto(LESSON);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toContainText('כלל השרשרת');
    await expect(page.locator('.katex-error')).toHaveCount(0);
  });

  test('the curve figure draws in LTR math space, and the tree figure draws its diagram', async ({ page }) => {
    await page.goto(LESSON);
    const c = page.locator('#fig-10-5a canvas').first();
    await c.scrollIntoViewIfNeeded();
    await hydrated(c);
    await expect(c).toHaveCSS('direction', 'ltr');
    await expect.poll(() => inked(c)).toBeGreaterThan(200);
    const fig = await ready(page, 'fig-10-5b');
    await expect(fig.locator('svg[data-tree="curve"]')).toBeVisible();
  });

  test('the figures start on x² − y² on the circle at t = 0.6 (dφ/dt = −2 sin 1.2) and on the tree of z(x(t), y(t)) with no target', async ({ page }) => {
    await page.goto(LESSON);
    await ready(page, 'fig-10-5a');
    // −2 sin 1.2 ≈ −1.864
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText('−1.86');
    // both products are −sin 1.2 ≈ −0.932
    await expect(readout(page, 'fig-10-5a', 'p1')).toContainText('−0.932');
    await expect(readout(page, 'fig-10-5a', 'p2')).toContainText('−0.932');
    await ready(page, 'fig-10-5b');
    await expect(readout(page, 'fig-10-5b', 'hint')).toBeVisible();
    await expect(readout(page, 'fig-10-5b', 'formula')).toHaveCount(0);
  });

  test('text steps drive the curve figure: π/6 on the circle, the line, the level circle of ρ, the ellipse', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-5a');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('canvas').first());
    const steps = page.locator('.step[data-fig="fig-10-5a"]');
    // Explore: saddle circle 0.6 (twice), mix power 0.8; along-curve: saddle circle 0.52; directional: mix line 0.5;
    // level: dist circle 1; distance: dist ellipse 0.79
    await expect(steps).toHaveCount(7);

    // t = 0.52: −2 sin 1.04 ≈ −1.725
    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText('−1.72');

    // x² − xy + y on (−2 + 2t, 1 + t) at t = 0.5: ∇f = (−3.5, 2), r′ = (2, 1), dφ/dt = −5
    await steps.nth(4).scrollIntoViewIfNeeded();
    await steps.nth(4).click();
    await expect(readout(page, 'fig-10-5a', 'grad')).toContainText('−3.5');
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText(/−5\b/);

    // ρ on the unit circle, one of its level curves: dφ/dt = 0
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText(/=\s*0(?![.\d])/);

    // ρ on (2 cos t, sin t) at t = 0.79: dρ/dt ≈ −0.951
    await steps.nth(6).scrollIntoViewIfNeeded();
    await steps.nth(6).click();
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText('−0.951');
  });

  test('text steps drive the tree and polar figure: thermo without a target, two paths, polar rates of x² − y² and of ρ', async ({ page }) => {
    await page.goto(LESSON);
    const fig = page.locator('#fig-10-5b');
    await fig.scrollIntoViewIfNeeded();
    await hydrated(fig.locator('[data-readout]').first());
    const steps = page.locator('.step[data-fig="fig-10-5b"]');
    // thermo (no target); curve → t; three (no target); polar saddle ray; polar saddle circle; polar dist circle
    await expect(steps).toHaveCount(6);

    // the thermometer tree is shown without its formula: the learner picks the target (task tr-target)
    await steps.nth(0).scrollIntoViewIfNeeded();
    await steps.nth(0).click();
    await expect(fig.locator('svg[data-tree="thermo"]')).toBeVisible();
    await expect(readout(page, 'fig-10-5b', 'hint')).toBeVisible();

    await steps.nth(1).scrollIntoViewIfNeeded();
    await steps.nth(1).click();
    await expect(readout(page, 'fig-10-5b', 'count')).toContainText('2');
    await expect(readout(page, 'fig-10-5b', 'formula').locator('[data-term]')).toHaveCount(2);

    // the tree "three" is never stepped to a target (Q-10.5-tree-count asks for ∂w/∂s)
    await steps.nth(2).scrollIntoViewIfNeeded();
    await steps.nth(2).click();
    await expect(fig.locator('svg[data-tree="three"]')).toBeVisible();
    await expect(readout(page, 'fig-10-5b', 'formula')).toHaveCount(0);

    // x² − y² at r = 1.5, θ = 30°: f_r = 2r cos 2θ = 1.5, f_θ = −2r² sin 2θ = −9√3/4 ≈ −3.897
    await steps.nth(3).scrollIntoViewIfNeeded();
    await steps.nth(3).click();
    await expect(readout(page, 'fig-10-5b', 'fr')).toContainText('1.5');
    await expect(readout(page, 'fig-10-5b', 'ftheta')).toContainText('−3.9');

    // ρ = √(x² + y²): f_r = 1, f_θ = 0 everywhere
    await steps.nth(5).scrollIntoViewIfNeeded();
    await steps.nth(5).click();
    await expect(readout(page, 'fig-10-5b', 'fr')).toContainText(/=\s*1(?![.\d])/);
    await expect(readout(page, 'fig-10-5b', 'ftheta')).toContainText(/=\s*0(?![.\d])/);
  });

  test('a text step never ticks a task', async ({ page }) => {
    test.setTimeout(120_000);
    await page.goto(LESSON);
    for (const step of await page.locator('.step[data-fig^="fig-10-5"]').all()) {
      await step.scrollIntoViewIfNeeded();
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(400);
    const tasks = (await progress(page))?.tasks ?? {};
    for (const t of TASKS) expect(tasks[t]).toBeFalsy();
  });

  test('the reader slides t to 0 on the circle: dφ/dt = 0 with r′ ⟂ ∇f, and the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-5a');
    // at t = 0: r = (1, 0), r′ = (0, 1), ∇f = (2, 0)
    await slide(control(fig, 't', 'input'), 0);
    await expect(readout(page, 'fig-10-5a', 'sum')).toContainText(/=\s*0(?![.\d])/);
    await expect.poll(() => done(page, 'fig-10-5a:ch-perp')).toBeTruthy();
  });

  test('the reader changes the curve: the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-5a');
    await control(fig, 'curve', 'select').selectOption('ellipse');
    await expect(readout(page, 'fig-10-5a', 'curve')).toContainText('2');
    await expect.poll(() => done(page, 'fig-10-5a:ch-switch')).toBeTruthy();
  });

  test('the reader picks target t on the tree "three": three paths, and both tree tasks are ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-5b');
    await control(fig, 'tree', 'select').selectOption('three');
    await fig.getByRole('button', { name: 'לפי t', exact: true }).click();
    await expect(readout(page, 'fig-10-5b', 'count')).toContainText('3');
    await expect(readout(page, 'fig-10-5b', 'formula').locator('[data-term]')).toHaveCount(3);
    await expect.poll(() => done(page, 'fig-10-5b:tr-target')).toBeTruthy();
    await expect.poll(() => done(page, 'fig-10-5b:tr-three')).toBeTruthy();
  });

  test('the reader switches to polar and changes "along": the task is ticked', async ({ page }) => {
    await page.goto(LESSON);
    const fig = await ready(page, 'fig-10-5b');
    await fig.getByRole('button', { name: 'קואורדינטות קוטביות', exact: true }).click();
    await expect(readout(page, 'fig-10-5b', 'fr')).toBeVisible();
    await control(fig, 'along', 'select').selectOption('circle');
    await expect.poll(() => done(page, 'fig-10-5b:po-along')).toBeTruthy();
  });

  test('the Check has its five bank questions, and 30 is graded correct for Q-10.5-thermometer', async ({ page }) => {
    await page.goto(LESSON);
    for (const id of ['Q-10.5-along-circle', 'Q-10.5-tree-count', 'Q-10.5-thermometer', 'Q-10.5-polar-theta', 'Q-10.5-distance-rate']) {
      await expect(page.locator(`[data-qid="${id}"]`)).toHaveCount(1);
    }
    const card = page.locator('[data-qid="Q-10.5-thermometer"]');
    await card.scrollIntoViewIfNeeded();
    await hydrated(card);
    await card.locator('.q-numeric input').fill('30');
    await card.getByRole('button', { name: /בדיקה/ }).first().click();
    await expect(card).toHaveClass(/is-right/);
    await expect(card.locator('.q-feedback.ok')).toBeVisible();
  });

  test('the six worked examples are there, with solutions closed until opened', async ({ page }) => {
    await page.goto(LESSON);
    const examples = page.locator('[id^="ex-10-5-"]');
    await expect(examples).toHaveCount(6);
    for (let n = 1; n <= 6; n++) {
      const solution = page.locator(`[id="ex-10-5-${n}"] details.solution`);
      await expect(solution).toHaveCount(1);
      await expect(solution).not.toHaveAttribute('open', '');
    }
    const first = page.locator('[id="ex-10-5-1"] details.solution');
    await first.scrollIntoViewIfNeeded();
    await expect(first.locator('.solution-body')).toBeHidden();
    await first.locator('summary').click();
    await expect(first).toHaveAttribute('open', '');
    await expect(first.locator('.solution-body')).toBeVisible();
  });

  test('the anchors the misconception remedies link to exist, and both videos are listed', async ({ page }) => {
    await page.goto(LESSON);
    const anchors = [
      'along-curve',
      'why-chain',
      'rate-vs-directional',
      'level-chain',
      'distance-rate',
      'total-partial',
      'tree',
      'tree-paths',
      'polar',
    ];
    for (const id of anchors) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(page.locator('.watch')).toHaveCount(2);
  });
});
