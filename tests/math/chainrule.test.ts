import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import { CC, CC_IDS, CF, CF_IDS, TR, TR_IDS, angleGradVelocity, chain, pathsTo, phi, polarRates, treeFormula } from '~/math/chainrule';

// Stored closed forms: ∇(x²y) = (2xy, x²); ∇(x² − y²) = (2x, −2y); ∇√(x² + y²) = (x, y)/ρ; ∇(x² − xy + y) = (2x − y, 1 − x).

/** |num − exact| ≤ tol·max(1, |exact|): relative, with an absolute floor where the exact value is 0 or crosses it */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));
const grid = (lo: number, hi: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);

describe('exact identities: the chain number', () => {
  it('f_x x′ + f_y y′ equals centralDiff of f(r(t)) for every f and every curve on a grid of t (where ∇f exists)', () => {
    const off: string[] = [];
    for (const fid of CF_IDS) {
      for (const cid of CC_IDS) {
        const [t0, t1] = CC[cid].range;
        for (const t of grid(t0 + 0.01, t1 - 0.01, 60)) {
          const ch = chain(fid, cid, t);
          if (!ch.defined) continue;
          if (!near(centralDiff((u) => phi(fid, cid, u), t), ch.sum, 1e-6)) off.push(`${fid}/${cid} t=${t.toFixed(3)}`);
          if (ch.sum !== ch.p1 + ch.p2) off.push(`${fid}/${cid} sum t=${t}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the stored r′ is centralDiff of r, and the stored f_x, f_y are centralDiff in x and y (away from the origin of dist)', () => {
    const off: string[] = [];
    for (const cid of CC_IDS) {
      const c = CC[cid];
      for (const t of grid(c.range[0] + 0.01, c.range[1] - 0.01, 40)) {
        for (const k of [0, 1] as const) if (!near(centralDiff((u) => c.r(u)[k], t), c.dr(t)[k], 1e-6)) off.push(`${cid} r′${k} t=${t}`);
      }
    }
    for (const fid of CF_IDS) {
      const F = CF[fid];
      for (const x of grid(-2, 2, 16)) {
        for (const y of grid(-2, 2, 16)) {
          if (Math.hypot(x, y) < 0.05) continue;
          if (!near(centralDiff((u) => F.f(u, y), x), F.fx(x, y), 1e-6)) off.push(`${fid} fx (${x}, ${y})`);
          if (!near(centralDiff((u) => F.f(x, u), y), F.fy(x, y), 1e-6)) off.push(`${fid} fy (${x}, ${y})`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('dist along power at t = 0: ∇f does not exist (defined = false), yet φ = t²√(1 + t²) has φ′(0) = 0', () => {
    expect(chain('dist', 'power', 0).defined).toBe(false);
    expect(Math.abs(centralDiff((u) => phi('dist', 'power', u), 0))).toBeLessThan(1e-6);
    expect(angleGradVelocity('dist', 'power', 0)).toBeNull();
  });

  it('x²y on the unit circle at t = π/4: the chain number is −√2/4 (sympy)', () => {
    // φ(t) = cos²t sin t, φ′ = −2 cos t sin²t + cos³t; at π/4: −2(√2/2)(1/2) + (√2/2)³ = −√2/2 + √2/4 = −√2/4
    const ch = chain('x2y', 'circle', Math.PI / 4);
    expect(Math.abs(ch.sum - -Math.SQRT2 / 4)).toBeLessThan(1e-12);
  });
});

describe('exact identities: polar rates', () => {
  it('f_r and f_θ equal centralDiff of f(r cos θ, r sin θ) in r and in θ on a grid', () => {
    const off: string[] = [];
    for (const fid of CF_IDS) {
      const g = (r: number, th: number) => CF[fid].f(r * Math.cos(th), r * Math.sin(th));
      for (const r of grid(0.2, 3, 12)) {
        for (const th of grid(0, 2 * Math.PI, 24)) {
          const p = polarRates(fid, r, th);
          if (!near(centralDiff((u) => g(u, th), r), p.fr, 1e-6)) off.push(`${fid} fr r=${r.toFixed(2)} θ=${th.toFixed(2)}`);
          if (!near(centralDiff((u) => g(r, u), th), p.ftheta, 1e-6)) off.push(`${fid} fθ r=${r.toFixed(2)} θ=${th.toFixed(2)}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('f_r² + f_θ²/r² = f_x² + f_y² (the bank identity)', () => {
    const off: string[] = [];
    for (const fid of CF_IDS) {
      for (const r of grid(0.2, 3, 12)) {
        for (const th of grid(0, 2 * Math.PI, 24)) {
          const p = polarRates(fid, r, th);
          if (!near(p.fr ** 2 + (p.ftheta / r) ** 2, p.fx ** 2 + p.fy ** 2, 1e-12)) off.push(`${fid} r=${r.toFixed(2)} θ=${th.toFixed(2)}`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('dist: f_r = 1 and f_θ = 0 (the rate of ρ along a ray is 1, along a circle 0)', () => {
    const off: string[] = [];
    for (const r of grid(0.2, 3, 8)) {
      for (const th of grid(0, 2 * Math.PI, 12)) {
        const p = polarRates('dist', r, th);
        if (Math.abs(p.fr - 1) > 1e-12 || Math.abs(p.ftheta) > 1e-12) off.push(`r=${r} θ=${th}`);
      }
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities: the dependency trees', () => {
  const COUNT: Record<string, number> = { 'curve:t': 2, 'thermo:t': 2, 'polar:r': 2, 'polar:theta': 2, 'three:s': 2, 'three:t': 3 };

  it('every tree path count equals its formula number of terms and the table (curve 2, thermo 2, polar 2 and 2, three 2 and 3)', () => {
    const off: string[] = [];
    for (const id of TR_IDS) {
      for (const tg of TR[id].targets) {
        const paths = pathsTo(id, tg.id);
        const f = treeFormula(id, tg.id);
        if (paths.length !== f.terms.length) off.push(`${id}:${tg.id} terms`);
        if (f.text.split(' + ').length !== paths.length) off.push(`${id}:${tg.id} text`);
        if (f.tex.split(' + ').length !== paths.length) off.push(`${id}:${tg.id} tex`);
        if (paths.length !== COUNT[`${id}:${tg.id}`]) off.push(`${id}:${tg.id} count ${paths.length}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('each path starts at the top, follows consecutive edges and ends at the target; the paths are distinct', () => {
    const off: string[] = [];
    for (const id of TR_IDS) {
      const T = TR[id];
      for (const tg of T.targets) {
        const seen = new Set<string>();
        for (const p of pathsTo(id, tg.id)) {
          if (T.edges[p[0]].from !== T.top) off.push(`${id}:${tg.id} start`);
          if (T.edges[p[p.length - 1]].to !== tg.id) off.push(`${id}:${tg.id} end`);
          for (let k = 1; k < p.length; k++) if (T.edges[p[k - 1]].to !== T.edges[p[k]].from) off.push(`${id}:${tg.id} gap`);
          const key = p.join(',');
          if (seen.has(key)) off.push(`${id}:${tg.id} duplicate`);
          seen.add(key);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the thermometer formula is T_x x′ + T_t (a through path and a direct path)', () => {
    const f = treeFormula('thermo', 't');
    expect(f.text).toBe('dT/dt = ∂T/∂x · dx/dt + ∂T/∂t');
  });

  it('the tree `three` by t has the z path ∂w/∂z · dz/dt', () => {
    expect(treeFormula('three', 't').terms.map((x) => x.text)).toEqual(['∂w/∂x · ∂x/∂t', '∂w/∂y · ∂y/∂t', '∂w/∂z · dz/dt']);
  });
});
