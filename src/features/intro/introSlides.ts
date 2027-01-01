/**
 * Constants for the light 4-second intro (the fallback for the 15-second 3D
 * film in cinematicTimeline.ts) and the copy shared by both.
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
    soundOn: 'تشغيل الصوت',
    soundOff: 'إيقاف الصوت',
    tagline: 'جمرة تليق بمجلسك',
  },
  en: {
    dialog: 'Palm Charcoal intro',
    skip: 'Skip',
    soundOn: 'Turn sound on',
    soundOff: 'Turn sound off',
    tagline: 'An ember worthy of your majlis',
  },
} as const;
