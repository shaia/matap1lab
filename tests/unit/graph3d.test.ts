import { describe, expect, it } from 'vitest';
import { graphSection, graphWire, liftCurve } from '~/sims/core/graph3d';

const box = { x0: -1, x1: 1, y0: -1, y1: 1, zMin: -10, zMax: 10 };

describe('graphWire: real sections of the graph, never a bridge across a gap', () => {
  it('every wire point lies on the graph z = f(x, y)', () => {
    const f = (x: number, y: number) => 10 - x * x - 4 * y * y;
    const off: string[] = [];
    for (const line of graphWire(f, box, { lines: 7, samples: 20 }))
      for (const run of line.runs)
        for (const [x, y, z] of run) if (Math.abs(z - f(x, y)) > 1e-12) off.push(`${x},${y}`);
    expect(off).toEqual([]);
  });

  it('a line x = const keeps x fixed, a line y = const keeps y fixed', () => {
    const lines = graphWire((x, y) => x + y, box, { lines: 5, samples: 10 });
    const off = lines.filter((l) => l.runs.some((r) => r.some((p) => (l.along === 'x' ? p[0] : p[1]) !== l.at)));
    expect(off).toEqual([]);
  });

  it('cuts where f is undefined: the section of 1/x through x = 0 is two runs', () => {
    const runs = graphSection((x) => 1 / x, { ...box, zMin: -1e9, zMax: 1e9 }, 'y', 0, 4);
    // samples x = −1, −0.5, 0, 0.5, 1: f(0) = ∞ is cut, leaving [−1, −0.5] and [0.5, 1]
    expect(runs.map((r) => r.map((p) => p[0]))).toEqual([
      [-1, -0.5],
      [0.5, 1],
    ]);
  });

  it('cuts where the graph leaves the z-window', () => {
    const runs = liftCurve((x) => x, { ...box, zMin: -0.5, zMax: 0.5 }, [
      [-1, 0],
      [-0.4, 0],
      [0, 0],
      [0.4, 0],
      [1, 0],
    ]);
    expect(runs.map((r) => r.map((p) => p[0]))).toEqual([[-0.4, 0, 0.4]]);
  });

  it('zScale and zShift scale and shift every height', () => {
    const [line] = graphWire(() => 3, box, { lines: 2, samples: 8, zScale: 2, zShift: 1 });
    expect(line.runs[0].every((p) => p[2] === 5)).toBe(true);
  });
});
