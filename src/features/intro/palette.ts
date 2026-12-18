/**
 * Literal colours for the three.js scene (WebGL can't read CSS custom properties).
 * This is the ONLY file in the intro allowed to hold raw hex; each value mirrors
 * a token in src/index.css. DOM/CSS code must use hsl(var(--token)) instead.
 */
export const INTRO_PALETTE = {
  coal: '#0B0A08', //        --dark
  charcoal: '#151311', //    charcoal-cube albedo (just above --dark)
  goldPolished: '#D9BC6E', // polished wire (between --gold and --gold-hi, reads true under ACES)
  goldSatin: '#B09257', //   satin frond body
  goldHi: '#E6C985', //      --gold-hi (rim light)
  sheen: '#FFE7B0', //       moving specular sweep
  emberHi: '#E8834F', //     --ember-hi (fire under the pile)
  parchment: '#F3ECDD', //   --dark-foreground (ambient tint)
} as const;
