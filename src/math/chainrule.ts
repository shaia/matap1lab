/**
 * MODEL SPECIFICATION
 *
 * System:        The chain rule for a function of two variables (lesson 10.5), three views of it. (1) f(x, y) along a plane
 *                curve r(t) = (x(t), y(t)): φ(t) = f(r(t)) and the CHAIN NUMBER φ′(t) = f_x x′ + f_y y′ = ∇f · r′ (registry
 *                CF of functions × registry CC of curves, any f with any curve). (2) Change of variables to polar
 *                coordinates x = r cos θ, y = r sin θ: f_r = f_x cos θ + f_y sin θ and f_θ = −f_x r sin θ + f_y r cos θ
 *                (`polarRates`), with f_r² + f_θ²/r² = f_x² + f_y². (3) The dependency tree (registry TR): the variables
 *                as nodes, one edge for each "depends on", each edge labelled by the partial (or ordinary) derivative of the
 *                upper variable by the lower one; the derivative by a target variable is the SUM over every path from the
 *                top variable to the target of the PRODUCT of the edge labels along the path (`pathsTo`, `treeFormula`).
 *                The core of ChainLab. Evaluated in IEEE double precision. A pure-geometry model: no units.
 * Dynamics:      none.
 * Boundary:      f, f_x, f_y, r and r′ of every preset are STORED closed forms; nothing here differentiates numerically
 *                (the tests compare the chain number with centralDiff of the composition, which is the probe).
 * Ignored:       exact arithmetic; second derivatives.
 * Valid when:    f is differentiable at the point (`gradDefined`): `dist` = √(x² + y²) has no gradient at the origin, where
 *                the rule does not apply (the composition can still be differentiable: `dist` along `power` at t = 0, where
 *                φ = t²√(1 + t²) has φ′(0) = 0 but ∇f does not exist). In polar form r > 0.
 * Failure modes: `chain` returns defined = false at such a point (fx, fy, the products and the sum are NaN); `polarRates`
 *                returns NaN at r = 0 for `dist`.
 */

import type { Vec2 } from './vec';

export type { Vec2 };

export type CfId = 'x2y' | 'saddle' | 'dist' | 'mix';
export type CcId = 'circle' | 'power' | 'line' | 'ellipse';
export type TrId = 'curve' | 'thermo' | 'polar' | 'three';

export interface CfPreset {
  /** f(x, y) in TeX */
  tex: string;
  /** the same in plain text (select option, aria label) */
  text: string;
  f: (x: number, y: number) => number;
  fx: (x: number, y: number) => number;
  fy: (x: number, y: number) => number;
  /** f_x and f_y in plain text */
  fxText: string;
  fyText: string;
}

const hyp = (x: number, y: number) => Math.hypot(x, y);

export const CF: Record<CfId, CfPreset> = {
  x2y: {
    tex: 'x^2y',
    text: 'x²y',
    f: (x, y) => x * x * y,
    fx: (x, y) => 2 * x * y,
    fy: (x) => x * x,
    fxText: '2xy',
    fyText: 'x²',
  },
  saddle: {
    tex: 'x^2-y^2',
    text: 'x² − y²',
    f: (x, y) => x * x - y * y,
    fx: (x) => 2 * x,
    fy: (_x, y) => -2 * y,
    fxText: '2x',
    fyText: '−2y',
  },
  dist: {
    tex: '\\sqrt{x^2+y^2}',
    text: '√(x² + y²)',
    f: (x, y) => hyp(x, y),
    fx: (x, y) => (x === 0 && y === 0 ? NaN : x / hyp(x, y)),
    fy: (x, y) => (x === 0 && y === 0 ? NaN : y / hyp(x, y)),
    fxText: 'x/√(x² + y²)',
    fyText: 'y/√(x² + y²)',
  },
  mix: {
    tex: 'x^2-xy+y',
    text: 'x² − xy + y',
    f: (x, y) => x * x - x * y + y,
    fx: (x, y) => 2 * x - y,
    fy: (x) => 1 - x,
    fxText: '2x − y',
    fyText: '1 − x',
  },
};
export const CF_IDS = Object.keys(CF) as CfId[];
export const isCfId = (s: unknown): s is CfId => typeof s === 'string' && s in CF;

export interface CcPreset {
  /** r(t) in TeX */
  tex: string;
  /** the same in plain text */
  text: string;
  /** the Hebrew name of the curve */
  name: string;
  r: (t: number) => Vec2;
  /** r′(t), a stored closed form */
  dr: (t: number) => Vec2;
  /** r′(t) in plain text */
  drText: string;
  range: [number, number];
  t0: number;
  /** the seconds one play loop takes */
  seconds: number;
}

export const CC: Record<CcId, CcPreset> = {
  circle: {
    tex: '(\\cos t,\\ \\sin t)',
    text: '(cos t, sin t)',
    name: 'מעגל היחידה',
    r: (t) => [Math.cos(t), Math.sin(t)],
    dr: (t) => [-Math.sin(t), Math.cos(t)],
    drText: '(−sin t, cos t)',
    range: [0, 2 * Math.PI],
    t0: Math.PI / 4,
    seconds: 8,
  },
  power: {
    tex: '(t^2,\\ t^3)',
    text: '(t², t³)',
    name: 'עקום החזקות',
    r: (t) => [t * t, t * t * t],
    dr: (t) => [2 * t, 3 * t * t],
    drText: '(2t, 3t²)',
    range: [-1.3, 1.3],
    t0: 0.5,
    seconds: 8,
  },
  line: {
    tex: '(-2+2t,\\ 1+t)',
    text: '(−2 + 2t, 1 + t)',
    name: 'ישר דרך (−2, 1)',
    r: (t) => [-2 + 2 * t, 1 + t],
    dr: () => [2, 1],
    drText: '(2, 1)',
    range: [0, 2],
    t0: 0.5,
    seconds: 6,
  },
  ellipse: {
    tex: '(2\\cos t,\\ \\sin t)',
    text: '(2cos t, sin t)',
    name: 'אליפסה',
    r: (t) => [2 * Math.cos(t), Math.sin(t)],
    dr: (t) => [-2 * Math.sin(t), Math.cos(t)],
    drText: '(−2sin t, cos t)',
    range: [0, 2 * Math.PI],
    t0: Math.PI / 4,
    seconds: 8,
  },
};
export const CC_IDS = Object.keys(CC) as CcId[];
export const isCcId = (s: unknown): s is CcId => typeof s === 'string' && s in CC;

/** t clamped to the curve's range */
export const clampT = (c: CcId, t: number) => Math.max(CC[c].range[0], Math.min(CC[c].range[1], t));

/** φ(t) = f(r(t)) */
export function phi(fid: CfId, cid: CcId, t: number): number {
  const r = CC[cid].r(t);
  return CF[fid].f(r[0], r[1]);
}

export interface Chain {
  r: Vec2;
  dr: Vec2;
  fx: number;
  fy: number;
  /** f_x x′ and f_y y′ */
  p1: number;
  p2: number;
  /** φ′(t) = p1 + p2 (the chain rule), NaN when ∇f does not exist */
  sum: number;
  /** |∇f| */
  gradLen: number;
  /** false where ∇f does not exist (the rule does not apply) */
  defined: boolean;
}

/** The chain number at t: f_x x′, f_y y′ and their sum, from the stored closed forms. */
export function chain(fid: CfId, cid: CcId, t: number): Chain {
  const c = CC[cid];
  const r = c.r(t);
  const dr = c.dr(t);
  const fx = CF[fid].fx(r[0], r[1]);
  const fy = CF[fid].fy(r[0], r[1]);
  const defined = Number.isFinite(fx) && Number.isFinite(fy);
  const p1 = fx * dr[0];
  const p2 = fy * dr[1];
  return { r, dr, fx, fy, p1, p2, sum: p1 + p2, gradLen: Math.hypot(fx, fy), defined };
}

/** The angle in degrees (0…180) between ∇f and r′, or null when either is zero or undefined. */
export function angleGradVelocity(fid: CfId, cid: CcId, t: number): number | null {
  const ch = chain(fid, cid, t);
  const a = ch.gradLen;
  const b = Math.hypot(ch.dr[0], ch.dr[1]);
  if (!ch.defined || a < 1e-12 || b < 1e-12) return null;
  const c = Math.max(-1, Math.min(1, (ch.fx * ch.dr[0] + ch.fy * ch.dr[1]) / (a * b)));
  return (Math.acos(c) * 180) / Math.PI;
}

export interface Polar {
  fx: number;
  fy: number;
  fr: number;
  ftheta: number;
}

/** f_r and f_θ at (r, θ) (θ in radians) by the two formulas of the chain rule. */
export function polarRates(fid: CfId, r: number, theta: number): Polar {
  const x = r * Math.cos(theta);
  const y = r * Math.sin(theta);
  const fx = CF[fid].fx(x, y);
  const fy = CF[fid].fy(x, y);
  return {
    fx,
    fy,
    fr: fx * Math.cos(theta) + fy * Math.sin(theta),
    ftheta: -fx * r * Math.sin(theta) + fy * r * Math.cos(theta),
  };
}

/* ------------------------------------------------------------------ the dependency trees */

export interface TreeNode {
  id: string;
  /** the variable's name in plain text */
  text: string;
  /** layout: x in [0, 1] across the diagram, y = the layer (0 at the top) */
  x: number;
  layer: number;
}

export interface TreeEdge {
  from: string;
  to: string;
  /** the derivative of the upper variable by the lower one, plain text and TeX */
  text: string;
  tex: string;
}

export interface TreeTarget {
  /** the id (a node id; `theta` for θ) */
  id: string;
  /** the button's name */
  label: string;
  /** the left side of the formula: plain text and TeX */
  lhs: string;
  lhsTex: string;
}

export interface Tree {
  /** the situation in Hebrew words */
  text: string;
  /** the situation in plain text (select option) */
  option: string;
  top: string;
  nodes: TreeNode[];
  edges: TreeEdge[];
  targets: TreeTarget[];
}

const e = (from: string, to: string, num: string, den: string, d: 'd' | 'p', numTex = num, denTex = den): TreeEdge => ({
  from,
  to,
  text: `${d === 'd' ? 'd' : '∂'}${num}/${d === 'd' ? 'd' : '∂'}${den}`,
  tex: `\\frac{${d === 'd' ? 'd' : '\\partial '}${numTex}}{${d === 'd' ? 'd' : '\\partial '}${denTex}}`,
});

export const TR: Record<TrId, Tree> = {
  curve: {
    text: 'z = f(x, y) כאשר x ו-y תלויים ב-t',
    option: 'z = f(x, y), x = x(t), y = y(t)',
    top: 'z',
    nodes: [
      { id: 'z', text: 'z', x: 0.5, layer: 0 },
      { id: 'x', text: 'x', x: 0.25, layer: 1 },
      { id: 'y', text: 'y', x: 0.75, layer: 1 },
      { id: 't', text: 't', x: 0.5, layer: 2 },
    ],
    edges: [e('z', 'x', 'z', 'x', 'p'), e('z', 'y', 'z', 'y', 'p'), e('x', 't', 'x', 't', 'd'), e('y', 't', 'y', 't', 'd')],
    targets: [{ id: 't', label: 'לפי t', lhs: 'dz/dt', lhsTex: '\\frac{dz}{dt}' }],
  },
  thermo: {
    text: 'T = T(x, t) כאשר x = x(t): מד חום שנע',
    option: 'T = T(x, t), x = x(t)',
    top: 'T',
    nodes: [
      { id: 'T', text: 'T', x: 0.5, layer: 0 },
      { id: 'x', text: 'x', x: 0.15, layer: 1 },
      { id: 't', text: 't', x: 0.5, layer: 2 },
    ],
    edges: [e('T', 'x', 'T', 'x', 'p'), e('T', 't', 'T', 't', 'p'), e('x', 't', 'x', 't', 'd')],
    targets: [{ id: 't', label: 'לפי t', lhs: 'dT/dt', lhsTex: '\\frac{dT}{dt}' }],
  },
  polar: {
    text: 'f(x, y) כאשר x = r cos θ ו-y = r sin θ',
    option: 'f(x, y), x = r cos θ, y = r sin θ',
    top: 'f',
    nodes: [
      { id: 'f', text: 'f', x: 0.5, layer: 0 },
      { id: 'x', text: 'x', x: 0.25, layer: 1 },
      { id: 'y', text: 'y', x: 0.75, layer: 1 },
      { id: 'r', text: 'r', x: 0.25, layer: 2 },
      { id: 'theta', text: 'θ', x: 0.75, layer: 2 },
    ],
    edges: [
      e('f', 'x', 'f', 'x', 'p'),
      e('f', 'y', 'f', 'y', 'p'),
      e('x', 'r', 'x', 'r', 'p'),
      e('x', 'theta', 'x', 'θ', 'p', 'x', '\\theta'),
      e('y', 'r', 'y', 'r', 'p'),
      e('y', 'theta', 'y', 'θ', 'p', 'y', '\\theta'),
    ],
    targets: [
      { id: 'r', label: 'לפי r', lhs: '∂f/∂r', lhsTex: '\\frac{\\partial f}{\\partial r}' },
      { id: 'theta', label: 'לפי θ', lhs: '∂f/∂θ', lhsTex: '\\frac{\\partial f}{\\partial \\theta}' },
    ],
  },
  three: {
    text: 'w = f(x, y, z) כאשר x ו-y תלויים ב-s וב-t, ו-z תלוי ב-t',
    option: 'w = f(x, y, z), x(s, t), y(s, t), z(t)',
    top: 'w',
    nodes: [
      { id: 'w', text: 'w', x: 0.5, layer: 0 },
      { id: 'x', text: 'x', x: 0.2, layer: 1 },
      { id: 'y', text: 'y', x: 0.5, layer: 1 },
      { id: 'z', text: 'z', x: 0.8, layer: 1 },
      { id: 's', text: 's', x: 0.3, layer: 2 },
      { id: 't', text: 't', x: 0.7, layer: 2 },
    ],
    edges: [
      e('w', 'x', 'w', 'x', 'p'),
      e('w', 'y', 'w', 'y', 'p'),
      e('w', 'z', 'w', 'z', 'p'),
      e('x', 's', 'x', 's', 'p'),
      e('x', 't', 'x', 't', 'p'),
      e('y', 's', 'y', 's', 'p'),
      e('y', 't', 'y', 't', 'p'),
      e('z', 't', 'z', 't', 'd'),
    ],
    targets: [
      { id: 's', label: 'לפי s', lhs: '∂w/∂s', lhsTex: '\\frac{\\partial w}{\\partial s}' },
      { id: 't', label: 'לפי t', lhs: '∂w/∂t', lhsTex: '\\frac{\\partial w}{\\partial t}' },
    ],
  },
};
export const TR_IDS = Object.keys(TR) as TrId[];
export const isTrId = (s: unknown): s is TrId => typeof s === 'string' && s in TR;

/** a target id as the figure accepts it: `θ` is the same as `theta` */
export function targetId(tr: TrId, s: unknown): string | null {
  if (typeof s !== 'string') return null;
  const id = s === 'θ' ? 'theta' : s;
  return TR[tr].targets.some((t) => t.id === id) ? id : null;
}

/** Every path from the top variable to the target: each path is the list of edge indices, from the top down. */
export function pathsTo(tr: TrId, target: string): number[][] {
  const T = TR[tr];
  const out: number[][] = [];
  const walk = (node: string, acc: number[]) => {
    if (node === target) {
      out.push(acc);
      return;
    }
    T.edges.forEach((ed, i) => {
      if (ed.from === node) walk(ed.to, [...acc, i]);
    });
  };
  walk(T.top, []);
  return out;
}

export interface TreeFormula {
  /** the product of one path, plain text and TeX */
  terms: { text: string; tex: string }[];
  /** the whole formula, left side included */
  text: string;
  tex: string;
}

/** The chain-rule formula for the target: one product per path, summed. */
export function treeFormula(tr: TrId, target: string): TreeFormula {
  const T = TR[tr];
  const tg = T.targets.find((x) => x.id === target);
  if (!tg) return { terms: [], text: '', tex: '' };
  const terms = pathsTo(tr, target).map((p) => ({
    text: p.map((i) => T.edges[i].text).join(' · '),
    tex: p.map((i) => T.edges[i].tex).join(' \\cdot '),
  }));
  return {
    terms,
    text: `${tg.lhs} = ${terms.map((x) => x.text).join(' + ')}`,
    tex: `${tg.lhsTex} = ${terms.map((x) => x.tex).join(' + ')}`,
  };
}
