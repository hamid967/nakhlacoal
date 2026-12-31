import { describe, expect, it } from 'vitest';
import {
  CAMERA_PRESETS,
  computeExplodeOffsets,
  computeIgnitionState,
  damp,
  isSoftwareWebGLRendererName,
  modeDefaultCamera,
} from '../studioMath';

describe('studioMath', () => {
  it('computes cold state accurately at 0 ignition', () => {
    const s = computeIgnitionState(0);
    expect(s.stageKey).toBe('cold');
    expect(s.tempC).toBe(24);
    expect(s.emberIntensity).toBe(0);
    expect(s.ashCoverage).toBe(0);
    expect(s.sparkRate).toBe(0);
  });

  it('reaches peak ember around 750C before ash builds up', () => {
    const peak = computeIgnitionState(0.62);
    expect(peak.stageKey).toBe('ember');
    expect(peak.tempC).toBeGreaterThanOrEqual(720);
    expect(peak.tempC).toBeLessThanOrEqual(755);
    expect(peak.emberIntensity).toBeGreaterThan(0.8);
    expect(peak.sparkRate).toBeGreaterThan(0.7);

    const ash = computeIgnitionState(0.95);
    expect(ash.stageKey).toBe('ash');
    expect(ash.ashCoverage).toBeGreaterThan(0.7);
    expect(ash.tempC).toBeLessThan(peak.tempC);
    expect(ash.tempC).toBeGreaterThan(350);
  });

  it('clamps out-of-range ignition inputs safely', () => {
    expect(computeIgnitionState(-5).progress).toBe(0);
    expect(computeIgnitionState(99).progress).toBe(1);
    expect(computeIgnitionState(Number.NaN).progress).toBe(0);
  });

  it('separates exploded-view layers monotonically from 0 to 1', () => {
    const closed = computeExplodeOffsets(0);
    const open = computeExplodeOffsets(1);
    expect(closed.cubeY).toBe(0);
    expect(closed.packLidAngle).toBe(0);
    expect(open.ashCapY).toBeGreaterThan(open.cubeY);
    expect(open.packLidAngle).toBeGreaterThan(1.5);
    expect(open.packPouchY).toBeGreaterThan(open.packCubesY);
  });

  it('exponentially damps values toward target without overshoot', () => {
    const next = damp(0, 10, 6, 0.1);
    expect(next).toBeGreaterThan(0);
    expect(next).toBeLessThan(10);
    expect(damp(5, 10, 6, 0)).toBe(5);
  });

  it('detects software WebGL renderer strings accurately', () => {
    expect(isSoftwareWebGLRendererName('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))')).toBe(true);
    expect(isSoftwareWebGLRendererName('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true);
    expect(isSoftwareWebGLRendererName('ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Pro)')).toBe(false);
  });

  it('maps every studio mode to a valid camera preset', () => {
    (['ensemble', 'cube', 'pack', 'exploded'] as const).forEach((m) => {
      expect(CAMERA_PRESETS[modeDefaultCamera(m)]).toBeDefined();
    });
  });
});
