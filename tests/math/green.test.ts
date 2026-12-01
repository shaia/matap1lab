import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { simpson } from '~/math/multivar';
import { relativeError } from '~/math/vec';
import {
  AREA_FORMS,
  ELLIPSE_RUNNING,
  GF,
  GF_IDS,
  GR,
  GR_IDS,
  GX,
  areaRunning,
  arrowFactor,
  boundaryIntegral,
  cellCirculations,
  cellSum,
  curlDouble,
  curlSum,
  ellipseCurve,
  exactArea,
  gridPoints,
  regionCurve,
  stepContribution,
} from '~/math/green';

const TAU = 2 * Math.PI;
/** a comparison with a value that may be an exact 0: relative error, or an absolute 1e-10 against 0 (the integrands of the
 *  zero entries are odd in x on a region symmetric in x: Simpson's symmetric nodes cancel them up to rounding) */
const close = (a: number, b: number, rel: number) => (b === 0 ? Math.abs(a) < 1e-10 : relativeError(a, b) < rel);

describe('exact identities: the stored table GX (sympy) is both sides of Green', () => {
  it('every GX value = the boundary Simpson value = the 2D Simpson of the curl through the cell map with its Jacobian', () => {
    const off: string[] = [];
    for (const f of GF_IDS) {
      for (const r of GR_IDS) {
        const v = GX[f][r].value;
        const line = boundaryIntegral(f, r);
        const dbl = curlDouble(f, r);
        if (!close(line, v, 1e-9)) off.push(`${f}/${r} boundary ${line} vs ${GX[f][r].text} = ${v}`);
        if (!close(dbl, v, 1e-9)) off.push(`${f}/${r} double ${dbl} vs ${GX[f][r].text} = ${v}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the sum of the cells’ circulations = the boundary integral for every n (the interior edges cancel), to 1e-9', () => {
    const off: string[] = [];
    for (const f of GF_IDS) {
      for (const r of GR_IDS) {
        const line = boundaryIntegral(f, r);
        for (let n = 1; n <= 12; n++) {
          const sum = cellSum(cellCirculations(f, r, n));
          if (Math.abs(sum - line) > 1e-9 * Math.max(1, Math.abs(line))) off.push(`${f}/${r} n = ${n}: ${sum} vs ${line}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('each cell’s circulation of a constant-curl field is curl × the cell’s exact area (square, triangle: Simpson is exact on their polynomial edge integrands)', () => {
    const off: string[] = [];
    for (const f of ['rotation', 'shear'] as const) {
      const k = GF[f].curl.f(0, 0);
      for (const r of ['square', 'triangle'] as const) {
        for (const c of cellCirculations(f, r, 5)) {
          if (Math.abs(c.circulation - k * c.area) > 1e-12) off.push(`${f}/${r} (${c.i}, ${c.j}): ${c.circulation} vs ${k * c.area}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('convergence: a curved cell’s circulation (disk, ellipse: a trigonometric integrand on part of a period)', () => {
  it('for a constant curl it tends to curl × the cell’s exact area as the Simpson panels double (O(h⁴))', () => {
    const off: string[] = [];
    for (const f of ['rotation', 'shear'] as const) {
      const k = GF[f].curl.f(0, 0);
      for (const r of ['disk', 'ellipse'] as const) {
        const c16 = cellCirculations(f, r, 5, 16);
        const c64 = cellCirculations(f, r, 5, 64);
        for (let q = 0; q < c16.length; q++) {
          const want = k * c16[q].area;
          const e16 = Math.abs(c16[q].circulation - want);
          const e64 = Math.abs(c64[q].circulation - want);
          // 4 doublings of nothing: 16 → 64 panels is two doublings, the error falls by about 16² = 256; ask for 50
          if (e16 > 1e-13 && e64 > e16 / 50) off.push(`${f}/${r} cell ${q}: ${e64} after ${e16}`);
          // Simpson's error bound on each of the two arcs: (b − a) h⁴ max|g⁗| / 180, with b − a = 1/5, h = (1/5)/64 and
          // g(t) at most 2·2π s² sin²(2πt) or cos² (ellipse; the disk has half), s ≤ 1: |g⁗| ≤ 2·2π·(4π)⁴/2
          const h = 0.2 / 64;
          const bound = 2 * ((0.2 * h ** 4 * (2 * TAU * (4 * Math.PI) ** 4) / 2) / 180);
          if (e64 > bound) off.push(`${f}/${r} cell ${q} at 64 panels: ${e64} > the Simpson bound ${bound}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the three area forms at the end of C equal the area (every region; the ellipse for a, b on a grid)', () => {
    const off: string[] = [];
    for (const r of GR_IDS) {
      const C = GR[r].curve;
      for (const form of AREA_FORMS) {
        const A = areaRunning(r, form, C.range[1]);
        if (relativeError(A, GR[r].area.value) > 1e-9) off.push(`${r}/${form}: ${A} vs ${GR[r].area.text}`);
      }
    }
    for (let a = 0.5; a <= 3 + 1e-9; a += 0.5) {
      for (let b = 0.5; b <= 3 + 1e-9; b += 0.5) {
        const ex = exactArea('ellipse', [a, b]);
        if (relativeError(ex.value, Math.PI * a * b) > 1e-15) off.push(`exactArea ${a}, ${b}`);
        for (const form of AREA_FORMS) {
          const A = areaRunning('ellipse', form, TAU, [a, b]);
          if (relativeError(A, Math.PI * a * b) > 1e-9) off.push(`ellipse ${a}, ${b} / ${form}: ${A}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the running area integrals on the ellipse match the stored closed forms (sympy) along C', () => {
    const off: string[] = [];
    for (const [a, b] of [
      [2, 1],
      [3, 2],
      [0.5, 2.5],
    ] as const) {
      for (let k = 0; k <= 40; k++) {
        const t = (TAU * k) / 40;
        for (const form of AREA_FORMS) {
          const num = areaRunning('ellipse', form, t, [a, b]);
          const ex = ELLIPSE_RUNNING[form].f(a, b, t);
          if (Math.abs(num - ex) > 1e-9 * Math.max(1, Math.abs(ex))) off.push(`${a}, ${b}, t = ${t}, ${form}: ${num} vs ${ex}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the exact area text: πab with the product of a and b', () => {
    expect(exactArea('ellipse', [2, 1]).text).toBe('2π');
    expect(exactArea('ellipse', [1, 1]).text).toBe('π');
    expect(exactArea('ellipse', [2.5, 1.5]).text).toBe('3.75π');
    expect(exactArea('square').text).toBe('1');
    expect(exactArea('ellipse').value).toBe(GR.ellipse.area.value);
  });

  it('a straight step’s contribution is the form’s exact integral along it', () => {
    const off: string[] = [];
    const pts: [number, number][] = [
      [0, 0],
      [1, 2],
      [-1.5, 0.5],
      [2, -1],
    ];
    for (const A of pts) {
      for (const B of pts) {
        const seg = (u: number) => [A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1])] as const;
        const dx = B[0] - A[0];
        const dy = B[1] - A[1];
        const g = { xdy: (u: number) => seg(u)[0] * dy, ydx: (u: number) => -seg(u)[1] * dx, half: (u: number) => 0.5 * (seg(u)[0] * dy - seg(u)[1] * dx) };
        for (const form of AREA_FORMS) {
          const v = simpson(g[form], 0, 1, 2);
          if (Math.abs(stepContribution(form, A, B) - v) > 1e-14) off.push(`${form} ${A} → ${B}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities: the stored closed forms', () => {
  it('the field partials and curl: P_y, Q_x match difference quotients, curl = Q_x − P_y', () => {
    const off: string[] = [];
    for (const f of GF_IDS) {
      const F = GF[f];
      for (let i = -3; i <= 3; i++) {
        for (let j = -3; j <= 3; j++) {
          const x = 0.37 * i + 0.11;
          const y = 0.41 * j - 0.07;
          const Py = centralDiff((v) => F.P.f(x, v), y);
          const Qx = centralDiff((v) => F.Q.f(v, y), x);
          if (Math.abs(Py - F.Py.f(x, y)) > 1e-7) off.push(`${f} P_y at ${x}, ${y}`);
          if (Math.abs(Qx - F.Qx.f(x, y)) > 1e-7) off.push(`${f} Q_x at ${x}, ${y}`);
          if (Math.abs(F.curl.f(x, y) - (F.Qx.f(x, y) - F.Py.f(x, y))) > 1e-12) off.push(`${f} curl at ${x}, ${y}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the boundary pieces: r′ is the derivative of r, the pieces join, C is closed and counter-clockwise', () => {
    const off: string[] = [];
    const curves = [...GR_IDS.map((r) => [r, GR[r].curve] as const), ['ellipse 3, 0.5', ellipseCurve(3, 0.5)] as const];
    for (const [name, C] of curves) {
      for (const p of C.pieces) {
        for (let k = 1; k < 20; k++) {
          const t = p.range[0] + ((p.range[1] - p.range[0]) * k) / 20;
          const d = p.dr(t);
          const nx = centralDiff((u) => p.r(u)[0], t);
          const ny = centralDiff((u) => p.r(u)[1], t);
          if (Math.abs(d[0] - nx) > 1e-7 || Math.abs(d[1] - ny) > 1e-7) off.push(`${name} r′ at ${t}`);
        }
      }
      for (let k = 1; k < C.pieces.length; k++) {
        const a = C.pieces[k - 1];
        const b = C.pieces[k];
        if (a.range[1] !== b.range[0]) off.push(`${name} ranges ${k}`);
        const qa = a.r(a.range[1]);
        const qb = b.r(b.range[0]);
        if (Math.hypot(qa[0] - qb[0], qa[1] - qb[1]) > 1e-12) off.push(`${name} join ${k}`);
      }
      const s = C.r(C.range[0]);
      const e = C.r(C.range[1]);
      if (Math.hypot(s[0] - e[0], s[1] - e[1]) > 1e-12) off.push(`${name} not closed`);
      // the shoelace sum of a fine polygon on C is positive (counter-clockwise)
      let A = 0;
      let prev = s;
      for (let k = 1; k <= 400; k++) {
        const q = C.r(C.range[0] + ((C.range[1] - C.range[0]) * k) / 400);
        A += prev[0] * q[1] - q[0] * prev[1];
        prev = q;
      }
      if (!(A > 0)) off.push(`${name} not counter-clockwise`);
    }
    expect(off).toEqual([]);
  });

  it('the cell map: its partials, J = det(m_s, m_t) > 0 inside, the exact cell areas, and the edges of [0, 1]²', () => {
    const off: string[] = [];
    for (const r of GR_IDS) {
      const g = GR[r];
      for (let i = 0; i <= 8; i++) {
        for (let j = 0; j <= 8; j++) {
          const s = 0.05 + (0.9 * i) / 8;
          const t = 0.05 + (0.9 * j) / 8;
          const ms = g.cellDs(s, t);
          const mt = g.cellDt(s, t);
          const ns = [centralDiff((u) => g.cellMap(u, t)[0], s), centralDiff((u) => g.cellMap(u, t)[1], s)];
          const nt = [centralDiff((u) => g.cellMap(s, u)[0], t), centralDiff((u) => g.cellMap(s, u)[1], t)];
          if (Math.hypot(ms[0] - ns[0], ms[1] - ns[1]) > 1e-7) off.push(`${r} m_s at ${s}, ${t}`);
          if (Math.hypot(mt[0] - nt[0], mt[1] - nt[1]) > 1e-7) off.push(`${r} m_t at ${s}, ${t}`);
          const J = ms[0] * mt[1] - mt[0] * ms[1];
          if (relativeError(J, g.jac(s)) > 1e-12 || !(J > 0)) off.push(`${r} J at ${s}, ${t}: ${J} vs ${g.jac(s)}`);
        }
      }
      // the cells' exact areas = ∫∫ J over the cell, and they add up to the area
      let tot = 0;
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) {
          const A = g.cellArea(i / 5, (i + 1) / 5, j / 5, (j + 1) / 5);
          const num = (1 / 5) * simpson((s) => g.jac(s), i / 5, (i + 1) / 5, 2);
          if (relativeError(A, num) > 1e-12) off.push(`${r} cell area ${i}, ${j}`);
          tot += A;
        }
      }
      if (relativeError(tot, g.area.value) > 1e-12) off.push(`${r} total area ${tot}`);
      // the edges: s = 1 lies on C; 'point' edges collapse; 'seam' edges t = 0 and t = 1 coincide
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        const q = g.cellMap(1, u);
        let best = Infinity;
        for (const p of g.curve.pieces) {
          for (let m = 0; m <= 400; m++) {
            const w = p.r(p.range[0] + ((p.range[1] - p.range[0]) * m) / 400);
            best = Math.min(best, Math.hypot(w[0] - q[0], w[1] - q[1]));
          }
        }
        if (best > 0.02) off.push(`${r} m(1, ${u}) is not on C`);
        if (g.edges.s0 === 'point') {
          const z = g.cellMap(0, u);
          const z0 = g.cellMap(0, 0);
          if (Math.hypot(z[0] - z0[0], z[1] - z0[1]) > 1e-15) off.push(`${r} s = 0 is not a point`);
        }
        if (g.edges.t0 === 'seam') {
          const a = g.cellMap(u, 0);
          const b = g.cellMap(u, 1);
          if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-12) off.push(`${r} the seam at s = ${u}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('regionCurve gives the ellipse its own a, b and the other regions their stored C', () => {
    expect(regionCurve('ellipse', [3, 2]).r(0)).toEqual([3, 0]);
    expect(regionCurve('square', [3, 2])).toBe(GR.square.curve);
    expect(regionCurve('ellipse')).toBe(GR.ellipse.curve);
  });
});

describe('convergence: Σ curl(cell centre) × cell area → ∬_D curl dA', () => {
  it('the error falls as n grows (O(1/n²)) and is small at n = 64; exact for a constant curl', () => {
    const off: string[] = [];
    for (const f of GF_IDS) {
      for (const r of GR_IDS) {
        const v = GX[f][r].value;
        const err = [4, 8, 16, 32, 64].map((n) => Math.abs(curlSum(f, r, n) - v));
        const scale = Math.max(1, Math.abs(v));
        if (f === 'rotation' || f === 'shear') {
          if (err.some((e) => e > 1e-12 * scale)) off.push(`${f}/${r} constant curl: ${err}`);
          continue;
        }
        for (let k = 1; k < err.length; k++) {
          // halving the cells cuts the error by about 4; allow 3 (and an error already at rounding level)
          if (err[k - 1] > 1e-12 * scale && err[k] > err[k - 1] / 3) off.push(`${f}/${r} n = ${4 * 2 ** k}: ${err[k]} after ${err[k - 1]}`);
        }
        if (err[err.length - 1] > 2e-3 * scale) off.push(`${f}/${r} n = 64: ${err[err.length - 1]}`);
      }
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities: the drawing scale', () => {
  it('no drawn field arrow is longer than 0.9 of a grid cell, and the factor is a round number', () => {
    const off: string[] = [];
    for (const f of GF_IDS) {
      for (const r of GR_IDS) {
        const g = GR[r];
        const k = arrowFactor(f, g.window, g.box, 9);
        const cell = Math.min(g.window.x[1] - g.window.x[0], g.window.y[1] - g.window.y[0]) / 9;
        const pts = gridPoints(g.window, g.box, 9);
        if (pts.length === 0) off.push(`${f}/${r}: no arrows`);
        for (const q of pts) if (k * Math.hypot(GF[f].P.f(q[0], q[1]), GF[f].Q.f(q[0], q[1])) > 0.9 * cell + 1e-12) off.push(`${f}/${r} at ${q}`);
        const m = k / 10 ** Math.floor(Math.log10(k));
        if (![1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].some((v) => Math.abs(m - v) < 1e-9)) off.push(`${f}/${r} factor ${k}`);
      }
    }
    expect(off).toEqual([]);
  });
});
