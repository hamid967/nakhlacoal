/**
 * Constants and copy for the 4-second single-scene home intro:
 * "From ember to palm" (من الجمرة إلى النخلة).
 *
 * Only the approved tagline and skip label appear visually.
 */
export const INTRO_TIMING = {
  emberEndMs: 1000,
  gatherEndMs: 2400,
  logoEndMs: 3400,
  totalMs: 4000,
  revealMs: 600,
  skipExitMs: 300,
  reducedHoldMs: 1500,
  reducedFadeMs: 300,
  watchdogBufferMs: 1500,
} as const;

export const INTRO_COPY = {
  ar: {
    dialog: 'مقدمة فحم النخلة',
    skip: 'تخطي',
    tagline: 'جمرة تليق بمجلسك',
  },
  en: {
    dialog: 'Palm Charcoal intro',
    skip: 'Skip',
    tagline: 'An ember worthy of your majlis',
  },
} as const;
