import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  FLOW_STEP,
  SING_R,
  VF,
  VF_IDS,
  arrowGrid,
  circleNearSingular,
  circulation,
  drawnArrow,
  field,
  flowAt,
  flowLine,
  flowLineOf,
  inWindow,
  levels,
  nearSingular,
  outflow,
  rk4Flow,
  wheelSense,
  type Pt,
  type VfId,
} from '~/math/vfields';

// Closed forms checked with sympy on 2026-11-30 (screens/tools/ch11_presets.py and screens/tools/ch11_vfields_check.py):
// every stored partial, div = P_x + Q_y, curl = Q_x − P_y, ∇φ = F for const, radial, saddle, source; each stored flow line
// satisfies r′ = F(r), r(0) = (x₀, y₀), and its stored velocity is d/dt of it; the wave's circulation on the circle of radius
// ρ about p is πρ²(cos p₁ − cos p₂)·2J₁(ρ)/ρ (sympy against the integral to 20 digits), 2J₁(ρ)/ρ = 1 − ρ²/8 + ρ⁴/192 − …;
// the vortex's circulation and the source's outflow are 2π around circles enclosing 0 and 0 around the others.

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
const TAU = 2 * Math.PI;
/** points of a preset's window on an (n + 1)² grid, minus those within SING_R + 0.05 of a singular point */
const windowPts = (id: VfId, n: number): Pt[] => {
  const w = VF[id].window;
  const out: Pt[] = [];
  for (const x of grid(w.x[0], w.x[1], n)) for (const y of grid(w.y[0], w.y[1], n)) if (!nearSingular(id, [x, y], SING_R + 0.05)) out.push([x, y]);
  return out;
};
const SEEDS: Pt[] = [
  [1, 0],
  [0.6, -1.3],
  [-2, 0.7],
  [1.5, 1.5],
];
/** 2J₁(ρ)/ρ by its power series Σ (−1)ᵏ (ρ/2)^{2k} / (k!(k+1)!) (exact to double precision for ρ ≤ 2 with 12 terms) */
const besselMean = (r: number) => {
  let s = 0;
  let term = 1;
  for (let k = 0; k < 12; k++) {
    s += term;
    term *= -((r / 2) ** 2) / ((k + 1) * (k + 2));
  }
  return s;
};

describe('exact identities: the stored partials, divergence, curl and potentials', () => {
  it('P_x, P_y, Q_x, Q_y against centralDiff on a grid of every window (off the singular points)', () => {
    const off: string[] = [];
    for (const id of VF_IDS) {
      const v = VF[id];
      for (const [x, y] of windowPts(id, 12)) {
        const checks: [string, number, number][] = [
          ['Px', centralDiff((u) => v.P.f(u, y), x), v.Px.f(x, y)],
          ['Py', centralDiff((u) => v.P.f(x, u), y), v.Py.f(x, y)],
          ['Qx', centralDiff((u) => v.Q.f(u, y), x), v.Qx.f(x, y)],
          ['Qy', centralDiff((u) => v.Q.f(x, u), y), v.Qy.f(x, y)],
        ];
        for (const [name, num, ex] of checks) if (!near(num, ex, 1e-6)) off.push(`${id} ${name} (${x}, ${y}): ${num} vs ${ex}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('div = P_x + Q_y and curl = Q_x − P_y from the stored partials, and the table of the brief', () => {
    const off: string[] = [];
    for (const id of VF_IDS) {
      const v = VF[id];
      for (const [x, y] of windowPts(id, 10)) {
        if (!near(v.div.f(x, y), v.Px.f(x, y) + v.Qy.f(x, y), 1e-12)) off.push(`${id} div (${x}, ${y})`);
        if (!near(v.curl.f(x, y), v.Qx.f(x, y) - v.Py.f(x, y), 1e-12)) off.push(`${id} curl (${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
    const table: [VfId, number, number][] = [
      ['const', 0, 0],
      ['radial', 2, 0],
      ['rotation', 0, 2],
      ['spiral', 2, 2],
      ['shear', 0, -1],
      ['saddle', 0, 0],
      ['vortex', 0, 0],
      ['source', 0, 0],
    ];
    for (const [id, d, cz] of table) {
      expect(VF[id].div.f(1.3, -0.7)).toBe(d);
      expect(VF[id].curl.f(1.3, -0.7)).toBe(cz);
    }
    expect(VF.wave.curl.f(0, Math.PI)).toBe(2);
  });

  it('∇φ = F at a grid of points for every preset with a potential, and none for the others', () => {
    const off: string[] = [];
    for (const id of VF_IDS) {
      const phi = VF[id].potential;
      if (!phi) continue;
      for (const [x, y] of windowPts(id, 12)) {
        const [P, Q] = field(id, x, y);
        if (!near(centralDiff((u) => phi.f(u, y), x), P, 1e-6) || !near(centralDiff((u) => phi.f(x, u), y), Q, 1e-6)) off.push(`${id} (${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
    expect(VF_IDS.filter((id) => VF[id].potential !== null)).toEqual(['const', 'radial', 'saddle', 'source']);
    // a field with a potential has curl 0 everywhere (mixed partials); the converse fails for the vortex (the hole)
    for (const id of VF_IDS) if (VF[id].potential) expect(windowPts(id, 6).every(([x, y]) => VF[id].curl.f(x, y) === 0)).toBe(true);
  });

  it('every tex string renders with KaTeX in strict mode', () => {
    const bad: string[] = [];
    for (const id of VF_IDS) {
      const v = VF[id];
      const all = [v.tex, v.P.tex, v.Q.tex, v.Px.tex, v.Py.tex, v.Qx.tex, v.Qy.tex, v.div.tex, v.curl.tex, v.potential?.tex ?? '0'];
      for (const s of all) {
        try {
          katex.renderToString(s, { throwOnError: true, strict: 'error' });
        } catch {
          bad.push(`${id}: ${s}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('the singular points: vortex and source at the origin, no arrow within SING_R of it', () => {
    expect(VF_IDS.filter((id) => VF[id].singular.length > 0)).toEqual(['vortex', 'source']);
    for (const id of ['vortex', 'source'] as const) {
      for (const n of [9, 11]) {
        const pts = arrowGrid(id, n);
        expect(pts.length).toBe(n * n - 1);
        expect(pts.every((q) => Math.hypot(q[0], q[1]) >= SING_R)).toBe(true);
      }
    }
    expect(arrowGrid('rotation', 11).length).toBe(121);
    expect(arrowGrid('rotation', 11).some((q) => q[0] === 0 && q[1] === 0)).toBe(true);
  });
});

describe('exact identities: flow lines', () => {
  it('each stored flow line passes through its seed and satisfies r′ = F(r) = the stored velocity (centralDiff)', () => {
    const off: string[] = [];
    for (const id of VF_IDS) {
      const v = VF[id];
      if (!v.flow || !v.dflow) continue;
      const flow = v.flow;
      const dflow = v.dflow;
      for (const [x0, y0] of SEEDS) {
        const r0 = flow(x0, y0, 0);
        if (r0[0] !== x0 || Math.abs(r0[1] - y0) > 1e-15) off.push(`${id} r(0) at (${x0}, ${y0})`);
        for (const t of grid(-1.5, 1.5, 12)) {
          const r = flow(x0, y0, t);
          const num: Pt = [centralDiff((u) => flow(x0, y0, u)[0], t), centralDiff((u) => flow(x0, y0, u)[1], t)];
          const d = dflow(x0, y0, t);
          const F = field(id, r[0], r[1]);
          for (let k = 0; k < 2; k++) {
            if (!near(num[k], d[k], 1e-6)) off.push(`${id} dflow (${x0}, ${y0}) t=${t}`);
            if (!near(d[k], F[k], 1e-12)) off.push(`${id} r′ ≠ F (${x0}, ${y0}) t=${t}`);
          }
        }
      }
    }
    expect(off).toEqual([]);
    expect(VF_IDS.filter((id) => VF[id].flow === null)).toEqual(['source', 'wave']);
  });

  it('the shapes: rotation and vortex keep |r|, saddle keeps xy, radial keeps the direction, spiral turns at 45° to the ray', () => {
    const off: string[] = [];
    for (const [x0, y0] of SEEDS) {
      const R0 = Math.hypot(x0, y0);
      for (const t of grid(-3, 3, 24)) {
        for (const id of ['rotation', 'vortex'] as const) {
          const r = VF[id].flow!(x0, y0, t);
          if (!near(Math.hypot(r[0], r[1]), R0, 1e-12)) off.push(`${id} radius t=${t}`);
        }
        const s = VF.saddle.flow!(x0, y0, t);
        if (!near(s[0] * s[1], x0 * y0, 1e-12)) off.push(`saddle xy t=${t}`);
        const q = VF.radial.flow!(x0, y0, t);
        if (Math.abs(q[0] * y0 - q[1] * x0) > 1e-9 * Math.exp(Math.abs(t))) off.push(`radial ray t=${t}`);
        const sp = VF.spiral.flow!(x0, y0, t);
        const vel = VF.spiral.dflow!(x0, y0, t);
        const cos = (sp[0] * vel[0] + sp[1] * vel[1]) / (Math.hypot(...sp) * Math.hypot(...vel));
        if (!near(cos, Math.SQRT1_2, 1e-12)) off.push(`spiral angle t=${t}`);
      }
      // the vortex goes once around in time 2πR₀²: angular speed 1/R₀²
      const back = VF.vortex.flow!(x0, y0, TAU * R0 * R0);
      if (Math.hypot(back[0] - x0, back[1] - y0) > 1e-12) off.push(`vortex period (${x0}, ${y0})`);
    }
    expect(off).toEqual([]);
  });

  it('flowLine of an exact preset samples the closed form, stops at the window edge, and flowAt clamps to its range', () => {
    const L = flowLine('radial', [1, 0], -4, 4);
    expect(L.exact).toBe(true);
    // forward: x = eᵗ leaves [−3, 3] just after t = ln 3 (the first point outside is kept)
    expect(L.tEnd).toBeGreaterThan(Math.log(3));
    expect(L.tEnd).toBeLessThan(Math.log(3) + 0.01);
    expect(inWindow('radial', [L.pts[L.pts.length - 2].x, L.pts[L.pts.length - 2].y])).toBe(true);
    expect(L.tStart).toBe(-4);
    const at = flowAt('radial', L, [1, 0], 10);
    expect(at.t).toBe(L.tEnd);
    expect(at.r[0]).toBeCloseTo(Math.exp(L.tEnd), 12);
    expect(flowAt('radial', L, [1, 0], 0.5).r[0]).toBeCloseTo(Math.exp(0.5), 12);
    // the seed sits at t = 0, the samples increase in t
    expect(L.pts.some((s) => s.t === 0 && s.x === 1 && s.y === 0)).toBe(true);
    expect(L.pts.every((s, i) => i === 0 || s.t > L.pts[i - 1].t)).toBe(true);
    // the default line of rotation is the full circle [−π, π]
    const C = flowLineOf('rotation', [1, 0]);
    expect([C.tStart, C.tEnd]).toEqual([-Math.PI, Math.PI]);
  });

  it('a seed within SING_R of a singular point gives the seed alone; a source line stops before it', () => {
    expect(flowLine('source', [0.1, 0.1], -2, 2).pts.length).toBe(1);
    const L = flowLineOf('source', [1, 0]);
    expect(L.exact).toBe(false);
    expect(L.pts.every((s) => Math.hypot(s.x, s.y) >= SING_R)).toBe(true);
    // backwards the source's flow r² = 1 + 2t reaches r = SING_R at t = (SING_R² − 1)/2
    expect(L.tStart).toBeGreaterThan((SING_R ** 2 - 1) / 2 - 2 * FLOW_STEP);
    expect(L.tStart).toBeLessThan((SING_R ** 2 - 1) / 2 + 2 * FLOW_STEP);
  });
});

describe('analytic limits: outflow / (πρ²) → ∇·F(p) and circulation / (πρ²) → curl_z(p)', () => {
  const P_WAVE: Pt[] = [
    [0.7, -0.4],
    [1.2, 2],
    [-2.5, 0.3],
  ];
  const RHOS = [0.8, 0.4, 0.2, 0.1, 0.05];

  it('spiral (a linear field): both quotients are exactly 2 at every ρ (Simpson is exact up to rounding)', () => {
    const off: string[] = [];
    for (const p of [[0, 0], [1, -2], [-1.5, 0.5]] as Pt[]) {
      for (const r of RHOS) {
        if (!near(outflow('spiral', p, r) / (Math.PI * r * r), 2, 1e-10)) off.push(`outflow ${p} ${r}`);
        if (!near(circulation('spiral', p, r) / (Math.PI * r * r), 2, 1e-10)) off.push(`circ ${p} ${r}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('wave: the outflow is 0 (div = 0); circulation/(πρ²) = curl(p)·2J₁(ρ)/ρ, so its error is −curl(p)ρ²/8 + O(ρ⁴)', () => {
    const off: string[] = [];
    for (const p of P_WAVE) {
      const curl = VF.wave.curl.f(p[0], p[1]);
      for (const r of RHOS) {
        const area = Math.PI * r * r;
        if (Math.abs(outflow('wave', p, r)) > 1e-12) off.push(`outflow ${p} ${r}`);
        const q = circulation('wave', p, r) / area;
        if (!near(q, curl * besselMean(r), 1e-10)) off.push(`closed form ${p} ${r}: ${q}`);
        // error ∝ ρ²: (q − curl)/ρ² is −curl/8 to within |curl|ρ²/192 (the next term of the series), plus rounding
        if (Math.abs((q - curl) / (r * r) + curl / 8) > (Math.abs(curl) * r * r) / 150 + 1e-9 / (r * r)) off.push(`rate ${p} ${r}`);
      }
      const e1 = circulation('wave', p, 0.1) / (Math.PI * 0.01) - curl;
      const e2 = circulation('wave', p, 0.05) / (Math.PI * 0.0025) - curl;
      if (!(e1 / e2 > 3.9 && e1 / e2 < 4.1)) off.push(`halving ρ divides the error by 4 at ${p}: ${e1 / e2}`);
    }
    expect(off).toEqual([]);
  });
});

describe('exact values: the hole at the origin', () => {
  const LOOPS: { p: Pt; r: number; enc: boolean }[] = [
    { p: [0, 0], r: 0.3, enc: true },
    { p: [0, 0], r: 1, enc: true },
    { p: [0, 0], r: 1.5, enc: true },
    { p: [0.5, 0.3], r: 1.2, enc: true },
    { p: [-0.6, 0.4], r: 1, enc: true },
    { p: [2, 0], r: 1, enc: false },
    { p: [-1.5, 1], r: 0.5, enc: false },
    { p: [1, 1], r: 0.5, enc: false },
    { p: [0, -2], r: 1.5, enc: false },
  ];

  it('the vortex: circulation 2π around every circle enclosing 0, 0 around the others; its outflow is 0', () => {
    const off: string[] = [];
    for (const { p, r, enc } of LOOPS) {
      expect(circleNearSingular('vortex', p, r)).toBe(false);
      const c = circulation('vortex', p, r);
      if (Math.abs(c - (enc ? TAU : 0)) > 1e-9) off.push(`circ ${p} ${r}: ${c}`);
      if (Math.abs(outflow('vortex', p, r)) > 1e-9) off.push(`outflow ${p} ${r}`);
    }
    expect(off).toEqual([]);
  });

  it('the source: outflow 2π around 0, 0 elsewhere; its circulation is 0', () => {
    const off: string[] = [];
    for (const { p, r, enc } of LOOPS) {
      const o = outflow('source', p, r);
      if (Math.abs(o - (enc ? TAU : 0)) > 1e-9) off.push(`outflow ${p} ${r}: ${o}`);
      if (Math.abs(circulation('source', p, r)) > 1e-9) off.push(`circ ${p} ${r}`);
    }
    expect(off).toEqual([]);
  });

  it('rotation: circulation 2πρ² (= curl·area) around every circle, the shear −πρ²', () => {
    const off: string[] = [];
    for (const { p, r } of LOOPS) {
      if (!near(circulation('rotation', p, r), TAU * r * r, 1e-10)) off.push(`rotation ${p} ${r}`);
      if (!near(circulation('shear', p, r), -Math.PI * r * r, 1e-10)) off.push(`shear ${p} ${r}`);
    }
    expect(off).toEqual([]);
  });

  it('a circle passing near the origin is flagged; the wheel sense follows the sign of the curl', () => {
    expect(circleNearSingular('vortex', [1, 0], 1)).toBe(true);
    expect(circleNearSingular('vortex', [1, 0], 0.5)).toBe(false);
    expect(circleNearSingular('rotation', [1, 0], 1)).toBe(false);
    expect([wheelSense(2), wheelSense(-1), wheelSense(0), wheelSense(1e-12)]).toEqual([1, -1, 0, 0]);
  });
});

describe('convergence: RK4 flow lines', () => {
  it('RK4 on rotation closes after 2π: |r(2π) − r(0)| < 1e-8 at h = 0.01, and the error falls like h⁴', () => {
    const p: Pt = [1.3, -0.4];
    const err = (h: number) => {
      const q = rk4Flow('rotation', p, TAU, h);
      return Math.hypot(q[0] - p[0], q[1] - p[1]);
    };
    expect(err(FLOW_STEP)).toBeLessThan(1e-8);
    const ratio = err(0.08) / err(0.04);
    expect(ratio).toBeGreaterThan(14);
    expect(ratio).toBeLessThan(18);
  });

  it('RK4 on the source follows r² = r₀² + 2t along the ray (a closed form the figure does not store)', () => {
    const off: string[] = [];
    for (const [x0, y0] of SEEDS) {
      const r0 = Math.hypot(x0, y0);
      for (const t of [0.5, 1, 2]) {
        const q = rk4Flow('source', [x0, y0], t);
        if (!near(Math.hypot(q[0], q[1]), Math.sqrt(r0 * r0 + 2 * t), 1e-9)) off.push(`r (${x0}, ${y0}) t=${t}`);
        if (Math.abs(q[0] * y0 - q[1] * x0) > 1e-9) off.push(`ray (${x0}, ${y0}) t=${t}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('RK4 on wave keeps cos x − cos y (the stream function: wave has div 0) along its flow lines', () => {
    const off: string[] = [];
    for (const p of SEEDS) {
      const L = flowLine('wave', p, -6, 6);
      const c0 = Math.cos(p[0]) - Math.cos(p[1]);
      for (const s of L.pts) if (Math.abs(Math.cos(s.x) - Math.cos(s.y) - c0) > 1e-8) off.push(`${p} t=${s.t}`);
    }
    expect(off).toEqual([]);
  });
});

describe('the drawing data', () => {
  it('arrows: the preset factor, or unit arrows of one length; no arrow is longer than a grid cell', () => {
    const off: string[] = [];
    for (const id of VF_IDS) {
      const w = VF[id].window;
      const cell = (w.x[1] - w.x[0]) / 11;
      for (const q of arrowGrid(id, 11)) {
        const a = drawnArrow(id, q, false);
        const F = field(id, q[0], q[1]);
        if (!near(a[0], VF[id].scale * F[0], 1e-15) || Math.hypot(...a) > cell) off.push(`${id} scaled ${q}`);
        const u = drawnArrow(id, q, true);
        if (Math.hypot(...F) > 1e-12 && !near(Math.hypot(...u), 0.42, 1e-12)) off.push(`${id} unit ${q}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('levels: the potential values k·step inside the window, none without a potential', () => {
    expect(levels('rotation')).toEqual([]);
    expect(levels('vortex')).toEqual([]);
    const s = levels('saddle');
    expect(s[0]).toBe(-4);
    expect(s[s.length - 1]).toBe(4);
    const src = levels('source');
    expect(src.every((v) => v >= Math.log(SING_R) && v <= Math.log(3 * Math.SQRT2))).toBe(true);
    expect(levels('radial')[0]).toBe(0);
  });
});
