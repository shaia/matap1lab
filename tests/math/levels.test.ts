import { describe, expect, it } from 'vitest';
import {
  DM,
  DM_IDS,
  GR,
  GR_IDS,
  LM,
  LM_IDS,
  alongPath,
  boundaryDistance,
  inDomain,
  levelSet,
  numTex,
  pathLimit,
  polyTex,
  section,
  texToText,
} from '~/math/levels';

// The limits along y = m x and y = k x² of the four LM presets were checked with sympy on 2026-11-30:
// xy/(x²+y²): m/(1+m²), 0; x²y/(x⁴+y²): 0, k/(1+k²); xy/√(x²+y²): 0, 0; sin(x²+y²)/(x²+y²): 1, 1.

/** |num − exact| ≤ tol·max(1, |exact|) */
const near = (num: number, exact: number, tol: number) => Math.abs(num - exact) <= tol * Math.max(1, Math.abs(exact));

describe('exact identities: level sets, sections', () => {
  it('every point of levelSet(id, c) satisfies f = c, for every drawn level and every slider value', () => {
    const off: string[] = [];
    for (const id of GR_IDS) {
      const g = GR[id];
      const cs = [...g.levels];
      for (let c = g.cRange[0]; c <= g.cRange[1] + 1e-9; c += g.cStep) cs.push(Number(c.toFixed(6)));
      for (const c of cs) {
        for (const run of levelSet(id, c)) {
          for (const [x, y] of run) {
            if (!near(g.f(x, y), c, 1e-9)) off.push(`${id} c=${c} (${x}, ${y})`);
            if (x < g.window[0] - 1e-9 || x > g.window[1] + 1e-9 || y < g.window[2] - 1e-9 || y > g.window[3] + 1e-9) off.push(`${id} c=${c} outside the window (${x}, ${y})`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the level set is empty exactly where f never takes the value c on the window (grid check of the case split)', () => {
    const off: string[] = [];
    for (const id of GR_IDS) {
      const g = GR[id];
      const n = 120;
      let lo = Infinity;
      let hi = -Infinity;
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n; j++) {
          const v = g.f(g.window[0] + ((g.window[1] - g.window[0]) * i) / n, g.window[2] + ((g.window[3] - g.window[2]) * j) / n);
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      for (let c = g.cRange[0]; c <= g.cRange[1] + 1e-9; c += g.cStep) {
        const empty = levelSet(id, c).length === 0;
        const kindEmpty = g.levelKind(c) === 'קבוצה ריקה';
        const outside = c < lo - 1e-9 || c > hi + 1e-9;
        if (empty !== kindEmpty) off.push(`${id} c=${c} empty=${empty} kind=${g.levelKind(c)}`);
        // a value outside the grid's range is empty; inside the range the set is not empty (the grid is fine enough here)
        if (outside && !empty && g.levelKind(c) !== 'נקודה') off.push(`${id} c=${c} outside [${lo}, ${hi}] but not empty`);
      }
    }
    expect(off).toEqual([]);
  });

  it('the bowl: c < 10 an ellipse, c = 10 the point (0, 0), c > 10 empty; the equation text follows', () => {
    const g = GR.bowl;
    expect([g.levelKind(4), g.levelKind(10), g.levelKind(11)]).toEqual(['אליפסה', 'נקודה', 'קבוצה ריקה']);
    expect(levelSet('bowl', 10)).toEqual([[[0, 0]]]);
    expect(levelSet('bowl', 10.5)).toEqual([]);
    expect(g.levelTex(4)).toBe('x^2+4y^2=6');
    expect(g.levelTex(10)).toBe('x^2+4y^2=0');
    expect(g.levelTex(11)).toBe('x^2+4y^2=-1');
    // the ellipse x² + 4y² = 6 has semi-axes √6 and √6/2
    const xs = levelSet('bowl', 4)[0].map((p) => p[0]);
    const ys = levelSet('bowl', 4)[0].map((p) => p[1]);
    expect(near(Math.max(...xs), Math.sqrt(6), 1e-9)).toBe(true);
    expect(near(Math.max(...ys), Math.sqrt(6) / 2, 1e-9)).toBe(true);
  });

  it('the saddle at c = 0 is the two lines y = ±x; the plane gives equally spaced parallel lines', () => {
    expect(GR.saddle.levelKind(0)).toBe('שני ישרים');
    expect(levelSet('saddle', 0).length).toBe(2);
    expect(GR.saddle.levelTex(0)).toBe('(x-y)(x+y)=0');
    // distance between the lines 2x + 3y = 6 − c and 6 − c − 3 is 3/√13, for every c
    const off: string[] = [];
    for (const c of [-6, -3, 0, 3, 6, 9]) {
      const a = levelSet('plane', c)[0][0];
      const d = Math.abs(2 * a[0] + 3 * a[1] - (6 - (c + 3))) / Math.hypot(2, 3);
      if (!near(d, 3 / Math.sqrt(13), 1e-12)) off.push(`c=${c} d=${d}`);
    }
    expect(off).toEqual([]);
  });

  it('the paraboloid crowds outward and the cone does not: the gaps between consecutive drawn levels', () => {
    const rad = (id: 'paraboloid' | 'cone', c: number) => Math.max(...levelSet(id, c)[0].map((p) => p[0]));
    const gapsP = [1, 2, 3, 4, 5, 6, 7, 8].map((c) => rad('paraboloid', c + 1) - rad('paraboloid', c));
    const gapsC = [0.5, 1, 1.5, 2, 2.5].map((c) => rad('cone', c + 0.5) - rad('cone', c));
    expect(gapsP.every((g, i) => i === 0 || g < gapsP[i - 1])).toBe(true);
    expect(gapsC.every((g) => near(g, 0.5, 1e-9))).toBe(true);
  });

  it('section(id, axis, c) is f with one variable frozen, and sectionEq names its formula (bowl, y = 1: z = 6 − x²)', () => {
    const off: string[] = [];
    for (const id of GR_IDS) {
      for (const c of [-1.5, 0, 0.7, 2]) {
        for (const u of [-2, -0.3, 0.9, 2.2]) {
          if (section(id, 'y', c)(u) !== GR[id].f(u, c)) off.push(`${id} y=${c} x=${u}`);
          if (section(id, 'x', c)(u) !== GR[id].f(c, u)) off.push(`${id} x=${c} y=${u}`);
        }
      }
    }
    expect(off).toEqual([]);
    expect(GR.bowl.sectionEq('y', 1).tex).toBe('z=6-x^2');
    expect(GR.bowl.sectionEq('x', 1).tex).toBe('z=9-4y^2');
    expect(GR.bowl.sectionEq('y', 1).text).toBe('z = 6 − x²');
  });

  it('sectionEq evaluated at a point agrees with f for the polynomial presets (the stored formula is the section)', () => {
    const off: string[] = [];
    const evalSimple = (id: 'bowl' | 'paraboloid' | 'saddle' | 'plane', axis: 'x' | 'y', at: number, u: number) => {
      // read the formula back by its coefficients, from the text-free structure: evaluate f itself against the stored tex by a tiny parser
      const tex = GR[id].sectionEq(axis, at).tex.slice(2);
      const v = axis === 'y' ? 'x' : 'y';
      // tokens like +3x, -x^2, 6, -4y^2
      let total = 0;
      for (const m of tex.matchAll(/([+-]?)(\d*\.?\d*)(?:(x|y)(\^2)?)?/g)) {
        if (m[0] === '') continue;
        const sign = m[1] === '-' ? -1 : 1;
        const coef = m[2] === '' ? 1 : Number(m[2]);
        if (m[3] === undefined) total += sign * coef;
        else total += sign * coef * (m[4] ? u * u : u);
        void v;
      }
      return total;
    };
    for (const id of ['bowl', 'paraboloid', 'saddle', 'plane'] as const) {
      for (const at of [-1.5, 0, 1, 2.5]) {
        for (const u of [-2, 0.5, 1.7]) {
          if (!near(evalSimple(id, 'y', at, u), GR[id].f(u, at), 1e-9)) off.push(`${id} y=${at} x=${u}`);
          if (!near(evalSimple(id, 'x', at, u), GR[id].f(at, u), 1e-9)) off.push(`${id} x=${at} y=${u}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('exact identities: domains', () => {
  it('inDomain on the exact boundary points matches `included`', () => {
    const off: string[] = [];
    for (const id of DM_IDS) {
      for (const b of DM[id].boundary) {
        for (const [x, y] of b.samples) {
          const r = inDomain(id, x, y);
          // a point on one boundary may fail another condition (the chord y = x meets the circle only at ±√2·(1,1), not sampled)
          if (r.inside !== b.included) off.push(`${id} (${x}, ${y}) inside=${r.inside} included=${b.included}`);
          if (boundaryDistance(id, x, y) > 1e-12) off.push(`${id} (${x}, ${y}) not on its boundary`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('the starting point is inside, and f is finite there; a failing point names the first failing condition', () => {
    const off: string[] = [];
    for (const id of DM_IDS) {
      const [x, y] = DM[id].p0;
      if (!inDomain(id, x, y).inside) off.push(`${id} p0 outside`);
      if (!Number.isFinite(DM[id].f(x, y))) off.push(`${id} f(p0) not finite`);
    }
    expect(off).toEqual([]);
    expect(inDomain('ring', 0, 0)).toEqual({ inside: false, failing: 1 });
    expect(inDomain('ring', 4, 0)).toEqual({ inside: false, failing: 0 });
    expect(inDomain('quot', 1, 1)).toEqual({ inside: false, failing: 1 });
    expect(inDomain('lnxy', -1, -2).inside).toBe(true);
    expect(inDomain('lnxy', -1, 2)).toEqual({ inside: false, failing: 0 });
  });

  it('inside the domain f is a real number; outside it the formula is NaN or the point fails a condition (grid, collected)', () => {
    const off: string[] = [];
    for (const id of DM_IDS) {
      const w = DM[id].window;
      for (let i = 0; i <= 40; i++)
        for (let j = 0; j <= 40; j++) {
          const x = w[0] + ((w[1] - w[0]) * i) / 40 + 0.0137;
          const y = w[2] + ((w[3] - w[2]) * j) / 40 + 0.0071;
          const r = inDomain(id, x, y);
          const v = DM[id].f(x, y);
          if (r.inside && !Number.isFinite(v)) off.push(`${id} inside but f=${v} at (${x}, ${y})`);
          if (!r.inside && Number.isFinite(v)) off.push(`${id} outside but f=${v} at (${x}, ${y})`);
        }
    }
    expect(off).toEqual([]);
  });

  it("the ring's area is 5π: a midpoint grid count agrees within 0.3%; the disk's is 4π", () => {
    const count = (id: 'ring' | 'disk', n: number) => {
      const w = DM[id].window;
      const h = (w[1] - w[0]) / n;
      let k = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (inDomain(id, w[0] + (i + 0.5) * h, w[2] + (j + 0.5) * h).inside) k++;
      return k * h * h;
    };
    expect(DM.ring.area?.value).toBeCloseTo(5 * Math.PI, 12);
    expect(Math.abs(count('ring', 400) - 5 * Math.PI) / (5 * Math.PI)).toBeLessThan(0.003);
    expect(Math.abs(count('disk', 300) - 4 * Math.PI) / (4 * Math.PI)).toBeLessThan(0.003);
  });
});

describe('analytic limits: paths to the origin', () => {
  it('alongLine and alongParab agree with f at x = 10⁻⁵ (error ∝ x), for every preset and a grid of m and k', () => {
    const off: string[] = [];
    const ms = [-3, -1.5, -0.4, 0, 0.7, 1, 2.2, 3];
    for (const id of LM_IDS) {
      for (const m of ms) {
        for (const x of [1e-4, 1e-5, 1e-6]) {
          for (const sgn of [1, -1]) {
            if (!near(alongPath(id, 'line', m, sgn * x), LM[id].alongLine(m).value, 1e-2)) off.push(`${id} line m=${m} x=${sgn * x}`);
            if (!near(alongPath(id, 'parab', m, sgn * x), LM[id].alongParab(m).value, 1e-2)) off.push(`${id} parab k=${m} x=${sgn * x}`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('two paths with different limits: xy2 (lines m = 0 and m = 1) and parab (a line against the parabola k = 1)', () => {
    expect(LM.xy2.alongLine(0).value).toBe(0);
    expect(LM.xy2.alongLine(1).value).toBe(0.5);
    expect(LM.xy2.limit).toBeNull();
    expect(pathLimit('parab', 'line', 2).value).toBe(0);
    expect(pathLimit('parab', 'parab', 1).value).toBe(0.5);
    expect(LM.parab.limit).toBeNull();
    // all lines agree for `parab`: the limit along y = m x is 0 for every m
    const off = [-3, -1, 0, 0.5, 3].filter((m) => LM.parab.alongLine(m).value !== 0);
    expect(off).toEqual([]);
  });

  it('xysqrt: |f| ≤ r/2 on a polar grid, and the limit 0 along every path shown', () => {
    const off: string[] = [];
    for (const r of [1, 0.3, 0.05, 1e-3, 1e-5]) {
      for (let k = 0; k < 360; k += 3) {
        const th = (k * Math.PI) / 180;
        const v = Math.abs(LM.xysqrt.f(r * Math.cos(th), r * Math.sin(th)));
        if (v > r / 2 + 1e-15) off.push(`r=${r} θ=${k}° |f|=${v}`);
      }
    }
    expect(off).toEqual([]);
    expect(LM.xysqrt.limit).toBe(0);
  });

  it('sinc: |f − 1| ≤ r⁴/6 on a polar grid (the stored bound), limit 1', () => {
    const off: string[] = [];
    for (const r of [1, 0.5, 0.1, 0.01]) {
      for (let k = 0; k < 360; k += 15) {
        const th = (k * Math.PI) / 180;
        if (Math.abs(LM.sinc.f(r * Math.cos(th), r * Math.sin(th)) - 1) > r ** 4 / 6 + 1e-15) off.push(`r=${r} θ=${k}°`);
      }
    }
    expect(off).toEqual([]);
    expect(Number.isNaN(alongPath('sinc', 'line', 1, 0))).toBe(true);
  });
});

describe('text helpers', () => {
  it('numTex, polyTex and texToText', () => {
    expect(numTex(-0)).toBe('0');
    expect(numTex(0.1 + 0.2)).toBe('0.3');
    expect(polyTex([[1, 'x^2'], [3, 'x'], [-2, '']])).toBe('x^2+3x-2');
    expect(polyTex([[0, 'x^2'], [-1, 'x'], [4, '']])).toBe('-x+4');
    expect(texToText('x^2+4y^2=6')).toBe('x² + 4y² = 6');
    expect(texToText('z=10-x^2-4')).toBe('z = 10 − x² − 4');
    expect(texToText('\\frac{m}{1+m^2}')).toBe('m/(1 + m²)'.replace('(1 + m²)', '(1 + m²)'));
    expect(texToText('x^2+y^2\\le 4')).toBe('x² + y² ≤ 4');
  });
});
