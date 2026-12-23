import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  ExternalLink,
  Flame,
  Images,
  Layers,
  Pause,
  Play,
  ShoppingCart,
  X,
  ZoomIn,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { BrandLogo } from '@/components/BrandLogo';
import { LanguageToggle } from '@/components/LanguageToggle';
import { hasWebGL } from '@/lib/hasWebGL';
import { trademarks } from '@/data/trademarks';
import { COCONUT_ORIGINAL_LIST } from '@/data/coconutOriginalGallery';
import { imgUrl, visibleImages } from '@/data/alNakhlaProduct';
import { useCart } from '@/contexts/CartContext';
import ShowroomShopBar from '@/features/three/ShowroomShopBar';
import {
  PalmShowroomEngine,
  type CameraPresetId,
  type LightingMood,
} from '@/features/three/sceneEngine';
import type { InspectablePartMeta, ShowroomModelId } from '@/features/three/models';

const MODELS: Array<{ id: ShowroomModelId; ar: string; en: string }> = [
  { id: 'gallery', ar: 'العلامات والمنتجات', en: 'Brands & Packs' },
  { id: 'productsWall', ar: 'جدار الصور 3D', en: '3D Photo Wall' },
  { id: 'mabkhara', ar: 'المبخرة الملكية', en: 'Royal Mabkhara' },
  { id: 'hookah', ar: 'مكعبات المعسل', en: 'Hookah Cubes' },
  { id: 'exportBox', ar: 'صندوق التصدير', en: 'Export Box' },
];

const MOODS: Array<{ id: LightingMood; ar: string; en: string; swatch: string }> = [
  { id: 'majlis', ar: 'مجلس ليلي', en: 'Majlis Noir', swatch: '#143126' },
  { id: 'warmGold', ar: 'استوديو دافئ', en: 'Warm Gold', swatch: '#8F642B' },
  { id: 'lab', ar: 'مختبر الجودة', en: 'Quality Lab', swatch: '#3B5366' },
];

const CAMERAS: Array<{ id: CameraPresetId; ar: string; en: string }> = [
  { id: 'hero', ar: 'منظور', en: 'Hero' },
  { id: 'front', ar: 'أمامي', en: 'Front' },
  { id: 'top', ar: 'علوي', en: 'Top' },
  { id: 'detail', ar: 'تفصيل', en: 'Detail' },
];

type MediaTab = 'trademarks' | 'coconut' | 'incense';

interface LightboxItem {
  src: string;
  titleAr: string;
  titleEn: string;
  subAr: string;
  subEn: string;
  lightBg?: boolean;
  linkTo?: string;
}

const TOUR_STOPS: Array<{
  model: ShowroomModelId;
  camera: CameraPresetId;
  mood: LightingMood;
  explode: number;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
}> = [
  {
    model: 'gallery',
    camera: 'hero',
    mood: 'majlis',
    explode: 0,
    titleAr: 'العلامات التجارية الخمس المسجلة',
    titleEn: 'Five Registered Saudi Trademarks',
    captionAr: 'فحم النخلة، نخلان، المركاز، النخلتين، وباعشن — ملكية فكرية موثّقة لدى الهيئة السعودية.',
    captionEn: 'Palm Charcoal, Nakhlan, Al-Markaz, Al-Nakhlatain & Baashen — officially registered in KSA.',
  },
  {
    model: 'mabkhara',
    camera: 'detail',
    mood: 'warmGold',
    explode: 0,
    titleAr: 'المبخرة الملكية — فحم النخلة للبخور',
    titleEn: 'Royal Mabkhara — Quick-Light Incense Coal',
    captionAr: '80 قرصاً سريع الاشتعال خلال 10 ثوانٍ بدون رائحة أو دخان يحافظ على نقاء العود.',
    captionEn: '80 quick-light discs igniting in 10 seconds with zero odor to preserve pure oud aroma.',
  },
  {
    model: 'hookah',
    camera: 'detail',
    mood: 'majlis',
    explode: 18,
    titleAr: 'مكعبات فحم جوز الهند الفاخر للمعسل',
    titleEn: 'Premium Coconut Shisha Cubes',
    captionAr: 'فحم قشر جوز الهند الطبيعي 100% — اشتعال ثابت لأكثر من 90 دقيقة ورماد أبيض أقل من 2%.',
    captionEn: '100% natural coconut shell charcoal — 90+ min steady burn with under 2% white ash.',
  },
  {
    model: 'exportBox',
    camera: 'front',
    mood: 'lab',
    explode: 24,
    titleAr: 'تعبئة التصدير الدولي والجملة (OEM)',
    titleEn: 'Global Export & OEM Packaging',
    captionAr: 'كرتون تصدير مقوّى ومقاوم للرطوبة مطابق لمواصفات SASO و ISO 9001 للشحن البحري.',
    captionEn: 'Reinforced moisture-resistant export cartons compliant with SASO & ISO 9001 sea freight.',
  },
  {
    model: 'productsWall',
    camera: 'hero',
    mood: 'warmGold',
    explode: 0,
    titleAr: 'معرض العبوات الأصلية والصور الواقعية',
    titleEn: 'Authentic Product Pack Gallery',
    captionAr: 'استعرض جميع العبوات الأصلية وأضف الكمية المطلوبة مباشرة إلى سلتك من الأسفل.',
    captionEn: 'Inspect authentic packs and add your preferred quantity directly to your cart below.',
  },
];

export default function Showroom3D() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const BackArrow = isAr ? ArrowRight : ArrowLeft;
  const { count: cartCount, setOpen: setCartOpen } = useCart();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PalmShowroomEngine | null>(null);

  const incenseGallery = useMemo(() => visibleImages(), []);
  const totalMediaCount = trademarks.length + COCONUT_ORIGINAL_LIST.length + incenseGallery.length;

  const [webglSupported] = useState(() => hasWebGL());
  const [model, setModel] = useState<ShowroomModelId>('gallery');
  const [explode, setExplode] = useState(0);
  const [heat, setHeat] = useState(78);
  const [mood, setMood] = useState<LightingMood>('majlis');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [autoRotate, setAutoRotate] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [inspectedPart, setInspectedPart] = useState<InspectablePartMeta | null>(null);

  const [mediaOpen, setMediaOpen] = useState(false);
  const [mediaTab, setMediaTab] = useState<MediaTab>('trademarks');
  const [lightboxItem, setLightboxItem] = useState<LightboxItem | null>(null);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const applyTourStop = (index: number) => {
    const safeIdx = ((index % TOUR_STOPS.length) + TOUR_STOPS.length) % TOUR_STOPS.length;
    const stop = TOUR_STOPS[safeIdx];
    setTourStep(safeIdx);
    setModel(stop.model);
    setCameraPreset(stop.camera);
    setMood(stop.mood);
    setExplode(stop.explode);
    setAutoRotate(true);
    engineRef.current?.setModel(stop.model);
    engineRef.current?.setMood(stop.mood);
    engineRef.current?.setExplode(stop.explode / 100);
    engineRef.current?.setCameraPreset(stop.camera);
    engineRef.current?.setAutoRotate(true);
  };

  // Advance guided tour automatically every 6.5s while active
  useEffect(() => {
    if (!tourActive || mediaOpen || Boolean(lightboxItem)) return;
    const timer = window.setInterval(() => {
      setTourStep((prev) => {
        const next = (prev + 1) % TOUR_STOPS.length;
        const stop = TOUR_STOPS[next];
        setModel(stop.model);
        setCameraPreset(stop.camera);
        setMood(stop.mood);
        setExplode(stop.explode);
        engineRef.current?.setModel(stop.model);
        engineRef.current?.setMood(stop.mood);
        engineRef.current?.setExplode(stop.explode / 100);
        engineRef.current?.setCameraPreset(stop.camera);
        engineRef.current?.setAutoRotate(true);
        return next;
      });
    }, 6500);
    return () => window.clearInterval(timer);
  }, [tourActive, mediaOpen, lightboxItem]);

  // Initialize Three.js engine once in isolated ref container
  useEffect(() => {
    if (!webglSupported || !canvasMountRef.current) return;
    const engine = new PalmShowroomEngine(canvasMountRef.current, {
      onPartInspect: (part) => setInspectedPart(part),
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [webglSupported]);

  // Keyboard shortcuts: H toggles Zen mode; Escape closes lightbox/gallery modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        if (lightboxItem) {
          setLightboxItem(null);
          return;
        }
        if (mediaOpen) {
          setMediaOpen(false);
          return;
        }
        if (tourActive) {
          setTourActive(false);
          return;
        }
        if (inspectedPart) {
          setInspectedPart(null);
        }
        return;
      }
      if ((e.key === 'h' || e.key === 'H') && !mediaOpen && !lightboxItem) {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxItem, mediaOpen, inspectedPart, tourActive]);

  const handleToggleTour = () => {
    if (tourActive) {
      setTourActive(false);
    } else {
      setInspectedPart(null);
      setTourActive(true);
      applyTourStop(0);
    }
  };

  const handleModelChange = (id: ShowroomModelId) => {
    setTourActive(false);
    setModel(id);
    setCameraPreset('hero');
    engineRef.current?.setModel(id);
  };

  const handleExplodeChange = (val: number) => {
    setExplode(val);
    engineRef.current?.setExplode(val / 100);
  };

  const handleHeatChange = (val: number) => {
    setHeat(val);
    engineRef.current?.setHeat(val / 100);
  };

  const handleMoodChange = (nextMood: LightingMood) => {
    setMood(nextMood);
    engineRef.current?.setMood(nextMood);
  };

  const handleCameraPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    engineRef.current?.setCameraPreset(preset);
  };

  const handleToggleRotate = () => {
    setAutoRotate((prev) => {
      const next = !prev;
      engineRef.current?.setAutoRotate(next);
      return next;
    });
  };

  const tempC = Math.round(25 + (heat / 100) * 725);
  const currentTourStop = TOUR_STOPS[tourStep];

  return (
    <>
      <SEO
        title={
          isAr
            ? 'المعرض ثلاثي الأبعاد — العلامات المسجلة والمنتجات | فحم النخلة'
            : '3D Showroom — Registered Trademarks & Products | Palm Charcoal'
        }
        description={
          isAr
            ? 'استكشف معرض فحم النخلة ثلاثي الأبعاد: العلامات التجارية الخمس المسجلة، عبوات فحم النخلة الأصلي للبخور وجوز الهند، والمبخرة الملكية بتقنية تفاعلية.'
            : 'Explore the interactive 3D Palm Charcoal Showroom featuring all 5 registered trademarks, authentic product packs, Royal Mabkhara, and Hookah Cubes.'
        }
        path="/showroom"
      />

      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="relative h-screen w-screen overflow-hidden bg-[#0B120F] text-[#FBF8F1] select-none"
      >
        {/* Dedicated isolated WebGL canvas container (never re-mounted on HUD updates) */}
        {webglSupported ? (
          <div
            ref={canvasMountRef}
            className="fixed inset-0 h-screen w-screen"
            aria-label={isAr ? 'معرض فحم النخلة ثلاثي الأبعاد' : 'Palm Charcoal 3D Viewport'}
          />
        ) : (
          <div className="fixed inset-0 overflow-y-auto bg-[#0B120F] px-6 pb-16 pt-20">
            <div className="mx-auto max-w-5xl">
              <div className="rounded-sm border border-[#CFA94F]/30 bg-[#111B16] p-6 text-center">
                <h1 className="font-display text-2xl text-[#EBD293]">
                  {isAr ? 'معرض العلامات والمنتجات — فحم النخلة' : 'Brands & Products Showroom'}
                </h1>
                <p className="mt-2 text-sm text-[#C7D1CC]">
                  {isAr
                    ? 'العرض ثلاثي الأبعاد غير مدعوم في هذا المتصفح، يمكنك استعراض صور العلامات التجارية الخمس والمنتجات الأصلية أدناه.'
                    : 'WebGL 3D view is unavailable on this browser. Browse our 5 registered trademarks and authentic product photography below.'}
                </p>
              </div>

              <h2 className="mt-8 font-display text-xl text-[#EBD293]">
                {isAr ? 'العلامات التجارية المسجلة (5)' : 'Registered Trademarks (5)'}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                {trademarks.map((tm) => (
                  <div
                    key={tm.id}
                    className="rounded-sm border border-[#CFA94F]/25 bg-[#111B16] p-3 text-center"
                  >
                    <div className="aspect-square rounded-sm bg-[#FBF8F1] p-3">
                      <img
                        src={tm.image}
                        alt={isAr ? tm.nameAr : tm.nameEn}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="mt-2 text-xs font-semibold text-[#F5E8C7]">
                      {isAr ? tm.nameAr : tm.nameEn}
                    </p>
                    <p className="font-mono text-[10px] text-[#CFA94F]" dir="ltr">
                      #{tm.registrationNo}
                    </p>
                  </div>
                ))}
              </div>

              <h2 className="mt-8 font-display text-xl text-[#EBD293]">
                {isAr ? 'صور المنتجات الأصلية' : 'Authentic Product Gallery'}
              </h2>
              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                {COCONUT_ORIGINAL_LIST.map((poster) => (
                  <div
                    key={poster.id}
                    className="overflow-hidden rounded-sm border border-[#CFA94F]/25 bg-[#111B16]"
                  >
                    <div className="aspect-[3/4] bg-[#0B0F0D]">
                      <img
                        src={poster.src}
                        alt={isAr ? poster.labelAr : poster.labelEn}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <p className="p-2.5 text-xs font-medium text-[#F5E8C7]">
                      {isAr ? poster.labelAr : poster.labelEn}
                    </p>
                  </div>
                ))}
                {incenseGallery.map((photo) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-sm border border-[#CFA94F]/25 bg-[#111B16]"
                  >
                    <div className="aspect-square bg-[#0B0F0D]">
                      <img
                        src={imgUrl(photo.file, 800, 'webp')}
                        alt={isAr ? photo.alt.ar : photo.alt.en}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <p className="p-2.5 text-xs font-medium text-[#F5E8C7]">
                      {isAr ? photo.label.ar : photo.label.en}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Minimal Top Header Bar (solid/rgba surfaces, zero backdrop-filter over WebGL) */}
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="pointer-events-auto flex items-center gap-2">
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#CFA94F]/30 bg-[#0D1612]/95 px-3 text-xs font-medium text-[#F5E8C7] transition-colors hover:border-[#E6C985] hover:text-[#EBD293]"
            >
              <BackArrow className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'الرئيسية' : 'Home'}</span>
            </Link>
            <div className="hidden items-center gap-2.5 rounded-sm border border-[#CFA94F]/25 bg-[#0D1612]/92 px-3 py-1.5 md:flex">
              <BrandLogo eager variant="badge" width={28} height={28} alt="" className="h-7 w-7" />
              <span className="font-display text-sm font-bold tracking-wide text-[#FBF8F1]">
                {isAr ? 'معرض فحم النخلة 3D' : 'Palm Charcoal 3D'}
              </span>
            </div>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            {webglSupported && (
              <button
                type="button"
                onClick={handleToggleTour}
                aria-pressed={tourActive}
                className={`inline-flex h-10 items-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                  tourActive
                    ? 'border-[#E6C985] bg-[#CFA94F] text-[#0B120F]'
                    : 'border-[#CFA94F]/45 bg-[#122019]/95 text-[#EBD293] hover:border-[#E6C985] hover:bg-[#192D23]'
                }`}
              >
                <Compass className="h-3.5 w-3.5" aria-hidden />
                <span className="hidden sm:inline">
                  {tourActive
                    ? isAr
                      ? 'إيقاف الجولة'
                      : 'Stop Tour'
                    : isAr
                      ? 'جولة تلقائية'
                      : 'Guided Tour'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMediaOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#CFA94F]/45 bg-[#122019]/95 px-3 text-xs font-semibold text-[#EBD293] transition-colors hover:border-[#E6C985] hover:bg-[#192D23]"
            >
              <Images className="h-3.5 w-3.5 text-[#CFA94F]" aria-hidden />
              <span className="hidden md:inline">
                {isAr
                  ? `العلامات والمنتجات (${totalMediaCount})`
                  : `Brands & Photos (${totalMediaCount})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={isAr ? 'فتح السلة' : 'Open cart'}
              className="relative inline-flex h-10 items-center gap-1.5 rounded-sm border border-[#CFA94F]/45 bg-[#122019]/95 px-3 text-xs font-semibold text-[#EBD293] transition-colors hover:border-[#E6C985] hover:bg-[#192D23]"
            >
              <ShoppingCart className="h-4 w-4 text-[#CFA94F]" aria-hidden />
              <span className="hidden sm:inline">{isAr ? 'السلة' : 'Cart'}</span>
              {cartCount > 0 && (
                <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[#CFA94F] px-1 font-mono text-[10px] font-bold text-[#0B120F]">
                  {cartCount}
                </span>
              )}
            </button>

            <div className="rounded-sm border border-[#CFA94F]/25 bg-[#0D1612]/95 p-0.5">
              <LanguageToggle compact />
            </div>
          </div>
        </header>

        {/* Guided Tour Floating Caption Strip (top-center, unobtrusive, zero backdrop-filter) */}
        {tourActive && !mediaOpen && !lightboxItem && (
          <div
            role="status"
            className="fixed left-1/2 top-16 z-20 flex w-[min(560px,92vw)] -translate-x-1/2 items-center gap-3 rounded-sm border border-[#CFA94F]/50 bg-[#0D1612]/95 px-4 py-2.5 shadow-xl"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="rounded-sm bg-[#CFA94F] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#0B120F]">
                  {tourStep + 1} / {TOUR_STOPS.length}
                </span>
                <p className="truncate text-xs font-semibold text-[#EBD293]">
                  {isAr ? currentTourStop.titleAr : currentTourStop.titleEn}
                </p>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] text-[#C9D3CE]">
                {isAr ? currentTourStop.captionAr : currentTourStop.captionEn}
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => applyTourStop(tourStep - 1)}
                aria-label={isAr ? 'المحطة السابقة' : 'Previous stop'}
                className="grid h-7 w-7 place-items-center rounded-sm border border-[#CFA94F]/30 bg-[#121F19] text-[#EBD293] hover:border-[#E6C985]"
              >
                {isAr ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => applyTourStop(tourStep + 1)}
                aria-label={isAr ? 'المحطة التالية' : 'Next stop'}
                className="grid h-7 w-7 place-items-center rounded-sm border border-[#CFA94F]/30 bg-[#121F19] text-[#EBD293] hover:border-[#E6C985]"
              >
                {isAr ? <ChevronLeft className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setTourActive(false)}
                aria-label={isAr ? 'إيقاف الجولة' : 'Stop tour'}
                className="grid h-7 w-7 place-items-center rounded-sm text-[#C9D3CE] hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Compact Top-Center Inspected Part Chip (appears only on click, never blocks center) */}
        {inspectedPart && !mediaOpen && (
          <div
            role="status"
            className="fixed left-1/2 top-16 z-20 flex max-w-[94vw] -translate-x-1/2 items-center gap-3 rounded-sm border border-[#CFA94F]/45 bg-[#0D1612]/95 px-3.5 py-2.5 text-xs shadow-xl"
          >
            {inspectedPart.imageSrc && (
              <button
                type="button"
                onClick={() =>
                  setLightboxItem({
                    src: inspectedPart.imageSrc!,
                    titleAr: inspectedPart.nameAr,
                    titleEn: inspectedPart.nameEn,
                    subAr: inspectedPart.specAr,
                    subEn: inspectedPart.specEn,
                    lightBg: inspectedPart.id.includes('trademark') || inspectedPart.id.includes('tm-'),
                    linkTo: inspectedPart.linkTo,
                  })
                }
                aria-label={isAr ? 'تكبير الصورة' : 'Zoom image'}
                className={`group relative h-12 w-12 shrink-0 overflow-hidden rounded-sm border border-[#CFA94F]/40 ${
                  inspectedPart.id.includes('trademark') || inspectedPart.id.includes('tm-')
                    ? 'bg-[#FBF8F1] p-1'
                    : 'bg-[#080C0A]'
                }`}
              >
                <img
                  src={inspectedPart.imageSrc}
                  alt={isAr ? inspectedPart.nameAr : inspectedPart.nameEn}
                  className="h-full w-full object-contain"
                />
                <span className="absolute inset-0 grid place-items-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                  <ZoomIn className="h-3.5 w-3.5 text-[#EBD293]" />
                </span>
              </button>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-[#EBD293]">
                  {isAr ? inspectedPart.nameAr : inspectedPart.nameEn}
                </p>
                {(inspectedPart.badgeAr || inspectedPart.badgeEn) && (
                  <span className="rounded-sm border border-[#CFA94F]/35 bg-[#16251D] px-1.5 py-0.5 font-mono text-[10px] text-[#E6C985]">
                    {isAr ? inspectedPart.badgeAr : inspectedPart.badgeEn}
                  </span>
                )}
              </div>
              <p className="mt-0.5 line-clamp-2 text-[11px] text-[#C9D3CE]">
                {isAr ? inspectedPart.specAr : inspectedPart.specEn}
              </p>
              {(inspectedPart.imageSrc || inspectedPart.linkTo) && (
                <div className="mt-1.5 flex items-center gap-3">
                  {inspectedPart.imageSrc && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxItem({
                          src: inspectedPart.imageSrc!,
                          titleAr: inspectedPart.nameAr,
                          titleEn: inspectedPart.nameEn,
                          subAr: inspectedPart.specAr,
                          subEn: inspectedPart.specEn,
                          lightBg:
                            inspectedPart.id.includes('trademark') ||
                            inspectedPart.id.includes('tm-'),
                          linkTo: inspectedPart.linkTo,
                        })
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CFA94F] hover:text-[#EBD293]"
                    >
                      <ZoomIn className="h-3 w-3" aria-hidden />
                      <span>{isAr ? 'تكبير الصورة' : 'Zoom photo'}</span>
                    </button>
                  )}
                  {inspectedPart.linkTo && (
                    <Link
                      to={inspectedPart.linkTo}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#D8E2DD] hover:text-[#EBD293]"
                    >
                      <ExternalLink className="h-3 w-3" aria-hidden />
                      <span>{isAr ? 'صفحة التفاصيل' : 'Open page'}</span>
                    </Link>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setInspectedPart(null)}
              aria-label={isAr ? 'إغلاق البطاقة' : 'Close part info'}
              className="grid h-6 w-6 shrink-0 place-items-center self-start rounded-sm text-[#C9D3CE] hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Unified Collapsible Bottom Control Dock (<= 15% viewport footprint, zero backdrop-filter) */}
        {webglSupported && (
          <div
            className="fixed bottom-4 left-1/2 z-30 flex w-[min(1040px,95vw)] -translate-x-1/2 flex-col items-center transition-transform duration-300 ease-out"
            style={{
              transform: dockCollapsed
                ? 'translateX(-50%) translateY(calc(100% - 34px))'
                : 'translateX(-50%) translateY(0)',
            }}
          >
            {/* Collapse / Expand Zen Mode Tab */}
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              aria-expanded={!dockCollapsed}
              className="mb-1 inline-flex h-8 items-center gap-1.5 rounded-t-sm border border-b-0 border-[#CFA94F]/35 bg-[#0D1612]/95 px-3.5 text-[11px] font-medium text-[#EBD293] transition-colors hover:bg-[#15241D]"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" aria-hidden />
                  <span>{isAr ? 'إظهار التحكم (H)' : 'Show Controls (H)'}</span>
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden />
                  <span>{isAr ? 'وضع العرض النقي (H)' : 'Hide Controls (H)'}</span>
                </>
              )}
            </button>

            {/* Compact Dock Panel */}
            <div className="w-full rounded-sm border border-[#CFA94F]/35 bg-[#0C1411]/95 px-3.5 py-2.5 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                {/* 1. Composite 3D Exhibit Selector */}
                <div
                  className="flex flex-wrap items-center gap-1"
                  role="tablist"
                  aria-label={isAr ? 'أقسام المعرض' : '3D Exhibits'}
                >
                  {MODELS.map((m) => {
                    const active = model === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => handleModelChange(m.id)}
                        className={`h-8 rounded-sm border px-2.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-[#E6C985] bg-[#CFA94F] text-[#0B120F]'
                            : 'border-[#CFA94F]/25 bg-[#121F19] text-[#D9E0DC] hover:border-[#CFA94F]/60'
                        }`}
                      >
                        {isAr ? m.ar : m.en}
                      </button>
                    );
                  })}
                </div>

                {/* 2. Sliders: Exploded View + Ember Heat */}
                <div className="flex flex-1 flex-wrap items-center justify-center gap-3 min-w-[210px]">
                  <label className="flex items-center gap-1.5 text-[11px] text-[#D7DFDA]">
                    <Layers className="h-3.5 w-3.5 text-[#CFA94F]" aria-hidden />
                    <span className="whitespace-nowrap">{isAr ? 'التفكيك' : 'Explode'}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={explode}
                      onChange={(e) => handleExplodeChange(Number(e.target.value))}
                      className="h-1.5 w-16 cursor-pointer accent-[#CFA94F] sm:w-20"
                    />
                    <span className="w-7 text-end font-mono text-[10px] text-[#EBD293]" dir="ltr">
                      {explode}%
                    </span>
                  </label>

                  <label className="flex items-center gap-1.5 text-[11px] text-[#D7DFDA]">
                    <Flame className="h-3.5 w-3.5 text-[#E8834F]" aria-hidden />
                    <span className="whitespace-nowrap">{isAr ? 'الجمر' : 'Ember'}</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={heat}
                      onChange={(e) => handleHeatChange(Number(e.target.value))}
                      className="h-1.5 w-16 cursor-pointer accent-[#E8834F] sm:w-20"
                    />
                    <span className="w-10 text-end font-mono text-[10px] text-[#F5B07A]" dir="ltr">
                      {tempC}°C
                    </span>
                  </label>
                </div>

                {/* 3. Lighting Mood Swatches + Camera Presets + Auto-Rotate */}
                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-1 border-e border-[#CFA94F]/20 pe-2"
                    aria-label={isAr ? 'الإضاءة' : 'Lighting'}
                  >
                    {MOODS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleMoodChange(m.id)}
                        title={isAr ? m.ar : m.en}
                        aria-label={isAr ? m.ar : m.en}
                        aria-pressed={mood === m.id}
                        className={`h-6 w-6 rounded-full border-2 transition-transform ${
                          mood === m.id
                            ? 'scale-110 border-[#E6C985]'
                            : 'border-white/25 hover:border-white/60'
                        }`}
                        style={{ backgroundColor: m.swatch }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    {CAMERAS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleCameraPreset(c.id)}
                        className={`h-7 rounded-sm border px-2 text-[11px] transition-colors ${
                          cameraPreset === c.id
                            ? 'border-[#E6C985] bg-[#1C2F26] text-[#EBD293]'
                            : 'border-[#CFA94F]/20 bg-[#101B16] text-[#BAC5BF] hover:border-[#CFA94F]/50'
                        }`}
                      >
                        {isAr ? c.ar : c.en}
                      </button>
                    ))}

                    <button
                      type="button"
                      onClick={handleToggleRotate}
                      title={
                        autoRotate
                          ? isAr
                            ? 'إيقاف الدوران'
                            : 'Pause orbit'
                          : isAr
                            ? 'تشغيل الدوران'
                            : 'Auto orbit'
                      }
                      aria-label={
                        autoRotate
                          ? isAr
                            ? 'إيقاف الدوران'
                            : 'Pause orbit'
                          : isAr
                            ? 'تشغيل الدوران'
                            : 'Auto orbit'
                      }
                      aria-pressed={autoRotate}
                      className="grid h-7 w-7 place-items-center rounded-sm border border-[#CFA94F]/30 bg-[#121F19] text-[#EBD293] hover:border-[#E6C985]"
                    >
                      {autoRotate ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Direct Quick-Buy Strip linked to global CartContext */}
              <ShowroomShopBar model={model} isAr={isAr} />
            </div>
          </div>
        )}

        {/* High-Resolution Trademarks & Products Showroom Modal (closed by default, zero backdrop-filter) */}
        {mediaOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? 'معرض العلامات والمنتجات' : 'Brands and Products Gallery'}
            className="fixed inset-0 z-40 flex items-center justify-center bg-[#060A08]/90 p-4 sm:p-6"
            onClick={() => setMediaOpen(false)}
          >
            <div
              className="flex max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-sm border border-[#CFA94F]/40 bg-[#0D1612] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFA94F]/25 px-5 py-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#EBD293] sm:text-xl">
                    {isAr
                      ? 'صور العلامات التجارية المسجلة والمنتجات الأصلية'
                      : 'Registered Trademarks & Authentic Product Gallery'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#B5C1BB]">
                    {isAr
                      ? 'اضغط على أي صورة لعرضها بدقة كاملة — جميع العلامات مسجلة لدى الهيئة السعودية للملكية الفكرية.'
                      : 'Click any item to zoom full-screen — all 5 trademarks are officially registered in Saudi Arabia.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMediaOpen(false)}
                  aria-label={isAr ? 'إغلاق المعرض' : 'Close gallery'}
                  className="grid h-9 w-9 place-items-center rounded-sm border border-[#CFA94F]/30 bg-[#13211B] text-[#EBD293] hover:border-[#E6C985]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Category Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFA94F]/20 bg-[#0A110E] px-5 py-3">
                <div className="flex flex-wrap items-center gap-2" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mediaTab === 'trademarks'}
                    onClick={() => setMediaTab('trademarks')}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                      mediaTab === 'trademarks'
                        ? 'border-[#E6C985] bg-[#CFA94F] text-[#0B120F]'
                        : 'border-[#CFA94F]/25 bg-[#121F19] text-[#D7DFDA] hover:border-[#CFA94F]/55'
                    }`}
                  >
                    <Award className="h-3.5 w-3.5" aria-hidden />
                    <span>
                      {isAr
                        ? `العلامات المسجلة (${trademarks.length})`
                        : `Trademarks (${trademarks.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={mediaTab === 'coconut'}
                    onClick={() => setMediaTab('coconut')}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                      mediaTab === 'coconut'
                        ? 'border-[#E6C985] bg-[#CFA94F] text-[#0B120F]'
                        : 'border-[#CFA94F]/25 bg-[#121F19] text-[#D7DFDA] hover:border-[#CFA94F]/55'
                    }`}
                  >
                    <span>
                      {isAr
                        ? `فحم النخلة الأصلي · 1 كجم (${COCONUT_ORIGINAL_LIST.length})`
                        : `Original 1 kg Coconut (${COCONUT_ORIGINAL_LIST.length})`}
                    </span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={mediaTab === 'incense'}
                    onClick={() => setMediaTab('incense')}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-sm border px-3 text-xs font-semibold transition-colors ${
                      mediaTab === 'incense'
                        ? 'border-[#E6C985] bg-[#CFA94F] text-[#0B120F]'
                        : 'border-[#CFA94F]/25 bg-[#121F19] text-[#D7DFDA] hover:border-[#CFA94F]/55'
                    }`}
                  >
                    <span>
                      {isAr
                        ? `فحم النخلة للبخور · 80 قرصاً (${incenseGallery.length})`
                        : `Incense Charcoal · 80 Discs (${incenseGallery.length})`}
                    </span>
                  </button>
                </div>

                <Link
                  to={
                    mediaTab === 'trademarks'
                      ? '/trademarks'
                      : mediaTab === 'coconut'
                        ? '/products/coconut'
                        : '/products/al-nakhla-coal'
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CFA94F] hover:text-[#EBD293]"
                >
                  <span>
                    {mediaTab === 'trademarks'
                      ? isAr
                        ? 'صفحة العلامات المسجلة'
                        : 'View Trademarks Page'
                      : mediaTab === 'coconut'
                        ? isAr
                          ? 'صفحة فحم جوز الهند 1 كجم'
                          : 'View 1 kg Coconut Page'
                        : isAr
                          ? 'صفحة فحم البخور 80 قرصاً'
                          : 'View Incense Charcoal Page'}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </div>

              {/* Scrollable Grid Body */}
              <div className="flex-1 overflow-y-auto p-5 select-text">
                {mediaTab === 'trademarks' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                    {trademarks.map((tm) => (
                      <button
                        key={tm.id}
                        type="button"
                        onClick={() =>
                          setLightboxItem({
                            src: tm.image,
                            titleAr: tm.nameAr,
                            titleEn: tm.nameEn,
                            subAr: `رقم التسجيل: ${tm.registrationNo} · ${tm.niceClass} · ${tm.ownerAr}`,
                            subEn: `SAIP Reg. #${tm.registrationNo} · Nice Class 4 · Saudi Arabia`,
                            lightBg: true,
                            linkTo: '/trademarks',
                          })
                        }
                        className="group flex flex-col overflow-hidden rounded-sm border border-[#CFA94F]/30 bg-[#111D17] text-start transition-colors hover:border-[#E6C985]"
                      >
                        <div className="relative aspect-square w-full bg-[#FBF8F1] p-4">
                          <img
                            src={tm.image}
                            alt={isAr ? tm.nameAr : tm.nameEn}
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-sm bg-[#0D1612]/80 text-[#EBD293] opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <div>
                            <p className="font-display text-sm font-bold text-[#F5E8C7]">
                              {isAr ? tm.nameAr : tm.nameEn}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#AEB9B3]">
                              {isAr ? tm.nameEn : tm.nameAr}
                            </p>
                          </div>
                          <p
                            className="mt-2 border-t border-[#CFA94F]/15 pt-2 font-mono text-[10px] text-[#CFA94F]"
                            dir="ltr"
                          >
                            SAIP #{tm.registrationNo}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {mediaTab === 'coconut' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                    {COCONUT_ORIGINAL_LIST.map((poster) => (
                      <button
                        key={poster.id}
                        type="button"
                        onClick={() =>
                          setLightboxItem({
                            src: poster.src,
                            titleAr: poster.labelAr,
                            titleEn: poster.labelEn,
                            subAr: poster.descAr,
                            subEn: poster.descEn,
                            linkTo: '/products/coconut',
                          })
                        }
                        className="group flex flex-col overflow-hidden rounded-sm border border-[#CFA94F]/30 bg-[#111D17] text-start transition-colors hover:border-[#E6C985]"
                      >
                        <div className="relative aspect-[3/4] w-full bg-[#090D0B]">
                          <img
                            src={poster.src}
                            alt={isAr ? poster.labelAr : poster.labelEn}
                            loading="lazy"
                            className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                          <span className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-sm bg-[#0D1612]/85 text-[#EBD293] opacity-0 transition-opacity group-hover:opacity-100">
                            <ZoomIn className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="p-3">
                          <p className="text-xs font-semibold text-[#F5E8C7]">
                            {isAr ? poster.labelAr : poster.labelEn}
                          </p>
                          <p className="mt-1 line-clamp-2 text-[11px] text-[#AEB9B3]">
                            {isAr ? poster.descAr : poster.descEn}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {mediaTab === 'incense' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {incenseGallery.map((photo) => {
                      const src = imgUrl(photo.file, 800, 'webp');
                      const largeSrc = imgUrl(photo.file, 1024, 'webp');
                      return (
                        <button
                          key={photo.id}
                          type="button"
                          onClick={() =>
                            setLightboxItem({
                              src: largeSrc,
                              titleAr: `فحم النخلة للبخور — ${photo.label.ar}`,
                              titleEn: `Al Nakhla Incense — ${photo.label.en}`,
                              subAr: photo.alt.ar,
                              subEn: photo.alt.en,
                              linkTo: '/products/al-nakhla-coal',
                            })
                          }
                          className="group flex flex-col overflow-hidden rounded-sm border border-[#CFA94F]/30 bg-[#111D17] text-start transition-colors hover:border-[#E6C985]"
                        >
                          <div className="relative aspect-square w-full bg-[#090D0B]">
                            <img
                              src={src}
                              alt={isAr ? photo.alt.ar : photo.alt.en}
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                            <span className="absolute end-2 top-2 grid h-7 w-7 place-items-center rounded-sm bg-[#0D1612]/85 text-[#EBD293] opacity-0 transition-opacity group-hover:opacity-100">
                              <ZoomIn className="h-3.5 w-3.5" />
                            </span>
                          </div>
                          <div className="p-3">
                            <p className="text-xs font-semibold text-[#F5E8C7]">
                              {isAr ? photo.label.ar : photo.label.en}
                            </p>
                            <p className="mt-1 line-clamp-2 text-[11px] text-[#AEB9B3]">
                              {isAr ? photo.alt.ar : photo.alt.en}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Full-Resolution Zoom Lightbox (zero backdrop-filter) */}
        {lightboxItem && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={isAr ? lightboxItem.titleAr : lightboxItem.titleEn}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#050806]/95 p-4 sm:p-8"
            onClick={() => setLightboxItem(null)}
          >
            <div
              className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-[#CFA94F]/45 bg-[#0D1612] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 border-b border-[#CFA94F]/25 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-base font-bold text-[#EBD293]">
                    {isAr ? lightboxItem.titleAr : lightboxItem.titleEn}
                  </p>
                  <p className="truncate text-xs text-[#B9C5BF]">
                    {isAr ? lightboxItem.subAr : lightboxItem.subEn}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {lightboxItem.linkTo && (
                    <Link
                      to={lightboxItem.linkTo}
                      className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-[#CFA94F]/40 bg-[#15241D] px-2.5 text-xs font-medium text-[#EBD293] hover:border-[#E6C985]"
                    >
                      <span>{isAr ? 'التفاصيل' : 'Details'}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightboxItem(null)}
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="grid h-8 w-8 place-items-center rounded-sm border border-[#CFA94F]/30 bg-[#13211B] text-[#EBD293] hover:border-[#E6C985]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                className={`flex max-h-[76vh] items-center justify-center p-4 sm:p-6 ${
                  lightboxItem.lightBg ? 'bg-[#FBF8F1]' : 'bg-[#070B09]'
                }`}
              >
                <img
                  src={lightboxItem.src}
                  alt={isAr ? lightboxItem.titleAr : lightboxItem.titleEn}
                  className="max-h-[68vh] w-auto max-w-full object-contain"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
