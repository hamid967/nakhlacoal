/**
 * Home page images, resized at build time by vite-imagetools so no card ever
 * downloads a 1408px original. Each entry: a WebP srcset + a JPEG fallback,
 * plus the intrinsic ratio used for width/height (prevents CLS).
 * Sizes and ratios are documented in docs/HOME_LAYOUT.md.
 */
import heroWebp from '@/assets/hero-charcoal.jpg?w=640;960;1280;1600&format=webp&as=srcset';
import heroJpg from '@/assets/hero-charcoal.jpg?w=1280&format=jpg&quality=78';

import hookahWebp from '@/assets/product-hookah.jpg?w=320;480;640&format=webp&as=srcset';
import hookahJpg from '@/assets/product-hookah.jpg?w=640&format=jpg&quality=78';
import incenseWebp from '@/assets/product-lump.jpg?w=320;480;640&format=webp&as=srcset';
import incenseJpg from '@/assets/product-lump.jpg?w=640&format=jpg&quality=78';
import bbqWebp from '@/assets/product-bbq.jpg?w=320;480;640&format=webp&as=srcset';
import bbqJpg from '@/assets/product-bbq.jpg?w=640&format=jpg&quality=78';
import coconutWebp from '@/assets/product-coconut.jpg?w=320;480;640&format=webp&as=srcset';
import coconutJpg from '@/assets/product-coconut.jpg?w=640&format=jpg&quality=78';

import j1Webp from '@/assets/journey/04-embers.jpg?w=400;640;800&format=webp&as=srcset';
import j1Jpg from '@/assets/journey/04-embers.jpg?w=640&format=jpg&quality=75';
import j2Webp from '@/assets/journey/05-lab.jpg?w=400;640;800&format=webp&as=srcset';
import j2Jpg from '@/assets/journey/05-lab.jpg?w=640&format=jpg&quality=75';
import j3Webp from '@/assets/journey/06-export.jpg?w=400;640;800&format=webp&as=srcset';
import j3Jpg from '@/assets/journey/06-export.jpg?w=640&format=jpg&quality=75';

export type HomeImage = { webp: string; jpg: string; w: number; h: number };

export const HERO_IMAGE: HomeImage = { webp: heroWebp, jpg: heroJpg, w: 1600, h: 1067 };

export const PRODUCT_IMAGES: Record<'hookah' | 'incense' | 'bbq' | 'coconut', HomeImage> = {
  hookah: { webp: hookahWebp, jpg: hookahJpg, w: 640, h: 640 },
  incense: { webp: incenseWebp, jpg: incenseJpg, w: 640, h: 640 },
  bbq: { webp: bbqWebp, jpg: bbqJpg, w: 640, h: 640 },
  coconut: { webp: coconutWebp, jpg: coconutJpg, w: 640, h: 640 },
};

/** Article thumbnails, cropped to 16:9 by CSS (object-cover). */
export const ARTICLE_IMAGES: HomeImage[] = [
  { webp: j1Webp, jpg: j1Jpg, w: 640, h: 640 },
  { webp: j2Webp, jpg: j2Jpg, w: 640, h: 640 },
  { webp: j3Webp, jpg: j3Jpg, w: 640, h: 640 },
];
