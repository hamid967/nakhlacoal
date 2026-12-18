import { useId } from 'react';

/**
 * Inline copy of src/assets/brand/icons/palm-mark.svg (viewBox 0 0 64 64),
 * used for the DOM curtain / CSS fallback. The 3D scene parses the original
 * file with SVGLoader, so the two stay in step if the brand file changes shape.
 */
export const PALM_TRUNK = 'M32 58V32';
export const PALM_FRONDS = [
  'M32 32c-6-10-16-12-24-10 4 8 14 14 24 10Z',
  'M32 32c6-10 16-12 24-10-4 8-14 14-24 10Z',
  'M32 28c-4-8-12-12-20-11 3 7 11 12 20 11Z',
  'M32 28c4-8 12-12 20-11-3 7-11 12-20 11Z',
  'M32 24c-2-6-8-10-14-10 2 6 8 10 14 10Z',
  'M32 24c2-6 8-10 14-10-2 6-8 10-14 10Z',
];

type Props = { className?: string; filled?: boolean };

export function PalmMark({ className, filled = true }: Props) {
  const uid = useId().replace(/:/g, '');
  const grad = `pc-gold-${uid}`;
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={grad} x1="12" y1="10" x2="52" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: 'hsl(var(--gold-hi))' }} />
          <stop offset="0.45" style={{ stopColor: 'hsl(var(--gold))' }} />
          <stop offset="1" style={{ stopColor: 'hsl(var(--gold-lo))' }} />
        </linearGradient>
      </defs>
      <g className="pc-mark-fill" fill={filled ? `url(#${grad})` : 'none'} fillOpacity={0.16}>
        {PALM_FRONDS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g className="pc-mark-stroke" stroke={`url(#${grad})`} strokeWidth={1.6}>
        <path d={PALM_TRUNK} pathLength={1} />
        {PALM_FRONDS.map((d) => (
          <path key={d} d={d} pathLength={1} />
        ))}
      </g>
      <circle className="pc-mark-dot" cx="32" cy="20" r="1.6" fill={`url(#${grad})`} />
    </svg>
  );
}
