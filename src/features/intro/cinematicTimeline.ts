/** Pure timing helpers for the 15-second 3D intro (no three.js, unit-tested). */

export const CINEMATIC = {
  /** Charcoal cube ignites. */
  igniteStart: 900,
  /** Cube fractures open. */
  crackStart: 3600,
  /** Golden palm grows out of the embers. */
  trunkStart: 4600,
  frondsStart: 5900,
  frondsEnd: 9000,
  /** Calligraphy is forged, then the medallion ring closes. */
  textStart: 8500,
  textEnd: 10600,
  ringStart: 9600,
  ringEnd: 11200,
  /** Gold turns into the official colours. */
  morphStart: 11000,
  morphEnd: 12300,
  /** The registered artwork itself takes over, with the tagline. */
  logoMs: 12200,
  revealMs: 14400,
  totalMs: 15000,
  /** How long to wait for the 3D chunk before using the light intro instead. */
  loadTimeoutMs: 6000,
} as const;

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

/** Smoothstep progress of `t` between two times. */
export function ramp(t: number, from: number, to: number): number {
  const x = clamp01((t - from) / (to - from));
  return x * x * (3 - 2 * x);
}

export type Key = { t: number; v: readonly number[] };

/** Cubic Hermite interpolation through timed keys; eases in and out at both ends. */
export function sampleKeys(keys: readonly Key[], t: number): number[] {
  const last = keys.length - 1;
  if (t <= keys[0].t) return [...keys[0].v];
  if (t >= keys[last].t) return [...keys[last].v];
  let i = 0;
  while (t > keys[i + 1].t) i++;
  const a = keys[i];
  const b = keys[i + 1];
  const h = b.t - a.t;
  const s = (t - a.t) / h;
  const slope = (k: number, c: number) =>
    k === 0 || k === last ? 0 : (keys[k + 1].v[c] - keys[k - 1].v[c]) / (keys[k + 1].t - keys[k - 1].t);
  const s2 = s * s;
  const s3 = s2 * s;
  return a.v.map(
    (av, c) =>
      (2 * s3 - 3 * s2 + 1) * av +
      (s3 - 2 * s2 + s) * h * slope(i, c) +
      (-2 * s3 + 3 * s2) * b.v[c] +
      (s3 - s2) * h * slope(i + 1, c),
  );
}
