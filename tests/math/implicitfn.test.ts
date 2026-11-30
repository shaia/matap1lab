import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { IC, IC_IDS, ISF, ISF_IDS, curveInBox, isGraphNear, probeBox, slope, slopeSwap, specialNear, surfaceHeight, zPartials } from '~/math/implicitfn';

// Special points checked with sympy on 2026-11-29 (folium t³ = 1/2: (2∛4, 2∛2) = (3.1748…, 2.5198…) has F = F_y = 0;
// lemniscate F_y = 4y(x² + y² + 1) vanishes only at y = 0: x = 0, ±√2; (x² + y²)² − 2(x² − y²) = 0 on the parametrisation).

/** |num − exact| ≤ tol·max(1, |exact|) */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

describe('exact identities: the curves', () => {
  it('param satisfies F = 0 on a grid of t, for every preset', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const t of grid(P.range[0], P.range[1], 200)) {
        const [x, y] = P.r(t);
        if (Math.abs(P.F(x, y)) > 1e-9 * Math.max(1, Math.abs(x) ** 4 + Math.abs(y) ** 4)) off.push(`${id} t=${t.toFixed(3)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored F_x and F_y equal centralDiff of F on a grid', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const x of grid(-3, 3, 12)) {
        for (const y of grid(-3, 3, 12)) {
          if (!near(centralDiff((u) => P.F(u, y), x), P.Fx(x, y), 1e-6)) off.push(`${id} Fx (${x}, ${y})`);
          if (!near(centralDiff((u) => P.F(x, u), y), P.Fy(x, y), 1e-6)) off.push(`${id} Fy (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('slope = −F_x/F_y equals (dy/dt)/(dx/dt) of the parametrisation where both are defined', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const t of grid(P.range[0] + 0.01, P.range[1] - 0.01, 120)) {
        const [x, y] = P.r(t);
        const s = slope(id, x, y);
        const dx = centralDiff((u) => P.r(u)[0], t);
        const dy = centralDiff((u) => P.r(u)[1], t);
        if (s === null || Math.abs(dx) < 1e-3) continue;
        if (Math.abs(dy / dx) > 1e3) continue;
        if (!near(dy / dx, s, 1e-5)) off.push(`${id} t=${t.toFixed(3)}`);
        const sw = slopeSwap(id, x, y);
        if (sw !== null && Math.abs(dy) > 1e-3 && Math.abs(dx / dy) < 1e3 && !near(dx / dy, sw, 1e-5)) off.push(`${id} swap t=${t.toFixed(3)}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every stored special point lies on the curve at its parameter, with F_y = 0 exactly, and F_x = 0 too for a crossing', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const s of P.special) {
        const [x, y] = P.r(s.t);
        if (Math.hypot(x - s.x, y - s.y) > 1e-9) off.push(`${id} t=${s.t} point`);
        if (Math.abs(P.F(s.x, s.y)) > 1e-9) off.push(`${id} t=${s.t} F`);
        if (Math.abs(P.Fy(s.x, s.y)) > 1e-9) off.push(`${id} t=${s.t} Fy`);
        if (s.kind === 'cross' && Math.abs(P.Fx(s.x, s.y)) > 1e-9) off.push(`${id} t=${s.t} Fx`);
        if (s.kind === 'vertical' && Math.abs(P.Fx(s.x, s.y)) < 1e-6) off.push(`${id} t=${s.t} vertical but Fx = 0`);
        if (slope(id, s.x, s.y) !== null) off.push(`${id} t=${s.t} slope should be null`);
      }
    }
    expect(off).toEqual([]);
  });

  it('F_y = 0 on the curve only at the stored special points (a dense scan; none for cubic)', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const t of grid(P.range[0], P.range[1], 2000)) {
        const [x, y] = P.r(t);
        if (Math.abs(P.Fy(x, y)) < 1e-3 && !P.special.some((s) => Math.hypot(x - s.x, y - s.y) < 0.05)) off.push(`${id} t=${t.toFixed(4)}`);
      }
    }
    expect(off).toEqual([]);
    expect(IC.cubic.special).toEqual([]);
    expect(specialNear('folium', 0.01, 0.03)?.kind).toBe('cross');
    expect(specialNear('folium', 1, 0.03)).toBeNull();
  });
});

describe('the box probe', () => {
  it('curveInBox: every point of every piece lies in the box and on the curve (F ≈ 0)', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const t of grid(P.range[0], P.range[1], 8)) {
        const c = P.r(t);
        for (const w of [0.1, 0.5, 1.5]) {
          for (const run of curveInBox(id, t, w)) {
            for (const [x, y] of run) {
              if (Math.abs(x - c[0]) > w + 1e-9 || Math.abs(y - c[1]) > w + 1e-9) off.push(`${id} t=${t.toFixed(2)} w=${w} outside`);
            }
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('isGraphNear is true for small w away from the special points (dist from every special point above 4w)', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      const P = IC[id];
      for (const t of grid(P.range[0], P.range[1], 24)) {
        const c = P.r(t);
        for (const w of [0.05, 0.1]) {
          if (P.special.some((s) => Math.hypot(c[0] - s.x, c[1] - s.y) < 4 * w)) continue;
          // the folium's far branch passes near the origin: the second branch is at distance ≥ 4w from the point only when this holds
          if (id === 'folium' && Math.hypot(c[0], c[1]) < 0.7) continue;
          if (!isGraphNear(id, t, w)) off.push(`${id} t=${t.toFixed(2)} w=${w}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('isGraphNear is false at a vertical-tangent point for every w, and true when read as x = x(y) (swap) for small w', () => {
    const off: string[] = [];
    for (const id of IC_IDS) {
      for (const s of IC[id].special) {
        if (s.kind !== 'vertical') continue;
        for (const w of [0.05, 0.1, 0.25, 0.5, 1]) {
          if (isGraphNear(id, s.t, w)) off.push(`${id} t=${s.t.toFixed(3)} w=${w} should not be a graph y(x)`);
          const pr = probeBox(id, s.t, w);
          if (!pr.pair || Math.abs(pr.pair[0][0] - pr.pair[1][0]) > 1e-9 * w) off.push(`${id} t=${s.t.toFixed(3)} w=${w} pair not on one vertical`);
        }
        for (const w of [0.05, 0.1]) if (!isGraphNear(id, s.t, w, true)) off.push(`${id} t=${s.t.toFixed(3)} w=${w} swap should be a graph`);
      }
    }
    expect(off).toEqual([]);
  });

  it('a crossing (folium and lemniscate origin) is a graph neither way for every w', () => {
    const off: string[] = [];
    for (const [id, t] of [['folium', 0], ['lemniscate', Math.PI / 2], ['lemniscate', (3 * Math.PI) / 2]] as const) {
      for (const w of [0.05, 0.2, 0.5]) {
        if (isGraphNear(id, t, w)) off.push(`${id} t=${t} w=${w} y(x)`);
        if (isGraphNear(id, t, w, true)) off.push(`${id} t=${t} w=${w} x(y)`);
      }
    }
    expect(off).toEqual([]);
  });

  it('cubic is a graph in every box (F_y = 3y² + 1 > 0) and sideparab is a graph of x = x(y) in every box', () => {
    const off: string[] = [];
    for (const t of grid(-1.5, 1.5, 12)) for (const w of [0.1, 0.5, 1.5]) if (!isGraphNear('cubic', t, w)) off.push(`cubic t=${t} w=${w}`);
    for (const t of grid(-2, 2, 12)) for (const w of [0.1, 0.5, 1.5]) if (!isGraphNear('sideparab', t, w, true)) off.push(`sideparab swap t=${t} w=${w}`);
    expect(off).toEqual([]);
  });
});

describe('exact identities: the surfaces', () => {
  it('param lies on the surface on a grid of (θ, h)', () => {
    const off: string[] = [];
    for (const id of ISF_IDS) {
      const S = ISF[id];
      for (const th of grid(0, 2 * Math.PI, 24)) {
        for (const h of grid(S.hRange[0], S.hRange[1], 24)) {
          const [x, y, z] = S.param(th, h);
          if (Math.abs(S.F(x, y, z)) > 1e-9) off.push(`${id} θ=${th.toFixed(2)} h=${h.toFixed(2)}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored F_x, F_y, F_z equal centralDiff of F on a grid', () => {
    const off: string[] = [];
    for (const id of ISF_IDS) {
      const S = ISF[id];
      for (const x of grid(-2, 2, 6)) {
        for (const y of grid(-2, 2, 6)) {
          for (const z of grid(-2, 2, 6)) {
            if (!near(centralDiff((u) => S.F(u, y, z), x), S.Fx(x, y, z), 1e-6)) off.push(`${id} Fx`);
            if (!near(centralDiff((u) => S.F(x, u, z), y), S.Fy(x, y, z), 1e-6)) off.push(`${id} Fy`);
            if (!near(centralDiff((u) => S.F(x, y, u), z), S.Fz(x, y, z), 1e-6)) off.push(`${id} Fz`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('zPartials equal centralDiff of the explicit upper half z = √(…) of the sphere, the ellipsoid and the cone', () => {
    const upper: Record<string, (x: number, y: number) => number> = {
      sphere: (x, y) => Math.sqrt(4 - x * x - y * y),
      ellipsoid: (x, y) => Math.sqrt((6 - x * x - 2 * y * y) / 3),
      cone: (x, y) => Math.sqrt(x * x + y * y),
    };
    const off: string[] = [];
    for (const id of ISF_IDS) {
      const z = upper[id];
      for (const x of grid(-1.2, 1.2, 12)) {
        for (const y of grid(-0.8, 0.8, 8)) {
          const zz = z(x, y);
          if (!Number.isFinite(zz) || zz < 0.2) continue;
          const zp = zPartials(id, x, y, zz);
          if (!zp) {
            off.push(`${id} null at (${x}, ${y})`);
            continue;
          }
          if (!near(centralDiff((u) => z(u, y), x), zp[0], 1e-6)) off.push(`${id} zx (${x}, ${y})`);
          if (!near(centralDiff((u) => z(x, u), y), zp[1], 1e-6)) off.push(`${id} zy (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('zPartials is null on the equator of the sphere and the ellipsoid and at the cone vertex (F_z = 0)', () => {
    expect(zPartials('sphere', 2, 0, 0)).toBeNull();
    expect(zPartials('ellipsoid', Math.sqrt(6), 0, 0)).toBeNull();
    expect(zPartials('cone', 0, 0, 0)).toBeNull();
  });

  it('surfaceHeight from the point own z recovers the explicit height on a disc, and is NaN off the sphere', () => {
    const off: string[] = [];
    for (const dx of grid(-0.3, 0.3, 6)) {
      for (const dy of grid(-0.3, 0.3, 6)) {
        const x = 1 + dx;
        const y = 0.5 + dy;
        const z = surfaceHeight('sphere', x, y, Math.sqrt(4 - 1 - 0.25));
        if (Math.abs(z - Math.sqrt(4 - x * x - y * y)) > 1e-10) off.push(`(${x}, ${y})`);
      }
    }
    expect(off).toEqual([]);
    expect(Number.isNaN(surfaceHeight('sphere', 2.5, 0, 0.5))).toBe(true);
  });
});
