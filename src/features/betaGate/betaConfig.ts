/**
 * Pure configuration and session-gate helpers for the "الموقع تحت التجربة"
 * (Majlis Noir Haute Monograph / Beta Preview Cover) template.
 *
 * Strict rule: the gate NEVER auto-enters on a timer. Visitors stay on the
 * cover experience until they explicitly click "دخول الموقع" / "Enter Website".
 */

export const BETA_ENTERED_KEY = 'pc-beta-entered-v1';

/** Routes that remain directly accessible for staff, login, or standalone preview tools. */
const BYPASS_PREFIXES = ['/admin', '/portal', '/auth', '/pos', '/studio-3d', '/studio'];

/**
 * Whether first-time visitors must pass the gate before reaching the store.
 * Off: the gate is reachable only at /preview, /beta or ?preview=1.
 */
export const BETA_GATE_ENABLED: boolean = false;

export type GalleryCategory = 'all' | 'craft' | 'heritage' | 'hospitality';

export const GALLERY_CATEGORIES: { id: GalleryCategory; labelAr: string; labelEn: string }[] = [
  { id: 'all', labelAr: 'الكل', labelEn: 'All Plates' },
  { id: 'craft', labelAr: 'الحرفة والجودة', labelEn: 'Craft & Spec' },
  { id: 'heritage', labelAr: 'إرث جدة', labelEn: 'Heritage' },
  { id: 'hospitality', labelAr: 'المجلس والضيافة', labelEn: 'Hospitality' },
];

export interface BetaChapter {
  id: string;
  startSec: number;
  durationSec: number;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  subtitleEn: string;
  imageIndex: number;
  /** Ken Burns start/end framing (scale & fractional pan offsets). */
  fromScale: number;
  toScale: number;
  fromX: number;
  toX: number;
  fromY: number;
  toY: number;
}

export const BETA_FILM_DURATION_SEC = 32;

export const BETA_FILM_CHAPTERS: BetaChapter[] = [
  {
    id: 'ember',
    startSec: 0,
    durationSec: 8,
    titleAr: 'الجمرة الأولى',
    titleEn: 'The First Ember',
    subtitleAr: 'فحم جوز هند مضغوط بحرارة ثابتة ورماد أبيض ناعم',
    subtitleEn: 'Pressed coconut shell charcoal with steady heat and fine white ash',
    imageIndex: 1,
    fromScale: 1.03,
    toScale: 1.12,
    fromX: -0.015,
    toX: 0.015,
    fromY: 0.01,
    toY: -0.015,
  },
  {
    id: 'heritage',
    startSec: 8,
    durationSec: 8,
    titleAr: 'إرث جدة البلد',
    titleEn: 'Jeddah Al-Balad Heritage',
    subtitleAr: 'من سوق الفحم التاريخي وأزقّة جدة القديمة إلى المجالس والأسواق العالمية',
    subtitleEn: 'From the historic Charcoal Souq and old Jeddah alleys to global markets',
    imageIndex: 2,
    fromScale: 1.09,
    toScale: 1.02,
    fromX: 0.02,
    toX: -0.015,
    fromY: -0.01,
    toY: 0.015,
  },
  {
    id: 'craft',
    startSec: 16,
    durationSec: 8,
    titleAr: 'صناعة الأفران والكبس',
    titleEn: 'Kiln Mastery & Pressing',
    subtitleAr: 'كربون ثابت ≥ 85% ورطوبة أقل من 6% بفرز ومعالجة حرارية متقنة',
    subtitleEn: 'Fixed carbon ≥ 85% and under 6% moisture through disciplined firing',
    imageIndex: 3,
    fromScale: 1.02,
    toScale: 1.12,
    fromX: -0.02,
    toX: 0.02,
    fromY: 0.015,
    toY: -0.01,
  },
  {
    id: 'majlis',
    startSec: 24,
    durationSec: 8,
    titleAr: 'ضيافة تليق بمجلسك',
    titleEn: 'Hospitality Worthy of Your Majlis',
    subtitleAr: 'احتراق نقي بلا رائحة من جذور النخيل حتى لحظة إيقاد الجمر',
    subtitleEn: 'Clean, odorless burn from palm heritage to the evening ember ritual',
    imageIndex: 4,
    fromScale: 1.1,
    toScale: 1.02,
    fromX: 0.018,
    toX: -0.018,
    fromY: -0.015,
    toY: 0.01,
  },
];

export interface BetaGalleryItem {
  id: string;
  imageIndex: number;
  category: Exclude<GalleryCategory, 'all'>;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
  metaAr: string;
  metaEn: string;
  noteAr: string;
  noteEn: string;
  wide?: boolean;
  portrait?: boolean;
}

/**
 * Curated 6-plate exhibition monograph — ZERO image overlap with Hero (0) or Film (1–4).
 * Image indices map directly to FILM_IMAGES in BetaGate.tsx:
 * 0  = beta_hero_ember (Hero only)
 * 1  = journey_embers (Film ch 1)
 * 2  = palm_origin (Film ch 2)
 * 3  = craft_process (Film ch 3)
 * 4  = journey_kiln (Film ch 4)
 * 5  = beta_jeddah_souq (Gallery I)
 * 6  = journey_lab (Gallery II)
 * 7  = beta_luxury_pack (Gallery III)
 * 8  = beta_majlis_incense (Gallery IV)
 * 9  = design_packaging (Gallery V)
 * 10 = design_product_hero (Gallery VI)
 */
export const BETA_GALLERY_ITEMS: BetaGalleryItem[] = [
  {
    id: 'gallery-rawashin',
    imageIndex: 5,
    category: 'heritage',
    titleAr: 'رواشين جدة البلد عند الغسق',
    titleEn: 'Al-Balad Rawashin at Dusk',
    captionAr: 'جذور الدار الممتدة في قلب جدة التاريخية وسوق الفحم حيث بدأت حكاية التوريد المتقن.',
    captionEn: 'House roots anchored in historic Jeddah and the Charcoal Souq, where our trade began.',
    metaAr: 'الإرث · لوحة I',
    metaEn: 'Heritage · Plate I',
    noteAr: 'جدة البلد · المملكة العربية السعودية',
    noteEn: 'Jeddah Al-Balad · Saudi Arabia',
    wide: true,
  },
  {
    id: 'gallery-archive-cubes',
    imageIndex: 6,
    category: 'craft',
    titleAr: 'أرشيف المكعب والميزان',
    titleEn: 'Cube Geometry & Brass Weight',
    captionAr: 'تجانس هندسي في الكبس والكثافة يضمن سرعة متوازنة في التجمّر وثباتاً في الأداء.',
    captionEn: 'Architectural compression and uniform density engineered for consistent heat delivery.',
    metaAr: 'الحرفة · لوحة II',
    metaEn: 'Craft · Plate II',
    noteAr: 'كربون ثابت ≥ 85% · رطوبة < 6%',
    noteEn: 'Fixed carbon ≥ 85% · Moisture < 6%',
    portrait: true,
  },
  {
    id: 'gallery-pack',
    imageIndex: 7,
    category: 'craft',
    titleAr: 'هوية العبوة الجديدة',
    titleEn: 'Signature Carton Packaging',
    captionAr: 'تغليف متين يحمي المكعبات من الرطوبة ويحفظ نقاء الكربون من المصنع إلى المجلس.',
    captionEn: 'Protective carton design engineered to shield cubes from humidity through transit.',
    metaAr: 'التعبئة · لوحة III',
    metaEn: 'Packaging · Plate III',
    noteAr: 'جاهز للتجزئة والضيافة والتصدير',
    noteEn: 'Retail, hospitality & export ready',
    wide: true,
  },
  {
    id: 'gallery-majlis',
    imageIndex: 8,
    category: 'hospitality',
    titleAr: 'جلسة القهوة والبخور',
    titleEn: 'Coffee & Incense Gathering',
    captionAr: 'جمرة نقية بلا دخان مزعج تصاحب لحظات الاستقبال والضيافة العربية الأصيلة.',
    captionEn: 'Pure, smoke-controlled embers tailored for serene Arabian hospitality.',
    metaAr: 'الضيافة · لوحة IV',
    metaEn: 'Hospitality · Plate IV',
    noteAr: 'بلا رائحة نفاذة',
    noteEn: 'Odorless ignition',
  },
  {
    id: 'gallery-gift-box',
    imageIndex: 9,
    category: 'craft',
    titleAr: 'علبة الإهداء والتصدير الفاخرة',
    titleEn: 'Signature Gift & Export Box',
    captionAr: 'إصدار أسود مذهّب بشعار فحم النخلة يحفظ الجودة ويمنح الضيافة حضوراً يليق بها.',
    captionEn: 'Gold-embossed presentation box crafted for luxury gifting and international retail.',
    metaAr: 'الإصدار الخاص · لوحة V',
    metaEn: 'Edition · Plate V',
    noteAr: 'طباعة مذهّبة · تغليف محكم',
    noteEn: 'Gold foil · Moisture-sealed',
    wide: true,
  },
  {
    id: 'gallery-pyramid-plinth',
    imageIndex: 10,
    category: 'hospitality',
    titleAr: 'هرم المكعبات على قاعدة الرخام',
    titleEn: 'Charcoal Monolith on Emerald Marble',
    captionAr: 'تماسك واضح في حواف المكعب وتوزيع متساوٍ للحرارة في جلسات البخور والشيشة والضيافة.',
    captionEn: 'Crisp cube edges and dense structure sustaining even heat for oud and lounge sessions.',
    metaAr: 'المنتج · لوحة VI',
    metaEn: 'Product · Plate VI',
    noteAr: 'ذروة الحرارة 750°م · رماد < 3%',
    noteEn: 'Peak 750°C · Ash < 3%',
  },
];

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

export function formatPlateNumber(index: number): string {
  const safe = Math.max(0, Math.floor(index));
  return ROMAN_NUMERALS[safe] ?? String(safe + 1);
}

export function filterGalleryItems(category: GalleryCategory): BetaGalleryItem[] {
  if (category === 'all') return BETA_GALLERY_ITEMS;
  return BETA_GALLERY_ITEMS.filter((item) => item.category === category);
}

export function getChapterProgress(chapterIndex: number, timeSec: number): number {
  const ch = BETA_FILM_CHAPTERS[chapterIndex];
  if (!ch) return 0;
  const clamped = ((timeSec % BETA_FILM_DURATION_SEC) + BETA_FILM_DURATION_SEC) % BETA_FILM_DURATION_SEC;
  if (clamped < ch.startSec) return 0;
  if (clamped >= ch.startSec + ch.durationSec) return 1;
  return Math.min(1, Math.max(0, (clamped - ch.startSec) / ch.durationSec));
}

export function calculateScrollProgress(scrollY: number, docHeight: number, viewportHeight: number): number {
  const scrollable = docHeight - viewportHeight;
  if (!Number.isFinite(scrollable) || scrollable <= 0) return 0;
  return Math.min(1, Math.max(0, scrollY / scrollable));
}

export function isBypassRoute(pathname: string): boolean {
  return BYPASS_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export function getActiveChapter(timeSec: number): { chapter: BetaChapter; index: number; localProgress: number } {
  const clamped = ((timeSec % BETA_FILM_DURATION_SEC) + BETA_FILM_DURATION_SEC) % BETA_FILM_DURATION_SEC;
  for (let i = 0; i < BETA_FILM_CHAPTERS.length; i++) {
    const ch = BETA_FILM_CHAPTERS[i];
    if (clamped >= ch.startSec && clamped < ch.startSec + ch.durationSec) {
      return {
        chapter: ch,
        index: i,
        localProgress: Math.min(1, Math.max(0, (clamped - ch.startSec) / ch.durationSec)),
      };
    }
  }
  const last = BETA_FILM_CHAPTERS[BETA_FILM_CHAPTERS.length - 1];
  return { chapter: last, index: BETA_FILM_CHAPTERS.length - 1, localProgress: 1 };
}

export function formatTimeMMSS(seconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function hasEnteredBeta(storage: Storage | null | undefined): boolean {
  if (!storage) return false;
  try {
    return storage.getItem(BETA_ENTERED_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Pure decision helper: returns true whenever the preview cover must render.
 * Preview URLs always show it. Other public routes show it only while the gate
 * is enabled, until the visitor explicitly enters.
 */
export function shouldShowBetaGate(params: {
  pathname: string;
  search: string;
  entered: boolean;
  enabled?: boolean;
}): boolean {
  const { pathname, search, entered, enabled = BETA_GATE_ENABLED } = params;
  if (pathname === '/preview' || pathname === '/beta') return true;
  if (new URLSearchParams(search || '').get('preview') === '1') return true;
  if (!enabled || isBypassRoute(pathname)) return false;
  return !entered;
}

export function markBetaEntered(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(BETA_ENTERED_KEY, '1');
  } catch {
    /* ignore restricted storage */
  }
}

export function resetBetaGate(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(BETA_ENTERED_KEY);
  } catch {
    /* ignore restricted storage */
  }
}
