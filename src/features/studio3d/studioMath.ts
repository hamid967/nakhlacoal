/**
 * Pure, framework-free math and state logic for the Palm Charcoal 3D Studio.
 * Decoupled so it can be unit-tested directly with Vitest.
 */

export type StudioMode = 'ensemble' | 'cube' | 'pack' | 'exploded';
export type CameraPresetId = 'hero' | 'surface' | 'overhead' | 'packaging';
export type IgnitionStageKey = 'cold' | 'lighting' | 'ember' | 'ash';

export interface Vec3Tuple {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CameraPreset {
  readonly id: CameraPresetId;
  readonly position: Vec3Tuple;
  readonly target: Vec3Tuple;
}

export interface IgnitionState {
  readonly progress: number;
  readonly stageKey: IgnitionStageKey;
  /** Approximate physical surface temperature in Celsius (24 → 750 → 390). */
  readonly tempC: number;
  /** 0..1 emissive intensity driving ember shader cracks and point light. */
  readonly emberIntensity: number;
  /** 0..1 white-gray mineral ash veil creeping over cube edges after peak burn. */
  readonly ashCoverage: number;
  /** 0..1 rising ember spark activity rate. */
  readonly sparkRate: number;
}

export interface ExplodeOffsets {
  readonly cubeY: number;
  readonly coreY: number;
  readonly coreScale: number;
  readonly ashCapY: number;
  readonly packLidAngle: number;
  readonly packPouchY: number;
  readonly packCubesY: number;
  readonly packCollarY: number;
  readonly pedestalRingY: number;
}

export const CAMERA_PRESETS: Record<CameraPresetId, CameraPreset> = {
  hero: {
    id: 'hero',
    position: { x: 2.65, y: 1.92, z: 4.55 },
    target: { x: -0.02, y: 0.72, z: 0.02 },
  },
  surface: {
    id: 'surface',
    position: { x: 1.72, y: 1.36, z: 2.85 },
    target: { x: 0.0, y: 0.44, z: 0.0 },
  },
  overhead: {
    id: 'overhead',
    position: { x: 0.18, y: 4.75, z: 2.05 },
    target: { x: 0.0, y: 0.45, z: 0.0 },
  },
  packaging: {
    id: 'packaging',
    position: { x: 1.48, y: 1.28, z: 3.15 },
    target: { x: 0.0, y: 0.80, z: 0.0 },
  },
};

/** Pulls camera back gracefully on narrow portrait viewports so hero props never clip horizontally. */
export function portraitDistanceScale(aspect: number): number {
  if (!Number.isFinite(aspect) || aspect <= 0) return 1;
  if (aspect >= 1.15) return 1;
  return Math.min(2.35, Math.max(1, 1.24 / Math.max(0.42, aspect)));
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return value <= 0 ? 0 : value >= 1 ? 1 : value;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent exponential damping. */
export function damp(current: number, target: number, lambda: number, dt: number): number {
  if (!Number.isFinite(dt) || dt <= 0) return current;
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function isSoftwareWebGLRendererName(rendererName: string): boolean {
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
}

/**
 * Maps a normalized ignition slider (0..1) into physically believable thermal,
 * glow, ash, and spark states for premium coconut-shell charcoal.
 */
export function computeIgnitionState(rawProgress: number): IgnitionState {
  const p = clamp01(rawProgress);

  let stageKey: IgnitionStageKey = 'cold';
  if (p >= 0.78) stageKey = 'ash';
  else if (p >= 0.42) stageKey = 'ember';
  else if (p >= 0.14) stageKey = 'lighting';

  // Temperature climbs rapidly to 750°C around 62% then mellows toward 390°C ash.
  const rise = smoothstep(0.05, 0.62, p);
  const cool = smoothstep(0.66, 1.0, p);
  const tempC = Math.round(24 + rise * 726 - cool * 360);

  // Ember glow peaks strongly across 0.48..0.75, remains warm underneath ash.
  const glowRise = smoothstep(0.08, 0.56, p);
  const glowCool = smoothstep(0.68, 1.0, p);
  const emberIntensity = clamp01(glowRise * (1 - glowCool * 0.62));

  // Coconut charcoal produces minimal fine light-gray ash late in the burn.
  const ashCoverage = clamp01(smoothstep(0.46, 0.98, p) * 0.92);

  // Soft golden sparks lift mostly while lighting & during peak ember heat.
  const sparkIn = smoothstep(0.16, 0.48, p);
  const sparkOut = smoothstep(0.74, 0.98, p);
  const sparkRate = clamp01(sparkIn * (1 - sparkOut * 0.85));

  return {
    progress: p,
    stageKey,
    tempC,
    emberIntensity,
    ashCoverage,
    sparkRate,
  };
}

/**
 * Computes exploded-view layer offsets so users can inspect the charcoal core,
 * ash layer, carton lid, gold collar, inner foil pouch, and stacked cubes.
 */
export function computeExplodeOffsets(rawExplode: number): ExplodeOffsets {
  const e = clamp01(rawExplode);
  return {
    cubeY: e * 0.46,
    coreY: e * 0.04,
    coreScale: 0.66 + e * 0.14,
    ashCapY: e * 0.56,
    packLidAngle: e * Math.PI * 0.68,
    packPouchY: e * 0.76,
    packCubesY: e * 0.36,
    packCollarY: -e * 0.04,
    pedestalRingY: e * 0.045,
  };
}

/** Default target camera preset when switching studio modes. */
export function modeDefaultCamera(mode: StudioMode): CameraPresetId {
  switch (mode) {
    case 'cube':
      return 'surface';
    case 'pack':
      return 'packaging';
    case 'exploded':
      return 'hero';
    case 'ensemble':
    default:
      return 'hero';
  }
}
