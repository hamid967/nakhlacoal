import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  Flame,
  Layers,
  Package,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { WebGLBoundary } from '@/components/WebGLBoundary';
import {
  createStudioScene,
  type StudioController,
} from '@/features/studio3d/createStudioScene';
import {
  computeIgnitionState,
  modeDefaultCamera,
  type CameraPresetId,
  type IgnitionStageKey,
  type StudioMode,
} from '@/features/studio3d/studioMath';

const MODE_LABELS: Array<{ id: StudioMode; ar: string; en: string; Icon: typeof Box }> = [
  { id: 'ensemble', ar: 'العرض الكامل', en: 'Ensemble', Icon: Eye },
  { id: 'cube', ar: 'مكعب الفحم', en: 'Cube', Icon: Box },
  { id: 'pack', ar: 'العبوة', en: 'Pack', Icon: Package },
  { id: 'exploded', ar: 'تفكيك', en: 'Exploded', Icon: Layers },
];

const CAMERA_LABELS: Array<{ id: CameraPresetId; ar: string; en: string }> = [
  { id: 'hero', ar: 'الواجهة', en: 'Hero' },
  { id: 'surface', ar: 'السطح', en: 'Surface' },
  { id: 'overhead', ar: 'علوي', en: 'Top' },
  { id: 'packaging', ar: 'العبوة', en: 'Box' },
];

const STAGE_TEXT: Record<IgnitionStageKey, { ar: string; en: string }> = {
  cold: { ar: 'بارد وجاهز', en: 'Cold · Unlit' },
  lighting: { ar: 'بداية التوقد', en: 'Igniting' },
  ember: { ar: 'جمر متوازن', en: 'Peak Ember' },
  ash: { ar: 'رماد أبيض خفيف', en: 'Settled Ash' },
};

function StudioFallback({ isAr }: { isAr: boolean }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-obsidian px-6 text-center text-obsidian-foreground">
      <Box className="mb-4 h-12 w-12 text-gold-hi" aria-hidden />
      <h1 className="font-display text-2xl font-bold sm:text-3xl">
        {isAr ? 'استوديو فحم النخلة ثلاثي الأبعاد' : 'Palm Charcoal 3D Studio'}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-obsidian-muted">
        {isAr
          ? 'جهازك أو متصفحك الحالي لا يدعم عرض WebGL ثلاثي الأبعاد. يمكنك استعراض صور ومواصفات فحم جوز الهند مباشرة.'
          : 'WebGL 3D rendering is unavailable on this browser or device. You can view the full product gallery and lab specs instead.'}
      </p>
      <Link to="/products/coconut" className="btn-gold mt-6">
        {isAr ? 'عرض منتج جوز الهند' : 'View Coconut Charcoal'}
      </Link>
    </div>
  );
}

function StudioViewport({ isAr }: { isAr: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<StudioController | null>(null);

  const [mode, setMode] = useState<StudioMode>('ensemble');
  const [preset, setPreset] = useState<CameraPresetId>('hero');
  const [ignition, setIgnition] = useState<number>(0.62);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [collapsed, setCollapsed] = useState<boolean>(false);

  const ignitionState = useMemo(() => computeIgnitionState(ignition), [ignition]);
  const stageLabel = isAr ? STAGE_TEXT[ignitionState.stageKey].ar : STAGE_TEXT[ignitionState.stageKey].en;
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  // Mount Three.js engine once inside an isolated ref container
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const ctrl = createStudioScene(mount, {
      mode: 'ensemble',
      ignition: 0.62,
      preset: 'hero',
      autoRotate: true,
    });
    controllerRef.current = ctrl;
    return () => {
      controllerRef.current = null;
      ctrl.dispose();
    };
  }, []);

  // Keyboard shortcut: H collapses/expands bottom dock, R resets view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setCollapsed((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        setPreset('hero');
        controllerRef.current?.resetView();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleMode = useCallback((next: StudioMode) => {
    setMode(next);
    const cam = modeDefaultCamera(next);
    setPreset(cam);
    controllerRef.current?.setMode(next);
    controllerRef.current?.setCameraPreset(cam);
  }, []);

  const handlePreset = useCallback((next: CameraPresetId) => {
    setPreset(next);
    controllerRef.current?.setCameraPreset(next);
  }, []);

  const handleIgnition = useCallback((value: number) => {
    setIgnition(value);
    controllerRef.current?.setIgnition(value);
  }, []);

  const handleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      controllerRef.current?.setAutoRotate(next);
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setMode('ensemble');
    setPreset('hero');
    setIgnition(0.62);
    controllerRef.current?.setMode('ensemble');
    controllerRef.current?.setIgnition(0.62);
    controllerRef.current?.resetView();
  }, []);

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative h-dvh w-screen overflow-hidden bg-obsidian text-obsidian-foreground select-none"
      data-studio-mode={mode}
      data-studio-temp={ignitionState.tempC}
      data-studio-preset={preset}
      data-studio-collapsed={collapsed ? 'true' : 'false'}
    >
      {/* Dedicated isolated WebGL canvas mount (outside React UI overlays) */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full"
        role="img"
        aria-label={
          isAr
            ? 'مشهد ثلاثي الأبعاد تفاعلي لعبوة ومكعب فحم جوز الهند من فحم النخلة'
            : 'Interactive 3D scene of the Palm Charcoal coconut cube and packaging'
        }
      />

      {/* Minimal Top Bar (solid translucent surface — zero backdrop-filter over WebGL) */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-start justify-between gap-3 p-4 sm:p-5">
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-brand-md border border-gold/25 bg-obsidian-2/90 px-4 py-2.5 shadow-luxe">
          <div className="flex items-center gap-3">
            <Link
              to="/products/coconut"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-hi hover:text-ivory transition-colors"
            >
              <BackArrow className="h-3.5 w-3.5" aria-hidden />
              {isAr ? 'المنتجات' : 'Products'}
            </Link>
            <span className="h-3 w-px bg-gold/25" aria-hidden />
            <span className="text-[11px] font-medium text-obsidian-muted tabular-nums" dir="ltr">
              {ignitionState.tempC}°C · {stageLabel}
            </span>
          </div>
          <h1 className="font-display text-base font-bold leading-tight text-obsidian-foreground sm:text-lg">
            {isAr ? 'استوديو فحم النخلة 3D' : 'Palm Charcoal 3D Studio'}
          </h1>
        </div>

        <Link
          to="/quote"
          className="pointer-events-auto inline-flex min-h-[40px] items-center justify-center rounded-brand-sm border border-gold/50 bg-obsidian-2/90 px-4 py-2 text-xs font-semibold text-gold-hi hover:border-gold-hi hover:bg-obsidian-3 transition-colors"
        >
          {isAr ? 'اطلب عرض سعر' : 'Request Quote'}
        </Link>
      </header>

      {/* Unified Collapsible Bottom Control Dock (zero side cards, zero backdrop-blur) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center px-3 pb-4 sm:pb-5">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-brand-sm border border-b-0 border-gold/30 bg-obsidian-2/95 px-3.5 py-1.5 text-[11px] font-semibold text-gold-hi hover:bg-obsidian-3 transition-colors"
        >
          {collapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden />
              {isAr ? 'إظهار التحكم' : 'Show Controls'}
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
              {isAr ? 'إخفاء التحكم' : 'Hide Controls'}
            </>
          )}
        </button>

        {!collapsed && (
          <div className="pointer-events-auto w-full max-w-[1140px] rounded-brand-md border border-gold/30 bg-obsidian-2/95 px-3.5 py-2.5 shadow-luxe sm:px-4">
            <div className="flex flex-col gap-2.5 lg:flex-row lg:flex-nowrap lg:items-center lg:justify-between lg:gap-4">
              {/* View Mode Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap" role="group" aria-label={isAr ? 'وضع العرض' : 'View mode'}>
                {MODE_LABELS.map(({ id, ar, en, Icon }) => {
                  const active = mode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleMode(id)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-brand-sm border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-gold bg-gold text-obsidian'
                          : 'border-gold/25 bg-obsidian/60 text-obsidian-foreground hover:border-gold/60'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden />
                      {isAr ? ar : en}
                    </button>
                  );
                })}
              </div>

              {/* Ignition Thermal Slider */}
              <div className="flex min-w-[210px] flex-1 items-center gap-2.5 lg:max-w-[280px]">
                <Flame className="h-4 w-4 shrink-0 text-ember-hi" aria-hidden />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <label htmlFor="studio-ignition-slider" className="whitespace-nowrap font-semibold text-obsidian-foreground">
                      {isAr ? 'مرحلة الاشتعال' : 'Ignition Stage'}
                    </label>
                    <span className="font-mono text-[11px] tabular-nums whitespace-nowrap text-gold-hi" dir="ltr">
                      {Math.round(ignition * 100)}% · {ignitionState.tempC}°C
                    </span>
                  </div>
                  <input
                    id="studio-ignition-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.01}
                    value={ignition}
                    onChange={(e) => handleIgnition(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-gold"
                  />
                </div>
              </div>

              {/* Camera Presets + Utility Icons */}
              <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap">
                {CAMERA_LABELS.map((c) => {
                  const active = preset === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handlePreset(c.id)}
                      aria-pressed={active}
                      className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-brand-sm border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'border-gold-hi/80 bg-obsidian-3 text-gold-hi'
                          : 'border-gold/20 bg-transparent text-obsidian-muted hover:border-gold/50 hover:text-obsidian-foreground'
                      }`}
                    >
                      {isAr ? c.ar : c.en}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleAutoRotate}
                  aria-pressed={autoRotate}
                  aria-label={isAr ? 'تبديل الدوران التلقائي' : 'Toggle auto-rotate'}
                  title={isAr ? 'تدوير تلقائي' : 'Auto-rotate'}
                  className={`inline-flex h-[34px] w-[34px] items-center justify-center rounded-brand-sm border transition-colors ${
                    autoRotate
                      ? 'border-gold/70 bg-obsidian-3 text-gold-hi'
                      : 'border-gold/20 text-obsidian-muted hover:text-obsidian-foreground'
                  }`}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label={isAr ? 'إعادة ضبط المنظور' : 'Reset camera view'}
                  title={isAr ? 'إعادة ضبط (R)' : 'Reset (R)'}
                  className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-brand-sm border border-gold/20 text-obsidian-muted hover:border-gold/50 hover:text-obsidian-foreground transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function canCreateWebGLContext(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (new URLSearchParams(window.location.search).has('noWebGL')) return false;
    const canvas = document.createElement('canvas');
    const gl =
      (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (canvas.getContext('webgl') as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export default function Studio3D() {
  const { i18n } = useTranslation();
  const isAr = !(i18n?.language || 'ar').toLowerCase().startsWith('en');
  const webglOk = useMemo(() => canCreateWebGLContext(), []);

  return (
    <>
      <SEO
        title={
          isAr
            ? 'استوديو فحم النخلة ثلاثي الأبعاد | معاينة مكعب الفحم والعبوة'
            : 'Palm Charcoal 3D Studio | Interactive Cube & Pack Viewer'
        }
        description={
          isAr
            ? 'استكشف عبوة ومكعب فحم جوز الهند من فحم النخلة بتقنية ثلاثية الأبعاد تفاعلية مع محاكاة مراحل الاشتعال والتشريح الداخلي.'
            : 'Explore Palm Charcoal coconut cubes and luxury packaging in interactive 3D with ignition stage simulation and exploded view.'
        }
        path="/studio-3d"
      />
      {webglOk ? (
        <WebGLBoundary fallback={<StudioFallback isAr={isAr} />}>
          <StudioViewport isAr={isAr} />
        </WebGLBoundary>
      ) : (
        <StudioFallback isAr={isAr} />
      )}
    </>
  );
}
