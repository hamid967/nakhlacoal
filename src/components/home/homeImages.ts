import { imgSrcSet, imgUrl } from '@/data/alNakhlaProduct';
import { COCONUT_ORIGINAL_POSTERS } from '@/data/coconutOriginalGallery';

/**
 * Home page imagery — Al Nakhla incense charcoal (/images/products/al-nakhla/*),
 * Original Al Nakhla 1kg coconut charcoal showcase (/assets/aistudio/*),
 * and official registered trademark artwork (src/assets/trademarks/*).
 */
export type HomeImage = {
  avif?: string;
  webp?: string;
  src: string;
  w: number;
  h: number;
  fit?: 'cover' | 'contain' | 'poster';
};

function incenseImage(file: string): HomeImage {
  return {
    avif: imgSrcSet(file, 'avif'),
    webp: imgSrcSet(file, 'webp'),
    src: imgUrl(file, 800, 'webp'),
    w: 1024,
    h: 1024,
    fit: 'cover',
  };
}

function posterImage(src: string): HomeImage {
  return {
    src,
    w: 900,
    h: 1200,
    fit: 'poster',
  };
}

export const HERO_IMAGE: HomeImage = posterImage(COCONUT_ORIGINAL_POSTERS.main.src);

export const INCENSE_GALLERY_FILES = [
  'al-nakhla-01-main',
  'al-nakhla-02-details',
  'al-nakhla-03-lifestyle',
  'al-nakhla-04-collection',
  'al-nakhla-06-features',
] as const;

export const PRODUCT_IMAGES: Record<'hookah' | 'incense' | 'bbq' | 'coconut', HomeImage> = {
  incense: incenseImage('al-nakhla-01-main'),
  hookah: posterImage(COCONUT_ORIGINAL_POSTERS.hookah.src),
  bbq: posterImage(COCONUT_ORIGINAL_POSTERS.bbq.src),
  coconut: posterImage(COCONUT_ORIGINAL_POSTERS.main.src),
};

/** Article thumbnails — authentic incense charcoal photography. */
export const ARTICLE_IMAGES: HomeImage[] = [
  incenseImage('al-nakhla-03-lifestyle'),
  incenseImage('al-nakhla-02-details'),
  incenseImage('al-nakhla-04-collection'),
];
