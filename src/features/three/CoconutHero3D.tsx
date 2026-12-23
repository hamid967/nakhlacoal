import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Expand, Flame, Layers, Pause, Play, RotateCw } from 'lucide-react';
import { CoconutHeroEngine } from './coconutStage';

export interface CoconutHero3DProps {
  posterSrc: string;
  posterLabel: string;
  isAr: boolean;
}

/**
 * Interactive Luxury 3D Coconut Charcoal Showcase for the Home page.
 * Renders an isolated WebGL studio plinth with the Al Nakhla 1kg packaging box
 * (live-synced to whichever of the 7 posters is selected), hammered-bronze ember dish
 * with glowing 26mm coconut charcoal cubes, natural halved coconut shell, official
 * SAIP trademark medallion, satin-steel tongs, and rising golden ember sparks.
 */
export default function CoconutHero3D({ posterSrc, posterLabel, isAr }: CoconutHero3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CoconutHeroEngine | null>(null);
  const initialPosterRef = useRef(posterSrc);

  const [exploded, setExploded] = useState(false);
  const [emberHigh, setEmberHigh] = useState(true);
  const [autoRotate, setAutoRotate] = useState(true);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [failed, setFailed] = useState(false);

  // Initialize Three.js engine once; zero React re-renders during render loop
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    try {
      const engine = new CoconutHeroEngine(host, initialPosterRef.current, () => {
        setHasInteracted(true);
      });
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch {
      setFailed(true);
      return undefined;
    }
  }, []);

  // Live-update 3D box artwork when the user selects any of the 7 coconut posters
  useEffect(() => {
    engineRef.current?.setPoster(posterSrc);
  }, [posterSrc]);

  useEffect(() => {
    engineRef.current?.setExplode(exploded ? 1 : 0);
  }, [exploded]);

  useEffect(() => {
    engineRef.current?.setHeat(emberHigh ? 0.9 : 0.14);
  }, [emberHigh]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate]);

  if (failed) {
    return (
      <div className="relative h-full w-full bg-[#0d0b09]">
        <img
          src={posterSrc}
          alt={posterLabel}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none overflow-hidden bg-[#0B120F]">
      {/* Isolated WebGL canvas host */}
      <div
        ref={hostRef}
        className="h-full w-full touch-pan-y"
        role="img"
        aria-label={
          isAr
            ? `نموذج ثلاثي الأبعاد فاخر لفحم النخلة الأصلي من قشر جوز الهند — ${posterLabel}`
            : `Luxury 3D showcase of Original Al Nakhla 100% Coconut Charcoal — ${posterLabel}`
        }
      />

      {/* Quiet top-start drag hint that fades once the user orbits */}
      {!hasInteracted && (
        <div className="pointer-events-none absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-brand-sm border border-gold/30 bg-[#0B120F]/95 px-2.5 py-1 text-[11px] font-medium text-[#EBD293]">
          <RotateCw className="h-3 w-3 text-[#D4AF5A]" aria-hidden />
          <span>{isAr ? 'اسحب للدوران 360°' : 'Drag to orbit 360°'}</span>
        </div>
      )}

      {/* Compact luxury control dock pinned cleanly at bottom edge (zero backdrop-filter over WebGL) */}
      <div className="absolute inset-x-2.5 bottom-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-brand-sm border border-gold/30 bg-[#0B120F]/95 px-2 py-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            aria-pressed={exploded}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
              exploded
                ? 'bg-[#D4AF5A] text-[#0B120F]'
                : 'text-[#EBD293] hover:bg-[#192820]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden />
            <span>{isAr ? 'تفكيك' : 'Explode'}</span>
          </button>

          <button
            type="button"
            onClick={() => setEmberHigh((v) => !v)}
            aria-pressed={emberHigh}
            className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition ${
              emberHigh
                ? 'bg-[#3C1E10] text-[#FFB668]'
                : 'text-[#A8B8B0] hover:bg-[#192820]'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden />
            <span>{isAr ? 'جمر' : 'Ember'}</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            aria-pressed={autoRotate}
            aria-label={
              autoRotate
                ? isAr
                  ? 'إيقاف الدوران التلقائي'
                  : 'Pause auto-rotate'
                : isAr
                  ? 'تشغيل الدوران التلقائي'
                  : 'Resume auto-rotate'
            }
            className="inline-flex h-7 w-7 items-center justify-center rounded text-[#EBD293] transition hover:bg-[#192820]"
          >
            {autoRotate ? (
              <Pause className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Play className="h-3.5 w-3.5" aria-hidden />
            )}
          </button>
        </div>

        <Link
          to="/showroom"
          className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#D4AF5A] transition hover:bg-[#192820] hover:text-[#F4DE9D]"
        >
          <Expand className="h-3 w-3" aria-hidden />
          <span>{isAr ? 'المعرض 3D' : 'Showroom'}</span>
        </Link>
      </div>
    </div>
  );
}
