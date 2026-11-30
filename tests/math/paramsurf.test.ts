import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  PS,
  PS_IDS,
  cellImage,
  crossOfTangents,
  curveForms,
  gridCurves,
  isDegenerate,
  normal,
  point,
  snapUV,
  tangentPlane,
  tangentPlaneTex,
  tangents,
  type PsId,
} from '~/math/paramsurf';
import { tex } from '~/lib/tex';
import type { Vec3 } from '~/math/vec';

// Closed forms checked with sympy on 2026-11-30 (screens/tools/ch11_presets.py and screens/tools/ch11_paramsurf_check.py):
// n = r_u × r_v and |n| for the seven surfaces, the exact values at each default point (P, r_u, r_v, n, |n|, d = n·P) and
// the implicit equations (residual 0).

const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
/** an 11 × 11 grid of the preset's rectangle (edges included) */
const gridOf = (id: PsId): [number, number][] => {
  const { uRange: [u0, u1], vRange: [v0, v1] } = PS[id];
  const out: [number, number][] = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) out.push([u0 + ((u1 - u0) * i) / 10, v0 + ((v1 - v0) * j) / 10]);
  return out;
};

describe('exact identities: tangent vectors, normal, the surface equation', () => {
  it('the stored r_u and r_v equal centralDiff of r, component by component, on a grid of every rectangle', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      const p = PS[id];
      for (const [u, v] of gridOf(id)) {
        const ru = p.ru(u, v);
        const rv = p.rv(u, v);
        for (let k = 0; k < 3; k++) {
          if (!near(centralDiff((s) => p.r(s, v)[k], u), ru[k], 1e-7)) off.push(`${id} r_u[${k}] at (${u}, ${v})`);
          if (!near(centralDiff((s) => p.r(u, s)[k], v), rv[k], 1e-7)) off.push(`${id} r_v[${k}] at (${u}, ${v})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored n is r_u × r_v, is perpendicular to both, and its length is the stored closed form |n|', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      const p = PS[id];
      for (const [u, v] of gridOf(id)) {
        const n = normal(id, u, v);
        const c = crossOfTangents(id, u, v);
        const { ru, rv } = tangents(id, u, v);
        const scale = Math.max(1, len(ru) * len(rv));
        for (let k = 0; k < 3; k++) if (Math.abs(n[k] - c[k]) > 1e-12 * scale) off.push(`${id} n[${k}] ≠ (r_u × r_v)[${k}] at (${u}, ${v})`);
        if (Math.abs(dot(n, ru)) > 1e-12 * scale * len(ru)) off.push(`${id} n·r_u at (${u}, ${v})`);
        if (Math.abs(dot(n, rv)) > 1e-12 * scale * len(rv)) off.push(`${id} n·r_v at (${u}, ${v})`);
        if (!near(len(n), p.nLen(u, v), 1e-12)) off.push(`${id} |n| at (${u}, ${v})`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every point r(u, v) satisfies the surface equation where one is given', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      const F = PS[id].implicitF;
      if (!F) continue;
      for (const [u, v] of gridOf(id)) if (Math.abs(F(...point(id, u, v))) > 1e-12) off.push(`${id} at (${u}, ${v})`);
    }
    expect(off).toEqual([]);
    expect(PS_IDS.filter((id) => PS[id].implicit === null)).toEqual(['helicoid', 'torus']);
  });

  it('orientation: the sphere and cylinder normals point outward (n·r > 0), the torus normal inward toward the core circle', () => {
    const off: string[] = [];
    for (const [u, v] of gridOf('sphere')) if (u > 0.1 && u < Math.PI - 0.1 && dot(normal('sphere', u, v), point('sphere', u, v)) <= 0) off.push(`sphere (${u}, ${v})`);
    for (const [u, v] of gridOf('cylinder')) if (dot(normal('cylinder', u, v), point('cylinder', u, v)) <= 0) off.push(`cylinder (${u}, ${v})`);
    for (const [u, v] of gridOf('torus')) {
      const P = point('torus', u, v);
      const core: Vec3 = [2 * Math.cos(v), 2 * Math.sin(v), 0];
      if (dot(normal('torus', u, v), [P[0] - core[0], P[1] - core[1], P[2] - core[2]]) >= 0) off.push(`torus (${u}, ${v})`);
    }
    expect(off).toEqual([]);
  });
});

describe('degenerate points: n = 0 where the parametrisation degenerates', () => {
  it('n = 0 at the sphere poles (every φ) and at the cone vertex (every v), and nowhere else on a grid', () => {
    const off: string[] = [];
    for (let j = 0; j <= 12; j++) {
      const v = (2 * Math.PI * j) / 12;
      for (const u of [0, Math.PI]) if (!isDegenerate('sphere', u, v) || len(normal('sphere', u, v)) > 1e-9) off.push(`sphere pole (${u}, ${v})`);
      if (!isDegenerate('cone', 0, v) || len(normal('cone', 0, v)) !== 0) off.push(`cone vertex v = ${v}`);
      if (PS.sphere.degenerateDist(0, v) !== 0 || PS.sphere.degenerateDist(Math.PI, v) !== 0 || PS.cone.degenerateDist(0, v) !== 0) off.push(`dist at v = ${v}`);
    }
    for (const id of PS_IDS) {
      for (const [u, v] of gridOf(id)) {
        const expected = (id === 'sphere' && (u === 0 || Math.abs(u - Math.PI) < 1e-12)) || (id === 'cone' && u === 0);
        if (isDegenerate(id, u, v) !== expected) off.push(`${id} (${u}, ${v}) degenerate ${!expected}`);
      }
    }
    expect(off).toEqual([]);
    // the whole edge θ = 0 goes to the north pole: the degeneration is the parametrisation's, the surface is smooth there
    for (const v of [0, 1, 2, 3]) expect(len([point('sphere', 0, v)[0], point('sphere', 0, v)[1], point('sphere', 0, v)[2] - 2])).toBe(0);
    expect(tangentPlane('sphere', 0, 1)).toBeNull();
    expect(tangentPlane('cone', 0, 1)).toBeNull();
  });
});

describe('exact values at the default points', () => {
  it('the stored exact values of P, r_u, r_v, n, |n| and d = n·P are the numbers the functions give at uv0', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      const p = PS[id];
      const [u, v] = p.uv0;
      const a = p.at0;
      if (a.uv[0].v !== u || a.uv[1].v !== v) off.push(`${id} uv`);
      const pairs: [string, readonly { v: number }[], Vec3][] = [
        ['r', a.r, p.r(u, v)],
        ['ru', a.ru, p.ru(u, v)],
        ['rv', a.rv, p.rv(u, v)],
        ['n', a.n, p.n(u, v)],
      ];
      for (const [name, e, x] of pairs) for (let k = 0; k < 3; k++) if (Math.abs(e[k].v - x[k]) > 1e-12) off.push(`${id} ${name}[${k}]`);
      if (Math.abs(a.nLen.v - p.nLen(u, v)) > 1e-12) off.push(`${id} |n|`);
      if (Math.abs(a.d.v - dot(p.n(u, v), p.r(u, v))) > 1e-12) off.push(`${id} d`);
    }
    expect(off).toEqual([]);
  });

  it('the tangent planes at the default points, exact', () => {
    const want: Record<PsId, string> = {
      plane: '-x-y+z=-2',
      graph: '-2x+y+z=-0.75',
      sphere: '\\frac{3\\sqrt{2}}{2}x+\\frac{3\\sqrt{2}}{2}y+\\sqrt{3}z=4\\sqrt{3}',
      cylinder: '\\sqrt{2}x+\\sqrt{2}y=4',
      cone: '-0.5x-\\frac{\\sqrt{3}}{2}y+z=0',
      helicoid: '\\frac{\\sqrt{2}}{2}x-\\frac{\\sqrt{2}}{2}y+0.5z=\\frac{\\pi}{8}',
      torus: '-1.25y-\\frac{5\\sqrt{3}}{4}z=-5',
    };
    for (const id of PS_IDS) expect(tangentPlaneTex(id, ...PS[id].uv0)).toBe(want[id]);
    expect(tangentPlane('sphere', ...PS.sphere.uv0)?.text).toBe('(3√2/2)x + (3√2/2)y + √3 z = 4√3');
    expect(tangentPlane('plane', ...PS.plane.uv0)?.exact).toBe(true);
  });

  it('away from uv0: the plane passes through P and is written "≈" only when 3 decimals rounded', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      for (const [u, v] of gridOf(id)) {
        const t = tangentPlane(id, u, v);
        if (!t) continue;
        const P = point(id, u, v);
        if (Math.abs(t.a * P[0] + t.b * P[1] + t.c * P[2] - t.d) > 1e-9 * Math.max(1, Math.abs(t.d))) off.push(`${id} (${u}, ${v})`);
        if (t.text.includes('≈') === t.exact) off.push(`${id} (${u}, ${v}) relation`);
      }
    }
    expect(off).toEqual([]);
    // the plane through r(1, 1) of the graph: n = (−2, 2, 1), P = (1, 1, 0): −2x + 2y + z = 0, all exact decimals
    expect(tangentPlane('graph', 1, 1)?.text).toBe('−2x + 2y + z = 0');
  });
});

describe('wireframe, cells, snapping and the tex strings', () => {
  it('grid curves lie on the surface and pass through their parameter lines', () => {
    const { uCurves, vCurves, us, vs } = gridCurves('sphere');
    expect(uCurves.length).toBe(PS.sphere.wire.nv + 1);
    expect(vCurves.length).toBe(PS.sphere.wire.nu + 1);
    const off: string[] = [];
    for (const c of [...uCurves, ...vCurves]) for (const q of c) if (Math.abs(len(q) - 2) > 1e-12) off.push(String(q));
    expect(off).toEqual([]);
    expect(uCurves[3][0]).toEqual(point('sphere', PS.sphere.uRange[0], vs[3]));
    expect(vCurves[2][5]).toEqual(point('sphere', us[2], PS.sphere.vRange[0] + (5 * (PS.sphere.vRange[1] - PS.sphere.vRange[0])) / 48));
    const cell = cellImage('torus', 1, 2, 0.5, 0.5);
    expect(cell[0]).toEqual(point('torus', 1, 2));
    expect(cell[cell.length - 1]).toEqual(point('torus', 1, 2));
  });

  it('snapUV snaps to 0.05 and clamps into the rectangle, so the edge π is reachable', () => {
    expect(snapUV('sphere', [3.14, 0.81])).toEqual([Math.PI, 0.8]);
    expect(snapUV('sphere', [-0.2, 7])).toEqual([0, 2 * Math.PI]);
    expect(snapUV('plane', [0.123, -0.177])).toEqual([0.1, -0.2]);
  });

  it('every stored tex string renders with KaTeX (strict)', () => {
    const off: string[] = [];
    for (const id of PS_IDS) {
      const p = PS[id];
      const c = curveForms(id);
      const texts = [p.tex, p.ruForm.tex, p.rvForm.tex, p.nForm.tex, p.nLenForm.tex, c.uCurve.tex, c.vCurve.tex, p.implicit?.tex ?? 'x', tangentPlaneTex(id, ...p.uv0) ?? 'x'];
      for (const e of [...p.at0.r, ...p.at0.ru, ...p.at0.rv, ...p.at0.n, p.at0.nLen, p.at0.d, ...p.at0.uv]) texts.push(e.tex);
      for (const t of texts) {
        try {
          tex(`$${t}$`, id);
        } catch (e) {
          off.push(`${id}: ${t}: ${(e as Error).message}`);
        }
      }
    }
    expect(off).toEqual([]);
    expect(PS.sphere.tex).toBe('\\vec r(\\theta,\\varphi)=(2\\sin \\theta\\cos \\varphi,\\ 2\\sin \\theta\\sin \\varphi,\\ 2\\cos \\theta)');
    expect(curveForms('sphere').uCurve.text).toBe('r(θ, φ₀) = (2 sin θ cos φ₀, 2 sin θ sin φ₀, 2 cos θ)');
    expect(curveForms('graph').vCurve.text).toBe('r(u₀, v) = (u₀, v, u₀² − v²)');
  });
});
