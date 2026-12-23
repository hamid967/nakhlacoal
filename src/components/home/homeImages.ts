import { COCONUT_ORIGINAL_POSTERS, coconutSrcSet } from '@/data/coconutOriginalGallery';
import heroCharcoalImg from '@/assets/hero-charcoal.jpg';
import productCoconutImg from '@/assets/product-coconut.jpg';
import productHookahImg from '@/assets/product-hookah.jpg';
import productBbqImg from '@/assets/product-bbq.jpg';
import productBoxImg from '@/assets/product-box.jpg';
import lifestyleMajlisImg from '@/assets/design/lifestyle-majlis.jpg';
import palmOriginImg from '@/assets/design/palm-origin.jpg';
import emberCloseupImg from '@/assets/quality/ember-closeup.jpg';
import harvestImg from '@/assets/journey/01-harvest.jpg';
import textureMacroImg from '@/assets/design/texture-macro.jpg';

/**
 * Home page imagery — zero duplicates across every visible slot.
 * - Hero: Optimized Original Al Nakhla 1kg coconut poster (WebP srcset)
 * - Flagship Showcase (tabbed): Al Nakhla incense gallery & Coconut 7-poster gallery
 * - Retail 4-card grid: 4 clean, text-free studio photos from src/assets/
 * - Quality origin strip: 3 distinct craft/harvest/export photos
 * - Journal articles: 3 distinct editorial photos
 */
export type HomeImage = {
  avif?: string;
  webp?: string;
  src: string;
  w: number;
  h: number;
  fit?: 'cover' | 'contain' | 'poster';
};

function studioImage(src: string, w = 1024, h = 1024): HomeImage {
  return { src, w, h, fit: 'cover' };
}

export const HERO_IMAGE: HomeImage = {
  webp: coconutSrcSet('main'),
  src: COCONUT_ORIGINAL_POSTERS.main.src,
  w: 800,
  h: 1067,
  fit: 'poster',
};

export const INCENSE_GALLERY_FILES = [
  'al-nakhla-01-main',
  'al-nakhla-02-details',
  'al-nakhla-03-lifestyle',
  'al-nakhla-04-collection',
  'al-nakhla-06-features',
] as const;

/** Unique, text-free studio photography for the 4 retail product cards (no overlap with Hero or Flagship Showcase). */
export const PRODUCT_IMAGES: Record<'hookah' | 'incense' | 'bbq' | 'coconut', HomeImage> = {
  incense: studioImage(heroCharcoalImg),
  coconut: studioImage(productCoconutImg),
  hookah: studioImage(productHookahImg),
  bbq: studioImage(productBbqImg),
};

/** Unique, text-free craft & origin visuals for the Quality section strip. */
export const QUALITY_STRIP_IMAGES: {
  image: HomeImage;
  titleAr: string;
  titleEn: string;
  captionAr: string;
  captionEn: string;
}[] = [
  {
    image: studioImage(harvestImg, 1200, 800),
    titleAr: 'مصدر طبيعي مختار',
    titleEn: 'Selected Natural Source',
    captionAr: 'فرز دقيق للخامات الطبيعية قبل الكربنة لضمان ثبات الأداء.',
    captionEn: 'Careful sorting of raw natural material before carbonization.',
  },
  {
    image: studioImage(textureMacroImg, 1200, 800),
    titleAr: 'كثافة وكربنة نقية',
    titleEn: 'High Density & Pure Carbon',
    captionAr: 'بنية متماسكة تمنح جمراً متوهجاً وحرارة متساوية دون شرر.',
    captionEn: 'Dense structure delivering glowing embers and steady, spark-free heat.',
  },
  {
    image: studioImage(productBoxImg, 1200, 800),
    titleAr: 'تغليف محكم للتصدير',
    titleEn: 'Sealed Export Packaging',
    captionAr: 'عبوات وكراتين محكمة تحافظ على انخفاض الرطوبة حتى لحظة الاستخدام.',
    captionEn: 'Moisture-sealed cartons preserving low humidity until use.',
  },
];

/** Unique, text-free editorial thumbnails for the 3 latest buying guides. */
export const ARTICLE_IMAGES: HomeImage[] = [
  studioImage(lifestyleMajlisImg, 1200, 675),
  studioImage(palmOriginImg, 1200, 675),
  studioImage(emberCloseupImg, 1200, 675),
];
