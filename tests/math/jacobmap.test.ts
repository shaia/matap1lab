import katex from 'katex';
import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  FLAG,
  MAP_IDS,
  SPH_DET_TEX,
  SPH_JAC_TEX,
  SPH_VOLUME_TEX,
  MP,
  areaRatio,
  cellArea,
  cellImage,
  cellSignedArea,
  fixCell,
  gridImage,
  jac,
  jacDet,
  LIN_FILL,
  LIN_LADDER,
  SPH_LADDER,
  linDet,
  linHalfWidth,
  linSquare,
  linearCell,
  linMap,
  orientation,
  shoelace,
  sph,
  sphCell,
  sphCellEdges,
  sphDet,
  sphJac,
  sphVolume,
  sphViewRadius,
  thetaMax,
  type Lin,
  type MapId,
} from '~/math/jacobmap';
import { det, jacobian } from '~/math/multivar';

// Closed forms checked with sympy on 2026-11-30 (screens/tools/ch11_presets.py, screens/tools/ch11_jacobmap_check.py):
// det J of polar u, elliptic 6u, notes-uv −1/(2u), square 4(u² + v²), bend 1; spherical r² sin θ; the spherical cell's
// volume (r₁³ − r₀³)/3 (cos θ₀ − cos θ₁) Δφ; the notes' u = y/x, v = xy has ∂(u, v)/∂(x, y) = −2y/x = −2u; the exact
// area ratios of a square cell of side h at (a, b): polar a + h/2, square 4(a² + b²) + 4(a + b)h + 8h²/3, notes-uv
// ln(1 + h/a)/(2h).

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
const DEG = Math.PI / 180;

/** interior sample points of a map's uv-window */
const inner = (id: MapId, n = 8) => {
  const w = MP[id].uvWindow;
  const pad = (lo: number, hi: number) => [lo + 0.05 * (hi - lo), hi - 0.05 * (hi - lo)] as const;
  const [u0, u1] = pad(w.u[0], w.u[1]);
  const [v0, v1] = pad(w.v[0], w.v[1]);
  const out: [number, number][] = [];
  for (const u of grid(u0, u1, n)) for (const v of grid(v0, v1, n)) out.push([u, v]);
  return out;
};

describe('exact identities: the derivative matrix and the Jacobian', () => {
  it('the stored J entries against centralDiff of the map, on a grid of each window', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      const m = MP[id];
      for (const [u, v] of inner(id)) {
        const J = jac(id, u, v);
        const num = [
          [centralDiff((s) => m.map(s, v)[0], u), centralDiff((s) => m.map(u, s)[0], v)],
          [centralDiff((s) => m.map(s, v)[1], u), centralDiff((s) => m.map(u, s)[1], v)],
        ];
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (!near(num[i][j], J[i][j], 1e-6)) off.push(`${id} J${i}${j} (${u}, ${v})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored det equals the determinant of the stored entries (1.5) and of multivar.jacobian', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      for (const [u, v] of inner(id)) {
        const J = jac(id, u, v);
        const D = jacDet(id, u, v);
        if (!near(J[0][0] * J[1][1] - J[0][1] * J[1][0], D, 1e-12)) off.push(`${id} entries (${u}, ${v})`);
        const Jn = jacobian((q) => [...MP[id].map(q[0], q[1])], [u, v]);
        if (!near(det(Jn), D, 1e-6)) off.push(`${id} numeric (${u}, ${v})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the closed forms at chosen points: polar r, elliptic 6u, notes-uv −1/(2u), square 4(u² + v²), bend 1', () => {
    expect(jacDet('polar', 3, 1)).toBe(3);
    expect(jacDet('elliptic', 0.5, 2)).toBe(3);
    expect(jacDet('notes-uv', 2, 8)).toBe(-0.25);
    expect(jacDet('square', 1, 0.5)).toBe(5);
    expect(jacDet('bend', -1, 1.2)).toBe(1);
    expect(jac('polar', 2, 0)).toEqual([
      [1, -0],
      [0, 2],
    ]);
  });

  it('notes-uv composed with the notes map u = y/x, v = xy is the identity, and ∂(u, v)/∂(x, y) = −2u = 1/(∂(x, y)/∂(u, v))', () => {
    const off: string[] = [];
    for (const [u, v] of inner('notes-uv')) {
      const [x, y] = MP['notes-uv'].map(u, v);
      if (!near(y / x, u, 1e-12) || !near(x * y, v, 1e-12)) off.push(`compose (${u}, ${v})`);
      const back = det(jacobian((q) => [q[1] / q[0], q[0] * q[1]], [x, y]));
      if (!near(back, -2 * u, 1e-6)) off.push(`inverse jacobian (${u}, ${v})`);
      if (!near(back * jacDet('notes-uv', u, v), 1, 1e-6)) off.push(`reciprocal (${u}, ${v})`);
    }
    expect(off).toEqual([]);
  });

  it('every tex string renders with KaTeX in strict mode', () => {
    const bad: string[] = [];
    const all = [SPH_DET_TEX, SPH_JAC_TEX, SPH_VOLUME_TEX];
    for (const id of MAP_IDS) {
      const m = MP[id];
      all.push(m.tex, m.xu.tex, m.xv.tex, m.yu.tex, m.yv.tex, m.det.tex);
    }
    for (const s of all) {
      try {
        katex.renderToString(s, { throwOnError: true, strict: 'error' });
      } catch {
        bad.push(s);
      }
    }
    expect(bad).toEqual([]);
  });

  it('the image grid lines are the map applied to the uv lines', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      for (const g of gridImage(id, 12)) {
        g.uv.forEach((q, i) => {
          const [x, y] = MP[id].map(q[0], q[1]);
          if (x !== g.xy[i][0] || y !== g.xy[i][1]) off.push(`${id} ${g.along}=${g.at}`);
          if ((g.along === 'u' ? q[0] : q[1]) !== g.at) off.push(`${id} ${g.along}=${g.at} not constant`);
        });
      }
    }
    expect(off).toEqual([]);
  });

  it('every default cell lies inside its window and fixCell keeps a cell inside', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      const m = MP[id];
      const f = fixCell(id, m.cell0, m.d0);
      if (f.corner[0] !== m.cell0[0] || f.corner[1] !== m.cell0[1] || f.d !== m.d0) off.push(`${id} default moved`);
      for (const c of [
        [-9, -9],
        [9, 9],
        [m.uvWindow.u[1], m.uvWindow.v[0]],
      ] as const) {
        for (const d of [0.001, 0.3, 1, 5]) {
          const g = fixCell(id, c, d);
          if (g.d < 0.01 || g.d > 1) off.push(`${id} d ${d}`);
          if (g.corner[0] < m.uvWindow.u[0] || g.corner[0] + g.d > m.uvWindow.u[1] + 1e-12) off.push(`${id} u (${c}) ${d}`);
          if (g.corner[1] < m.uvWindow.v[0] || g.corner[1] + g.d > m.uvWindow.v[1] + 1e-12) off.push(`${id} v (${c}) ${d}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities: the linear map', () => {
  it('the image of the unit square has area |ad − bc| exactly, for every slider state (half steps in −3 … 3)', () => {
    const vals = grid(-3, 3, 12);
    const off: string[] = [];
    for (const a of vals)
      for (const b of vals)
        for (const c of vals)
          for (const d of vals) {
            const m: Lin = { a, b, c, d };
            if (shoelace(linSquare(m)) !== linDet(m)) off.push(`(${a}, ${b}, ${c}, ${d})`);
          }
    expect(off).toEqual([]);
  });

  it('the columns are the images of the basis vectors; orientation keep / flip / line / point', () => {
    const m: Lin = { a: 2, b: 1, c: 0.5, d: 1 };
    expect(linMap(m, [1, 0])).toEqual([2, 0.5]);
    expect(linMap(m, [0, 1])).toEqual([1, 1]);
    expect(linDet(m)).toBe(1.5);
    expect(orientation(m)).toBe('keep');
    expect(orientation({ a: 0, b: 1, c: 1, d: 0 })).toBe('flip');
    expect(orientation({ a: 1, b: 2, c: 0.5, d: 1 })).toBe('line');
    expect(orientation({ a: 0, b: 0, c: 0, d: 0 })).toBe('point');
  });

  it('the flag is not symmetric under the swap (u, v) ↦ (v, u): its mirror image is not a rotation of it', () => {
    const pts = FLAG[0];
    const swapped = pts.map((q) => [q[1], q[0]] as const);
    // a rotation keeps the turn direction at the corner of the L, a mirror reverses it
    const turn = (p: readonly (readonly [number, number])[]) => {
      const [a, b, c] = p;
      return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    };
    expect(Math.sign(turn(swapped))).toBe(-Math.sign(turn(pts)));
    const l1 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
    const l2 = Math.hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]);
    expect(l1).not.toBeCloseTo(l2, 3);
  });
});

describe('analytic limits: a small cell', () => {
  it('cellArea / (du dv) → |det J| at the corner with an error proportional to du (halving du halves it)', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      const m = MP[id];
      const corners = [m.cell0, [m.uvWindow.u[0] + 0.3 * (m.uvWindow.u[1] - m.uvWindow.u[0]), m.uvWindow.v[0] + 0.6 * (m.uvWindow.v[1] - m.uvWindow.v[0])] as const];
      for (const [u0, v0] of corners) {
        const D = Math.abs(jacDet(id, u0, v0));
        const err = (h: number) => Math.abs(areaRatio(id, u0, v0, h, h, 400) - D);
        if (id === 'bend') {
          // area is kept exactly and the polygon is exact for this map (its curved sides are translates)
          for (const h of [0.2, 0.05, 0.01]) if (err(h) > 1e-9) off.push(`${id} (${u0}, ${v0}) h=${h}: ${err(h)}`);
          continue;
        }
        const q = err(0.02) / err(0.01);
        if (!(q > 1.8 && q < 2.2)) off.push(`${id} (${u0}, ${v0}): error ratio ${q}`);
        if (!(err(0.01) < 0.05 * Math.max(1, D))) off.push(`${id} (${u0}, ${v0}): error ${err(0.01)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the polar cell: the probe agrees with the exact area (r₁² − r₀²)/2 · Δθ; ratio = r₀ + Δr/2', () => {
    const off: string[] = [];
    for (const r0 of [0.5, 1, 2, 2.5])
      for (const h of [0.5, 0.1, 0.02]) {
        const exact = ((r0 + h) ** 2 - r0 ** 2) / 2 * h;
        if (!near(cellArea('polar', r0, 1, h, h, 400), exact, 1e-5)) off.push(`r0=${r0} h=${h}`);
        if (!near(areaRatio('polar', r0, 1, h, h, 400), r0 + h / 2, 1e-5)) off.push(`ratio r0=${r0} h=${h}`);
      }
    expect(off).toEqual([]);
  });

  it('the sign of the image area is the sign of det J (notes-uv flips the cell, the others keep it)', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      const [u0, v0] = MP[id].cell0;
      if (Math.sign(cellSignedArea(id, u0, v0, 0.05, 0.05)) !== Math.sign(jacDet(id, u0, v0))) off.push(id);
    }
    expect(off).toEqual([]);
  });

  it('the linear-approximation parallelogram has area |det J| du dv and the image cell approaches it (distance ∝ du²)', () => {
    const off: string[] = [];
    for (const id of MAP_IDS) {
      const [u0, v0] = MP[id].cell0;
      for (const h of [0.2, 0.05]) {
        const par = linearCell(id, u0, v0, h, h);
        if (!near(Math.abs(shoelace(par)), Math.abs(jacDet(id, u0, v0)) * h * h, 1e-12)) off.push(`${id} area h=${h}`);
      }
      // the far corner of the image cell vs the parallelogram's: the distance shrinks like h² (ratio 4 per halving)
      const gap = (h: number) => {
        const img = cellImage(id, u0, v0, h, h, 4);
        const par = linearCell(id, u0, v0, h, h);
        return Math.hypot(img[8][0] - par[2][0], img[8][1] - par[2][1]);
      };
      const q = gap(0.02) / gap(0.01);
      if (!(q > 3.5 && q < 4.5)) off.push(`${id} gap ratio ${q}`);
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities and limits: spherical coordinates', () => {
  it('the stored 3 × 3 table against centralDiff, and its determinant (1.5) = r² sin θ', () => {
    const off: string[] = [];
    for (const r of [0.5, 1.3, 2, 3])
      for (const thd of [5, 30, 60, 90, 120, 175])
        for (const phd of [0, 30, 100, 250]) {
          const th = thd * DEG;
          const ph = phd * DEG;
          const J = sphJac(r, th, ph);
          for (let i = 0; i < 3; i++) {
            const col = [centralDiff((s) => sph(s, th, ph)[i], r), centralDiff((s) => sph(r, s, ph)[i], th), centralDiff((s) => sph(r, th, s)[i], ph)];
            for (let j = 0; j < 3; j++) if (!near(col[j], J[i][j], 1e-6)) off.push(`entry ${i}${j} at (${r}, ${thd}°, ${phd}°)`);
          }
          if (!near(det(J), sphDet(r, th), 1e-12)) off.push(`det at (${r}, ${thd}°, ${phd}°)`);
          const Jn = jacobian((q) => [...sph(q[0], q[1], q[2])], [r, th, ph]);
          if (!near(det(Jn), r * r * Math.sin(th), 1e-6)) off.push(`numeric det at (${r}, ${thd}°, ${phd}°)`);
        }
    expect(off).toEqual([]);
  });

  it('the exact cell volume: the whole ball is 4πR³/3, a hemisphere shell (2π/3)(R₁³ − R₀³)', () => {
    expect(sphVolume(0, 2, 0, Math.PI, 2 * Math.PI)).toBeCloseTo((4 * Math.PI * 8) / 3, 12);
    expect(sphVolume(1, 2, 0, Math.PI / 2, 2 * Math.PI)).toBeCloseTo((2 * Math.PI * 7) / 3, 12);
  });

  it('the default cell (r₀ = 2, θ₀ = 60°, Δ = 0.3): product 0.09353…, volume 0.11595…, ratio 0.80664… (sympy)', () => {
    const c = sphCell(2, 60 * DEG, 0.3);
    expect(c.edges[0]).toBe(0.3);
    expect(c.edges[1]).toBeCloseTo(0.6, 14);
    expect(c.edges[2]).toBeCloseTo(0.6 * Math.sin(60 * DEG), 14);
    expect(c.product).toBeCloseTo(0.0935307436087194, 13);
    expect(c.volume).toBeCloseTo(0.115950842716035, 13);
    expect(c.ratio).toBeCloseTo(0.806641344020047, 12);
  });

  it('product / volume → 1 as Δ → 0, with an error ∝ Δ, away from the poles', () => {
    const off: string[] = [];
    for (const r0 of [0.5, 2, 3])
      for (const thd of [20, 60, 90, 150]) {
        const err = (d: number) => Math.abs(sphCell(r0, thd * DEG, d).ratio - 1);
        const q = err(0.002) / err(0.001);
        if (!(q > 1.8 && q < 2.2)) off.push(`(${r0}, ${thd}°): ratio ${q}`);
      }
    expect(off).toEqual([]);
  });

  it('near a pole the cell thins: r sin θ Δφ is the shortest edge and the first-order product misses badly at Δ = 0.3', () => {
    const c = sphCell(2, 5 * DEG, 0.3);
    expect(c.edges[2]).toBeLessThan(0.06);
    expect(c.ratio).toBeLessThan(0.5);
  });

  it('the edges of the cell join at its corners, and the three corner edges have the stated lengths', () => {
    const r0 = 2;
    const th = 60 * DEG;
    const ph = 30 * DEG;
    const d = 0.3;
    const E = sphCellEdges(r0, th, ph, d, 400);
    expect(E).toHaveLength(12);
    const corner = sph(r0, th, ph);
    for (const k of [0, 1, 2]) expect(Math.hypot(E[k][0][0] - corner[0], E[k][0][1] - corner[1], E[k][0][2] - corner[2])).toBeLessThan(1e-12);
    const len = (run: readonly (readonly number[])[]) => run.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - run[i][0], q[1] - run[i][1], q[2] - run[i][2]), 0);
    const want = sphCell(r0, th, d).edges;
    for (const k of [0, 1, 2]) expect(near(len(E[k]), want[k], 1e-5)).toBe(true);
  });

  it('thetaMax keeps θ₀ + Δ within 180°', () => {
    const off: string[] = [];
    for (const d of grid(0.05, 0.5, 45)) if (thetaMax(d) + (d * 180) / Math.PI > 180 + 1e-9 || thetaMax(d) < 150) off.push(String(d));
    expect(off).toEqual([]);
    expect(thetaMax(0.05)).toBe(175);
  });

  it('the 3D view radius: the smallest rung that holds the cell and the axes, for every slider state', () => {
    const off: string[] = [];
    for (const r of grid(0.5, 3, 50))
      for (const d of grid(0.05, 0.5, 45)) {
        const R = sphViewRadius(r, d);
        const lower = SPH_LADDER.filter((x) => x < R);
        if ((r + d) * 1.12 > R + 1e-12 || 0.94 * R <= r + d) off.push(`fits (${r}, ${d})`);
        if (lower.some((x) => (r + d) * 1.12 <= x)) off.push(`not smallest (${r}, ${d})`);
      }
    expect(off).toEqual([]);
    expect(sphViewRadius(2, 0.3)).toBe(2.6);
  });
});

describe('exact identities: the zoom ladder of the linear image panel', () => {
  it('every slider state fits inside 85% of its rung, and no smaller rung would hold it', () => {
    const vals = grid(-3, 3, 12);
    const off: string[] = [];
    for (const a of vals)
      for (const b of vals)
        for (const c of vals)
          for (const d of vals) {
            const m: Lin = { a, b, c, d };
            const L = linHalfWidth(m);
            const ext = Math.max(1, ...linSquare(m).flatMap((q) => [Math.abs(q[0]), Math.abs(q[1])]));
            if (ext > LIN_FILL * L + 1e-12) off.push(`fits (${a}, ${b}, ${c}, ${d})`);
            if (LIN_LADDER.some((x) => x < L && ext <= LIN_FILL * x)) off.push(`smallest (${a}, ${b}, ${c}, ${d})`);
          }
    expect(off).toEqual([]);
  });

  it('the lesson states: the default (2, 1, 0.5, 1) on rung 4, (1, 1, 0, 1) on 2.5, (1, 0, 0, −1) on 1.5, (1, 2, 1, 2) on 4', () => {
    expect(linHalfWidth({ a: 2, b: 1, c: 0.5, d: 1 })).toBe(4);
    expect(linHalfWidth({ a: 1, b: 1, c: 0, d: 1 })).toBe(2.5);
    expect(linHalfWidth({ a: 1, b: 0, c: 0, d: -1 })).toBe(1.5);
    expect(linHalfWidth({ a: 1, b: 2, c: 1, d: 2 })).toBe(4);
  });
});
