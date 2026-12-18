/**
 * Shared framing maths for the intro, so the 3D mark (canvas) and the DOM
 * wordmark / CSS fallback line up on every aspect ratio. No three.js here.
 */
export const INTRO_FOV = 35;
export const FINAL_CAM_Z = 7.0;
export const MARK_Y = 0.2; // world y of the palm mark centre at lock-up
export const MARK_H = 1.55; // world height of the extruded mark
export const MARK_LIFT = 0.16; // mark sits slightly above the ring centre; the coal pile fills the base
export const PILE_Y = -0.86; // centre height of the charcoal pile inside the ring
export const RING_R = 1.32; // world radius of the drawn gold ring

const TAN_HALF = Math.tan(((INTRO_FOV / 2) * Math.PI) / 180);

export type IntroLayout = {
  /** camera distance multiplier so the ring always fits horizontally */
  k: number;
  /** NDC y (−1..1, up) where the mark centre sits */
  markNdc: number;
  /** CSS: mark centre, % from the top of the viewport */
  markTopPct: number;
  /** CSS: ring diameter as % of viewport height (2R / 2hh) */
  ringPctH: number;
  /** CSS: mark height as % of viewport height */
  markPctH: number;
  /** CSS: top of the wordmark block, % from the top */
  wordmarkTopPct: number;
};

export function introLayout(width: number, height: number): IntroLayout {
  const aspect = Math.max(0.3, width / Math.max(1, height));
  // ring diameter + margin must fit in the frustum width at the final distance
  const needHalfW = RING_R + 0.55;
  const k = Math.max(1, needHalfW / (FINAL_CAM_Z * TAN_HALF * aspect));
  const markNdc = aspect >= 1 ? 0.27 : 0.24;
  const hh = FINAL_CAM_Z * k * TAN_HALF; // half-height of view at the mark plane
  const ringBottomNdc = markNdc - RING_R / hh;
  return {
    k,
    markNdc,
    markTopPct: ((1 - markNdc) / 2) * 100,
    ringPctH: (RING_R / hh) * 100,
    markPctH: (MARK_H / (2 * hh)) * 100,
    wordmarkTopPct: ((1 - ringBottomNdc) / 2) * 100 + (aspect >= 1 ? 1.5 : 2.5),
  };
}
