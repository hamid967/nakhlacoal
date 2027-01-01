import { describe, expect, it } from 'vitest';
import { CINEMATIC, ramp, sampleKeys } from '../cinematicTimeline';
import { fractureCube } from '../fracture';
import shapes from '../logoShapes.json';

describe('cinematic intro', () => {
  it('lasts 15 seconds, with every beat finished before the site is revealed', () => {
    expect(CINEMATIC.totalMs).toBe(15000);
    expect(CINEMATIC.totalMs - CINEMATIC.revealMs).toBe(600);
    for (const end of [CINEMATIC.frondsEnd, CINEMATIC.textEnd, CINEMATIC.ringEnd, CINEMATIC.morphEnd]) {
      expect(end).toBeLessThan(CINEMATIC.revealMs);
    }
  });

  it('interpolates camera keys exactly and clamps outside the range', () => {
    const keys = [{ t: 0, v: [0] }, { t: 10, v: [5] }, { t: 30, v: [-2] }];
    expect([-5, 0, 10, 30, 99].map((t) => sampleKeys(keys, t)[0])).toEqual([0, 0, 5, -2, -2]);
    expect(ramp(5, 0, 10)).toBe(0.5);
  });

  it('splits the cube into shards that fill it without gaps or overlap', () => {
    let s = 7;
    const rng = () => (s = (s * 16807) % 2147483647) / 2147483647;
    let volume = 0;
    for (const { geometry } of fractureCube(2, 20, rng)) {
      const p = geometry.attributes.position.array;
      for (let i = 0; i < p.length; i += 9) {
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(i, i + 9);
        volume += Math.abs(ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx)) / 6;
      }
    }
    expect(volume).toBeCloseTo(8, 2);
  });

  it('keeps every traced part of the logo', () => {
    for (const part of [shapes.fronds, shapes.trunk, shapes.arabic, shapes.latin]) expect(part.length).toBeGreaterThan(0);
  });
});
