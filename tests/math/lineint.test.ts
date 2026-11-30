import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  EX,
  LC,
  LC_IDS,
  LF,
  LF_IDS,
  LS,
  LS_IDS,
  SCALAR_PAIRS,
  WORK_PAIRS,
  angleFr,
  PATHS_WINDOW,
  arrowCell,
  arrowGrid,
  arrowScale,
  bezierPath,
  cumulative,
  encloses,
  exactFor,
  fieldAt,
  loop,
  minDistance,
  niceFloor,
  potentialDiff,
  reparametrise,
  reversedCurve,
  riemannPieces,
  riemannSum,
  runningWork,
  scalarIntegral,
  texText,
  throughSingular,
  work,
  workPieceIntegrand,
  type LcId,
  type LfId,
  type Pt,
} from '~/math/lineint';

// Every exact value of EX was computed with sympy on 2026-11-30 (screens/tools/ch11_lineint_gen.py, which also generates
// SCALAR_PAIRS and WORK_PAIRS): 2√5/3, (5√5 − 1)/12, √5/2 + ln(2 + √5)/4, 2, π, π, 1, ½, 0, 2, 2π, 2π, 0. The notes' second
// example (x², xy) on (cos t, 2 sin t), 0 ≤ t ≤ π/2, is 1; cons = ∇(x²y + y), so its work on the parabola is φ(1, 1) − φ(0, 0) = 2.

const relOff = (num: number, exact: number) => Math.abs(num - exact) / Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
/** a pair whose curve passes through the field's singular point has no line integral */
const defined = (f: LfId, c: LcId) => !throughSingular(f, c);

describe('exact identities: the table EX', () => {
  it('every EX value against Simpson with n = 2000 (an exact 0 is compared with an absolute bound 1e-10: the integrand is a smooth periodic or polynomial cancellation, Simpson leaves round-off only)', () => {
    const off: string[] = [];
    for (const e of EX) {
      const num = e.kind === 'ds' ? scalarIntegral(e.integrand as never, e.curve, 2000) : work(e.integrand as LfId, e.curve, false, 2000);
      const bad = e.value === 0 ? Math.abs(num) > 1e-10 : relOff(num, e.value) > 1e-9;
      if (bad) off.push(`${e.id}: ${num} vs ${e.value}`);
    }
    expect(off).toEqual([]);
  });

  it('the stored numbers match their tex (the irrational ones recomputed here)', () => {
    const v = (id: string) => EX.find((e) => e.id === id)?.value as number;
    expect(v('ds-parab-len')).toBeCloseTo(Math.sqrt(5) / 2 + Math.asinh(2) / 4, 14);
    expect(v('ds-seg-xy')).toBeCloseTo(1.4907119849998598, 14);
    expect(v('ds-parab-x')).toBeCloseTo(0.848361657291579, 14);
    expect(new Set(EX.map((e) => e.id)).size).toBe(EX.length);
  });

  it('exactFor: ds is unchanged by reversal, work changes sign; a pair outside EX gives null', () => {
    expect(exactFor('work', 'rotation', 'semicircle')).toMatchObject({ value: Math.PI, tex: '\\pi' });
    expect(exactFor('work', 'rotation', 'semicircle', true)).toMatchObject({ value: -Math.PI, tex: '-\\pi' });
    expect(exactFor('ds', 'y', 'semicircle', true)).toMatchObject({ value: 2, tex: '2' });
    expect(exactFor('work', 'source', 'circle', true)).toMatchObject({ value: 0, tex: '0' });
    expect(exactFor('work', 'saddle', 'circle')).toBeNull();
  });
});

describe('exact identities: the stored closed forms', () => {
  it('r′ of every curve piece against centralDiff of r', () => {
    const off: string[] = [];
    for (const id of LC_IDS) {
      for (const p of LC[id].pieces) {
        const [a, b] = p.range;
        for (const t of grid(a + 1e-3, b - 1e-3, 40)) {
          for (const k of [0, 1] as const) {
            const d = centralDiff((u) => p.r(u)[k], t);
            if (Math.abs(d - p.dr(t)[k]) > 1e-7) off.push(`${id} r'[${k}] at ${t}`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('P_y and Q_x against centralDiff; curlFree ⇔ P_y = Q_x; ∇φ = F where φ exists (grids avoiding the singular points)', () => {
    const off: string[] = [];
    const pts: Pt[] = [];
    for (const x of grid(-2.4, 2.4, 12)) for (const y of grid(-2.3, 2.3, 12)) if (Math.hypot(x, y) > 0.3) pts.push([x, y]);
    for (const id of LF_IDS) {
      const F = LF[id];
      let maxGap = 0;
      for (const [x, y] of pts) {
        const py = centralDiff((u) => F.P.f(x, u), y);
        const qx = centralDiff((u) => F.Q.f(u, y), x);
        if (relOff(py, F.Py.f(x, y)) > 1e-6) off.push(`${id} Py (${x}, ${y})`);
        if (relOff(qx, F.Qx.f(x, y)) > 1e-6) off.push(`${id} Qx (${x}, ${y})`);
        maxGap = Math.max(maxGap, Math.abs(F.Py.f(x, y) - F.Qx.f(x, y)));
        const phi = F.potential;
        if (phi) {
          const gx = centralDiff((u) => phi.f(u, y), x);
          const gy = centralDiff((u) => phi.f(x, u), y);
          if (relOff(gx, F.P.f(x, y)) > 1e-6 || relOff(gy, F.Q.f(x, y)) > 1e-6) off.push(`${id} grad phi (${x}, ${y})`);
        }
      }
      if (F.curlFree !== maxGap < 1e-12) off.push(`${id} curlFree ${F.curlFree} but max |P_y − Q_x| = ${maxGap}`);
    }
    expect(off).toEqual([]);
  });

  it('the sympy-generated integrands g(t) equal f(r(t))|r′(t)| and F(r(t))·r′(t) on every piece of every pair', () => {
    const off: string[] = [];
    for (const c of LC_IDS) {
      const C = LC[c];
      C.pieces.forEach((p, k) => {
        const ts = grid(p.range[0] + 1e-3, p.range[1] - 1e-3, 25);
        for (const f of LS_IDS) {
          const row = SCALAR_PAIRS[f][c];
          if (row.length !== C.pieces.length) off.push(`scalar ${f}/${c} pieces`);
          for (const t of ts) {
            const [x, y] = p.r(t);
            const want = LS[f].f(x, y) * Math.hypot(...p.dr(t));
            if (relOff(row[k].g(t), want) > 1e-12) off.push(`scalar ${f}/${c}#${k} at ${t}`);
          }
        }
        for (const id of LF_IDS) {
          const row = WORK_PAIRS[id][c];
          if (row.length !== C.pieces.length) off.push(`work ${id}/${c} pieces`);
          for (const t of ts) {
            const [x, y] = p.r(t);
            const [dx, dy] = p.dr(t);
            const [P, Q] = fieldAt(id, x, y);
            const want = P * dx + Q * dy;
            if (Math.abs(row[k].g(t) - want) > 1e-11 * Math.max(1, Math.abs(want))) off.push(`work ${id}/${c}#${k} at ${t}: ${row[k].g(t)} vs ${want}`);
          }
        }
      });
    }
    expect(off).toEqual([]);
  });

  it('the curves through the origin are exactly the ones on which vortex and source have no line integral', () => {
    const through = LC_IDS.filter((c) => throughSingular('vortex', c));
    expect(through).toEqual(['segment', 'parab', 'diagonal', 'corner']);
    expect(LC_IDS.filter((c) => throughSingular('source', c))).toEqual(through);
    expect(LC_IDS.filter((c) => throughSingular('cons', c))).toEqual([]);
    expect(minDistance('circle', [0, 0])).toBeCloseTo(1, 12);
  });
});

describe('exact identities: reversal, reparametrisation, path independence, the hole', () => {
  it('work(−C) = −work(C) and scalar(−C) = scalar(C) on every pair', () => {
    const off: string[] = [];
    for (const c of LC_IDS) {
      for (const id of LF_IDS) {
        if (!defined(id, c)) continue;
        const w = work(id, c, false, 800);
        const wr = work(id, c, true, 800);
        if (Math.abs(w + wr) > 1e-10 * Math.max(1, Math.abs(w))) off.push(`work ${id}/${c}: ${w} vs ${wr}`);
        if (Math.abs(work(id, reversedCurve(c), false, 800) - wr) > 1e-12 * Math.max(1, Math.abs(w))) off.push(`reversedCurve ${id}/${c}`);
      }
      for (const f of LS_IDS) {
        const s = scalarIntegral(f, c, 800);
        const sr = scalarIntegral(f, reversedCurve(c), 800);
        if (Math.abs(s - sr) > 1e-10 * Math.max(1, Math.abs(s))) off.push(`scalar ${f}/${c}: ${s} vs ${sr}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the reparametrisation t = a + (b − a)u², 0 ≤ u ≤ 1, gives the same values (every smooth curve, every pair)', () => {
    const off: string[] = [];
    for (const c of LC_IDS) {
      if (LC[c].pieces.length > 1) continue;
      const [a, b] = LC[c].range;
      const re = reparametrise(c, (u) => a + (b - a) * u * u, (u) => 2 * (b - a) * u, [0, 1]);
      for (const id of LF_IDS) {
        if (!defined(id, c)) continue;
        const w = work(id, c, false, 2000);
        const w2 = work(id, re, false, 2000);
        if (Math.abs(w - w2) > 1e-9 * Math.max(1, Math.abs(w))) off.push(`work ${id}/${c}: ${w} vs ${w2}`);
      }
      for (const f of LS_IDS) {
        const s = scalarIntegral(f, c, 2000);
        const s2 = scalarIntegral(f, re, 2000);
        if (Math.abs(s - s2) > 1e-9 * Math.max(1, Math.abs(s))) off.push(`scalar ${f}/${c}: ${s} vs ${s2}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('cons: the work along bezierPath(A, B, bulge) is φ(B) − φ(A) for every bulge (path independence)', () => {
    const off: string[] = [];
    const ends: [Pt, Pt][] = [
      [[-1.5, -1], [1.5, 1]],
      [[0, 0], [1, 1]],
      [[-2, 1.5], [0.5, -2]],
      [[1, -1], [-1, 2]],
    ];
    for (const [A, B] of ends) {
      const want = potentialDiff('cons', A, B) as number;
      for (const bulge of [-1.5, -0.8, -0.3, 0, 0.4, 0.6, 1.1, 1.5]) {
        const w = work('cons', bezierPath(A, B, bulge), false, 2000);
        if (relOff(w, want) > 1e-10) off.push(`${A}→${B} bulge ${bulge}: ${w} vs ${want}`);
      }
    }
    expect(off).toEqual([]);
    expect(potentialDiff('cons', [0, 0], [1, 1])).toBe(2);
    expect(potentialDiff('rotation', [0, 0], [1, 1])).toBeNull();
  });

  it('bezierPath: bulge 0 is the segment, the control point sits bulge·|AB| to the left of the chord', () => {
    const A: Pt = [-1, 0];
    const B: Pt = [1, 0];
    const seg = bezierPath(A, B, 0);
    expect(seg.r(0.25)).toEqual([-0.5, 0]);
    // the curve's farthest point from the chord (s = ½) is half the control point's offset: bulge·|AB|/2, on the left (y > 0)
    expect(bezierPath(A, B, 0.6).r(0.5)[1]).toBeCloseTo(0.6, 14);
    expect(bezierPath(A, B, -0.6).r(0.5)[1]).toBeCloseTo(-0.6, 14);
    expect(bezierPath(A, B, 1).r(1)).toEqual(B);
  });

  it('rotation and shear: the work depends on the path (the two paths differ by the bulge)', () => {
    const A: Pt = [-1.5, -1];
    const B: Pt = [1.5, 1];
    const w1 = work('rotation', bezierPath(A, B, 0), false, 400);
    const w2 = work('rotation', bezierPath(A, B, 0.6), false, 400);
    expect(Math.abs(w1 - w2)).toBeGreaterThan(1);
    // the segment through the origin is radial for rotation: F ⟂ r′, no work
    expect(Math.abs(w1)).toBeLessThan(1e-12);
    // W₂ − W₁ is the work around "the lobe A→B, then the chord back": that loop runs clockwise (the lobe is on the left of
    // A→B), and for rotation the work around a loop is 2·(the signed area), so W₂ − W₁ = −2·area. The lobe between a
    // quadratic Bézier and its chord is a parabolic segment: (2/3)·base·height = (2/3)·|AB|·(bulge·|AB|/2) = |AB|²·bulge/3.
    const L2 = 13;
    expect(w2 - w1).toBeCloseTo(-2 * ((L2 * 0.6) / 3), 9);
    // shear (y, 0): along the segment y = 2x/3 the work is ∫ (2x/3) dx over [−1.5, 1.5] = 0, along the lobe it is not
    expect(Math.abs(work('shear', bezierPath(A, B, 0), false, 400))).toBeLessThan(1e-12);
    expect(Math.abs(work('shear', bezierPath(A, B, 0.6), false, 400))).toBeGreaterThan(0.5);
  });

  it('vortex: the work once around a counter-clockwise circle is 2π when it encloses the origin, else 0', () => {
    const off: string[] = [];
    const loops: [Pt, number][] = [
      [[0, 0], 1],
      [[0, 0], 0.3],
      [[0.5, 0.2], 1],
      [[-1.2, 0.4], 2],
      [[2, 0], 1],
      [[1.5, 1.5], 1.2],
      [[-1, -1.8], 1.5],
    ];
    for (const [c, R] of loops) {
      const l = loop(c, R);
      if (minDistance(l, [0, 0]) < 0.1) continue;
      const want = encloses(l, [0, 0]) ? 2 * Math.PI : 0;
      const w = work('vortex', l, false, 4000);
      if (Math.abs(w - want) > 1e-8) off.push(`centre ${c} R ${R}: ${w} vs ${want}`);
    }
    expect(off).toEqual([]);
    expect(encloses(loop([0.5, 0.2], 1), [0, 0])).toBe(true);
    expect(encloses(loop([2, 0], 1), [0, 0])).toBe(false);
  });

  it('runningWork reaches the total at t = b, cumulative agrees with runningWork, both with reversal', () => {
    const off: string[] = [];
    for (const c of LC_IDS) {
      for (const id of LF_IDS) {
        if (!defined(id, c)) continue;
        for (const rev of [false, true]) {
          const [a, b] = LC[c].range;
          const W = work(id, c, rev, 1000);
          if (Math.abs(runningWork(id, c, b, rev, 1000) - W) > 1e-12 * Math.max(1, Math.abs(W))) off.push(`running end ${id}/${c} ${rev}`);
          if (Math.abs(runningWork(id, c, a, rev)) > 0) off.push(`running start ${id}/${c} ${rev}`);
          const cum = cumulative(rev ? reversedCurve(c) : c, workPieceIntegrand(id), 400);
          const mid = 200;
          const W2 = runningWork(id, c, cum.t[mid], rev, 1000);
          if (Math.abs(cum.v[mid] - W2) > 1e-8 * Math.max(1, Math.abs(W2))) off.push(`cumulative ${id}/${c} ${rev}: ${cum.v[mid]} vs ${W2}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('angleFr: F ⟂ r′ for source on the circle everywhere; the notes field at the start of the quarter-ellipse', () => {
    const off: string[] = [];
    for (const t of grid(0, 2 * Math.PI, 24)) if (Math.abs((angleFr('source', 'circle', t) as number) - 90) > 1e-9) off.push(`source ${t}`);
    expect(off).toEqual([]);
    expect(angleFr('notes', 'quarter-ellipse', 0)).toBeCloseTo(90, 9);
    expect(angleFr('rotation', 'semicircle', 1)).toBeCloseTo(0, 6);
    expect(angleFr('rotation', 'semicircle', 1, true)).toBeCloseTo(180, 6);
    expect(angleFr('shear', 'semicircle', 0)).toBeNull();
  });
});

describe('analytic limits: the Riemann sum of the definition', () => {
  it('Σ f(P_i)Δs_i → ∫_C f ds with error ∝ 1/n² (the error ratio between n and 2n is about 4)', () => {
    const off: string[] = [];
    const pairs: [Parameters<typeof riemannSum>[0], LcId][] = [
      ['xy', 'parab'],
      ['x2', 'circle'],
      ['y', 'parab'],
      ['one', 'parab'],
      ['x', 'quarter-ellipse'],
      ['xy', 'segment'],
    ];
    for (const [f, c] of pairs) {
      const I = scalarIntegral(f, c, 4000);
      for (const n of [16, 32, 64]) {
        const e1 = Math.abs(riemannSum(f, c, n) - I);
        const e2 = Math.abs(riemannSum(f, c, 2 * n) - I);
        const ratio = e1 / e2;
        if (!(ratio > 3.6 && ratio < 4.4)) off.push(`${f}/${c} n ${n}: ratio ${ratio}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('riemannPieces: n pieces in all, shared between the pieces of a piecewise curve, chords joined end to end', () => {
    for (const n of [2, 3, 7, 8, 64]) {
      const ps = riemannPieces('x', 'corner', n);
      expect(ps.length).toBe(n);
      for (let i = 1; i < ps.length; i++) expect(ps[i].a).toEqual(ps[i - 1].b);
    }
    // on the corner every chord lies on the curve: the sum of Δs is the length 2 for every n
    expect(riemannPieces('one', 'corner', 5).reduce((s, q) => s + q.ds, 0)).toBeCloseTo(2, 14);
  });
});

describe('the readouts\' plain text', () => {
  it('texText spells every stored pair formula without tex left over', () => {
    const off: string[] = [];
    const all: string[] = [];
    for (const f of LS_IDS) for (const c of LC_IDS) for (const q of SCALAR_PAIRS[f][c]) all.push(q.fr, q.speed, q.tex);
    for (const f of LF_IDS) for (const c of LC_IDS) for (const q of WORK_PAIRS[f][c]) all.push(q.P, q.Q, q.dx, q.dy, q.tex);
    for (const s of all) {
      const t = texText(s);
      if (/[\\{}^]|-/.test(t) || t === '') off.push(`${s} → ${t}`);
    }
    expect(off).toEqual([]);
  });

  it('texText on samples: fractions, roots, powers, unary and binary minus', () => {
    expect(texText('\\frac{1}{t^{2} + 1}')).toBe('1/(t² + 1)');
    expect(texText('- \\frac{1}{5 t}')).toBe('−1/(5t)');
    expect(texText('- \\frac{t - 1}{t^{2} - 2 t + 2}')).toBe('−(t − 1)/(t² − 2t + 2)');
    expect(texText('2 \\sqrt{5} t^{2}')).toBe('2√5 t²');
    expect(texText('t^{3} \\sqrt{4 t^{2} + 1}')).toBe('t³ √(4t² + 1)');
    expect(texText('\\frac{2 \\sin t}{3 \\sin^{2} t + 1}')).toBe('(2 sin t)/(3 sin² t + 1)');
    expect(texText('\\left(3 \\cos^{2} t - 1\\right) \\cos t')).toBe('(3 cos² t − 1) cos t');
    expect(texText('- 2 \\sin t \\cos t')).toBe('−2 sin t cos t');
    expect(texText('1 - t')).toBe('1 − t');
  });

  it('exactFor negates the text of a reversed work and brackets a sum', () => {
    expect(exactFor('work', 'rotation', 'semicircle', true)?.text).toBe('−π');
    expect(exactFor('work', 'shear', 'diagonal', true)?.text).toBe('−½');
  });
});

describe('drawing scales', () => {
  it('no drawn grid arrow is longer than 0.9 of a cell, on every curve window and the paths window (arrows within 0.25 of a singular point are not drawn)', () => {
    const off: string[] = [];
    const wins = [...LC_IDS.map((c) => [c, LC[c].window] as const), ['paths', PATHS_WINDOW] as const];
    for (const id of LF_IDS) {
      for (const [name, win] of wins) {
        const k = arrowScale(id, win);
        const cell = arrowCell(win);
        for (const q of arrowGrid(id, win, 9)) {
          const L = k * Math.hypot(...fieldAt(id, q[0], q[1]));
          if (L > 0.9 * cell + 1e-12) off.push(`${id} on ${name} at (${q[0].toFixed(2)}, ${q[1].toFixed(2)}): ${L} > 0.9·${cell}`);
          if (LF[id].singular.some((s) => Math.hypot(q[0] - s[0], q[1] - s[1]) < 0.25)) off.push(`${id} on ${name}: arrow inside the singular radius`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('niceFloor and arrowScale are round numbers that do not depend on anything but the preset and the window', () => {
    expect(niceFloor(0.123)).toBe(0.1);
    expect(niceFloor(0.27)).toBe(0.25);
    expect(niceFloor(7.9)).toBe(6);
    const s = arrowScale('rotation', LC.semicircle.window);
    expect(s).toBe(arrowScale('rotation', LC.semicircle.window));
    expect([1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].some((k) => Math.abs(s / 10 ** Math.floor(Math.log10(s)) - k) < 1e-9)).toBe(true);
  });
});
