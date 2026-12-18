import { PalmMark } from './PalmMark';

/**
 * CSS/SVG intro (≤ 1.6 s): ember glow → palm stroke-draw → fill → gold sheen
 * → ring. The wordmark itself is rendered by HomeIntro on top of this layer.
 * Used for reduced data / low-end / no-WebGL, and when the 3D chunk is late.
 */
export function IntroFallback() {
  return (
    <div className="pc-fb" aria-hidden="true">
      <div className="pc-fb__glow" />
      <svg className="pc-fb__ring" viewBox="0 0 100 100" fill="none">
        <circle cx="50" cy="50" r="49.4" pathLength={1} strokeWidth="0.45" style={{ stroke: 'hsl(var(--gold))' }} />
        <circle cx="50" cy="50" r="47.6" pathLength={1} strokeWidth="0.25" opacity="0.5" style={{ stroke: 'hsl(var(--gold-hi))' }} />
      </svg>
      <div className="pc-fb__mark">
        <PalmMark className="pc-fb__svg" />
        <PalmMark className="pc-fb__sheen" filled={false} />
      </div>
    </div>
  );
}
