import { describe, expect, it } from 'vitest';
import { centralDiff } from '~/math/analysis';
import {
  AREA_SURF_IDS,
  FLUX_PRESET_IDS,
  FLUX_PRESETS,
  SCALAR_FN_IDS,
  SI_EXACT,
  SI_SURF,
  areaCrossCheck,
  areaPatches,
  areaRiemannSum,
  fluxPatches,
  fluxRiemannSum,
  fluxSample,
  tangentQuad,
} from '~/math/surfint';
import { cross3, dot3, len3, sub3 } from '~/math/vec';

const relErr = (got: number, want: number) => Math.abs(got - want) / Math.abs(want);

describe('surfint: exact identities', () => {
  it('stored r_u, r_v match centralDiff and n = r_u × r_v with |n| exact across every area surface', () => {
    const off: string[] = [];
    for (const id of AREA_SURF_IDS) {
      const s = SI_SURF[id];
      const [u0, u1] = s.uRange;
      const [v0, v1] = s.vRange;
      for (let i = 1; i <= 4; i++) {
        const u = u0 + ((u1 - u0) * i) / 5;
        for (let j = 1; j <= 4; j++) {
          const v = v0 + ((v1 - v0) * j) / 5;
          const ru = s.ru(u, v);
          const rv = s.rv(u, v);
          for (let c = 0; c < 3; c++) {
            const duNum = centralDiff((uu) => s.r(uu, v)[c], u, 1e-6);
            const dvNum = centralDiff((vv) => s.r(u, vv)[c], v, 1e-6);
            if (Math.abs(ru[c] - duNum) > 1e-7) off.push(`${id} ru[${c}] at (${u},${v})`);
            if (Math.abs(rv[c] - dvNum) > 1e-7) off.push(`${id} rv[${c}] at (${u},${v})`);
          }
          const n = s.n(u, v);
          const nc = areaCrossCheck(id, u, v);
          if (len3(sub3(n, nc)) > 1e-12) off.push(`${id} n != ru x rv`);
          if (Math.abs(len3(n) - s.nLen(u, v)) > 1e-12) off.push(`${id} |n| != nLen`);
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('flux presets have unit n̂, nVec aligned with n̂, and nVec = ±(r_u × r_v)', () => {
    const off: string[] = [];
    for (const id of FLUX_PRESET_IDS) {
      const pr = FLUX_PRESETS[id];
      const tilts = pr.hasTilt ? [0, 30, 60, 90, 135] : [0];
      for (const tilt of tilts) {
        const [u0, u1] = pr.uRange;
        const [v0, v1] = pr.vRange;
        for (let i = 1; i <= 3; i++) {
          const u = u0 + ((u1 - u0) * i) / 4;
          for (let j = 1; j <= 3; j++) {
            const v = v0 + ((v1 - v0) * j) / 4;
            const nh = pr.nHat(u, v, tilt);
            const nv = pr.nVec(u, v, tilt);
            if (Math.abs(len3(nh) - 1) > 1e-12) off.push(`${id} |nHat| != 1`);
            const nvLen = len3(nv);
            if (nvLen > 1e-9 && Math.abs(dot3(nv, nh) - nvLen) > 1e-10) {
              off.push(`${id} nVec not aligned with nHat`);
            }
            const ru: [number, number, number] = [0, 0, 0];
            const rv: [number, number, number] = [0, 0, 0];
            for (let c = 0; c < 3; c++) {
              ru[c] = centralDiff((uu) => pr.r(uu, v, tilt)[c], u, 1e-6);
              rv[c] = centralDiff((vv) => pr.r(u, vv, tilt)[c], v, 1e-6);
            }
            const cr = cross3(ru, rv);
            const errPos = len3(sub3(nv, cr));
            const errNeg = len3([nv[0] + cr[0], nv[1] + cr[1], nv[2] + cr[2]]);
            if (Math.min(errPos, errNeg) > 1e-6) off.push(`${id} nVec != ±(ru x rv)`);
          }
        }
      }
    }
    expect(off).toEqual([]);
  });

  it('flipping orientation negates every exact flux and every numerical flux sum', () => {
    const off: string[] = [];
    for (const id of FLUX_PRESET_IDS) {
      const tilt = id === 'hoop' ? 35 : 0;
      const exPos = FLUX_PRESETS[id].exactFlux(tilt, false).v;
      const exNeg = FLUX_PRESETS[id].exactFlux(tilt, true).v;
      if (Math.abs(exPos + exNeg) > 1e-12) off.push(`${id} exact flip`);
      const numPos = fluxRiemannSum(id, tilt, false, 12, 16);
      const numNeg = fluxRiemannSum(id, tilt, true, 12, 16);
      if (Math.abs(numPos + numNeg) > 1e-12) off.push(`${id} num flip`);
    }
    expect(off).toEqual([]);
  });

  it('tangentQuad area equals |r_u × r_v| Δu Δv identically', () => {
    const off: string[] = [];
    for (const id of AREA_SURF_IDS) {
      const s = SI_SURF[id];
      const uMid = 0.5 * (s.uRange[0] + s.uRange[1]);
      const vMid = 0.5 * (s.vRange[0] + s.vRange[1]);
      const du = 0.2;
      const dv = 0.3;
      const [p0, p1, , p3] = tangentQuad(id, uMid, vMid, du, dv);
      const area = len3(cross3(sub3(p1, p0), sub3(p3, p0)));
      const want = s.nLen(uMid, vMid) * du * dv;
      if (relErr(area, want) > 1e-12) off.push(`${id} quad area ${area} vs ${want}`);
    }
    expect(off).toEqual([]);
  });

  it('sphere-rot is strictly tangent everywhere (F · n̂ = 0) and fluxSample decomposes |F|² = (F·n̂)² + |F_tan|²', () => {
    const off: string[] = [];
    for (const id of FLUX_PRESET_IDS) {
      const s = fluxSample(id, id === 'hoop' ? 30 : 0, false);
      const pyth = Math.hypot(s.normalComp, s.tanMag);
      if (Math.abs(pyth - s.fNorm) > 1e-12) off.push(`${id} Pythagoras`);
    }
    const rot = fluxSample('sphere-rot', 0, false);
    if (Math.abs(rot.normalComp) > 1e-12) off.push('sphere-rot normalComp != 0');
    expect(off).toEqual([]);
  });
});

describe('surfint: analytic limits', () => {
  it('every stored SI_EXACT value agrees with a fine midpoint Riemann sum', () => {
    const off: string[] = [];
    for (const sid of AREA_SURF_IDS) {
      for (const fid of SCALAR_FN_IDS) {
        const want = SI_EXACT[sid][fid].v;
        const got = areaRiemannSum(sid, fid, 64);
        if (relErr(got, want) > 5e-4) off.push(`${sid}/${fid}: got ${got}, want ${want}`);
      }
    }
    expect(off).toEqual([]);
  });

  it('every FLUX_PRESETS exact flux agrees with a fine midpoint Riemann sum', () => {
    const off: string[] = [];
    for (const id of FLUX_PRESET_IDS) {
      const tilts = id === 'hoop' ? [0, 30, 60, 90, 120, 180] : [0];
      for (const tilt of tilts) {
        const want = FLUX_PRESETS[id].exactFlux(tilt, false).v;
        const got = fluxRiemannSum(id, tilt, false, 48, 64);
        if (Math.abs(want) < 1e-12) {
          // exact 0: absolute bound for midpoint symmetry cancellation
          if (Math.abs(got) > 1e-12) off.push(`${id}@${tilt}: got ${got}, want 0`);
        } else if (relErr(got, want) > 5e-4) {
          off.push(`${id}@${tilt}: got ${got}, want ${want}`);
        }
      }
    }
    expect(off).toEqual([]);
  });
});

describe('surfint: convergence', () => {
  it('areaRiemannSum converges at O(1/n²) as the grid refines (error drops by ~4× on doubling n)', () => {
    const want = SI_EXACT.paraboloid.z.v;
    const e1 = Math.abs(areaRiemannSum('paraboloid', 'z', 8) - want);
    const e2 = Math.abs(areaRiemannSum('paraboloid', 'z', 16) - want);
    const e3 = Math.abs(areaRiemannSum('paraboloid', 'z', 32) - want);
    expect(e1 / e2).toBeGreaterThan(3.8);
    expect(e1 / e2).toBeLessThan(4.2);
    expect(e2 / e3).toBeGreaterThan(3.9);
    expect(e2 / e3).toBeLessThan(4.1);
  });

  it('every flux preset nHat points in the intended outward/upward orientation', () => {
    const off: string[] = [];
    for (const id of ['sphere-radial', 'hemi-const', 'sphere-rot'] as const) {
      const pr = FLUX_PRESETS[id];
      const p = pr.r(Math.PI / 3, Math.PI / 4, 0);
      if (dot3(pr.nHat(Math.PI / 3, Math.PI / 4, 0), p) <= 0) off.push(`${id} nHat not outward`);
    }
    const cyl = FLUX_PRESETS['cyl-radial'];
    const cp = cyl.r(Math.PI / 4, 1, 0);
    if (dot3(cyl.nHat(Math.PI / 4, 1, 0), [cp[0], cp[1], 0]) <= 0) off.push('cyl-radial nHat not outward');
    if (FLUX_PRESETS['parab-up'].nHat(0.5, 0.5, 0)[2] <= 0) off.push('parab-up nHat not upward');
    if (FLUX_PRESETS.hoop.nHat(0.5, 0, 0)[2] !== 1) off.push('hoop nHat(0°) != +k');
    expect(off).toEqual([]);
  });

  it('fluxPatches computes normalComp = F · (±n̂) and flips sign cleanly', () => {
    const off: string[] = [];
    for (const id of FLUX_PRESET_IDS) {
      const pos = fluxPatches(id, 30, false);
      const neg = fluxPatches(id, 30, true);
      if (pos.length !== neg.length || pos.length === 0) off.push(`${id} length`);
      for (let i = 0; i < pos.length; i++) {
        if (Math.abs(pos[i].normalComp - dot3(pos[i].F, pos[i].nHat)) > 1e-12) off.push(`${id}[${i}] dot`);
        if (Math.abs(pos[i].normalComp + neg[i].normalComp) > 1e-12) off.push(`${id}[${i}] flip`);
      }
    }
    expect(off).toEqual([]);
  });

  it('sum of areaPatches fVal * dS equals areaRiemannSum identically', () => {
    const patches = areaPatches('hemisphere', 'z2', 10);
    const sum = patches.reduce((acc, p) => acc + p.fVal * p.dS, 0);
    expect(relErr(sum, areaRiemannSum('hemisphere', 'z2', 10))).toBeLessThan(1e-13);
  });

  it('fluxRiemannSum converges at O(1/n²) as the grid refines', () => {
    const want = FLUX_PRESETS['hemi-const'].exactFlux(0, false).v;
    const e1 = Math.abs(fluxRiemannSum('hemi-const', 0, false, 8, 12) - want);
    const e2 = Math.abs(fluxRiemannSum('hemi-const', 0, false, 16, 24) - want);
    const e3 = Math.abs(fluxRiemannSum('hemi-const', 0, false, 32, 48) - want);
    expect(e1 / e2).toBeGreaterThan(3.8);
    expect(e1 / e2).toBeLessThan(4.2);
    expect(e2 / e3).toBeGreaterThan(3.9);
    expect(e2 / e3).toBeLessThan(4.1);
  });
});
