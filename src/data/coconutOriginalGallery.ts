/**
 * Official visual showcase for «فحم النخلة الأصلي — 1 كجم»
 * (100% Natural Coconut-Shell Charcoal Cubes for All Purposes).
 * Optimized responsive WebP assets live under /images/products/coconut/*.
 */
export type CoconutPoster = {
  id: 'main' | 'hookah' | 'bbq' | 'restaurants' | 'incense' | 'cooking' | 'gatherings';
  src: string;
  thumbSrc: string;
  highResSrc: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
};

function posterUrls(id: CoconutPoster['id']) {
  return {
    thumbSrc: `/images/products/coconut/coconut-${id}-480.webp`,
    src: `/images/products/coconut/coconut-${id}-800.webp`,
    highResSrc: `/images/products/coconut/coconut-${id}-1024.webp`,
  };
}

export function coconutSrcSet(id: CoconutPoster['id']): string {
  return [
    `/images/products/coconut/coconut-${id}-480.webp 480w`,
    `/images/products/coconut/coconut-${id}-800.webp 800w`,
    `/images/products/coconut/coconut-${id}-1024.webp 1024w`,
  ].join(', ');
}

export const COCONUT_ORIGINAL_POSTERS: Record<CoconutPoster['id'], CoconutPoster> = {
  main: {
    id: 'main',
    ...posterUrls('main'),
    labelAr: 'فحم النخلة الأصلي · 1 كجم',
    labelEn: 'Original Al Nakhla · 1 kg',
    descAr: 'فحم طبيعي 100% من قشر جوز الهند — حرارة متساوية ويدوم طويلاً لجميع الأغراض.',
    descEn: '100% natural coconut-shell charcoal — even heat, long-lasting burn for all purposes.',
  },
  hookah: {
    id: 'hookah',
    ...posterUrls('hookah'),
    labelAr: 'جلسات الشيشة والمعسّل',
    labelEn: 'Hookah & Shisha Sessions',
    descAr: 'مكعبات متماسكة تحافظ على النكهة الأصلية دون تغيير الطعم.',
    descEn: 'Dense cubes that preserve the pure original flavor throughout the session.',
  },
  incense: {
    id: 'incense',
    ...posterUrls('incense'),
    labelAr: 'للبخور والعود',
    labelEn: 'Incense & Oud',
    descAr: 'جمر متوهج يدوم طويلاً ويُبرز عبير البخور والعود الأصيل.',
    descEn: 'Long-glowing ember that brings out the authentic aroma of oud and bukhoor.',
  },
  bbq: {
    id: 'bbq',
    ...posterUrls('bbq'),
    labelAr: 'الشواء الخارجي والرحلات',
    labelEn: 'Outdoor BBQ & Trips',
    descAr: 'حرارة متساوية وثابتة دون لهب مفاجئ لشواء مثالي في الرحلات.',
    descEn: 'Steady, even heat without sudden flare-ups for outdoor grilling and trips.',
  },
  restaurants: {
    id: 'restaurants',
    ...posterUrls('restaurants'),
    labelAr: 'المطاعم والمقاهي',
    labelEn: 'Restaurants & Cafés',
    descAr: 'ثبات في الأداء وسهولة في التخزين والنقل للاستخدام التجاري.',
    descEn: 'Consistent commercial performance with easy storage and transport.',
  },
  cooking: {
    id: 'cooking',
    ...posterUrls('cooking'),
    labelAr: 'الطهي التقليدي والبطيء',
    labelEn: 'Traditional & Slow Cooking',
    descAr: 'حرارة مستمرة وفترة اشتعال ممتدة للطهي التقليدي والقدور.',
    descEn: 'Continuous heat and extended burn time for traditional slow cooking.',
  },
  gatherings: {
    id: 'gatherings',
    ...posterUrls('gatherings'),
    labelAr: 'التجمعات العائلية والفعاليات',
    labelEn: 'Family Gatherings & Events',
    descAr: 'خيار واحد لجميع الأغراض في طلعاتك وتجمعاتك العائلية.',
    descEn: 'One versatile choice for every outdoor gathering and family event.',
  },
};

export const COCONUT_ORIGINAL_LIST: CoconutPoster[] = [
  COCONUT_ORIGINAL_POSTERS.main,
  COCONUT_ORIGINAL_POSTERS.hookah,
  COCONUT_ORIGINAL_POSTERS.incense,
  COCONUT_ORIGINAL_POSTERS.bbq,
  COCONUT_ORIGINAL_POSTERS.restaurants,
  COCONUT_ORIGINAL_POSTERS.cooking,
  COCONUT_ORIGINAL_POSTERS.gatherings,
];
