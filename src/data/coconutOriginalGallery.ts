/**
 * Official visual showcase for «فحم النخلة الأصلي — 1 كجم»
 * (100% Natural Coconut-Shell Charcoal Cubes for All Purposes).
 */
export type CoconutPoster = {
  id: 'main' | 'hookah' | 'bbq' | 'restaurants' | 'incense' | 'cooking' | 'gatherings';
  src: string;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
};

export const COCONUT_ORIGINAL_POSTERS: Record<CoconutPoster['id'], CoconutPoster> = {
  main: {
    id: 'main',
    src: '/assets/aistudio/Gemini_Generated_Image_2bca42a568cc2005_29fcc2a9.jpeg',
    labelAr: 'فحم النخلة الأصلي · 1 كجم',
    labelEn: 'Original Al Nakhla · 1 kg',
    descAr: 'فحم طبيعي 100% من قشر جوز الهند — حرارة متساوية ويدوم طويلاً لجميع الأغراض.',
    descEn: '100% natural coconut-shell charcoal — even heat, long-lasting burn for all purposes.',
  },
  hookah: {
    id: 'hookah',
    src: '/assets/aistudio/Gemini_Generated_Image_4193d45cc613d13c__3__3d6d1a65.jpeg',
    labelAr: 'جلسات الشيشة والمعسّل',
    labelEn: 'Hookah & Shisha Sessions',
    descAr: 'مكعبات متماسكة تحافظ على النكهة الأصلية دون تغيير الطعم.',
    descEn: 'Dense cubes that preserve the pure original flavor throughout the session.',
  },
  incense: {
    id: 'incense',
    src: '/assets/aistudio/Gemini_Generated_Image_19579a9a5d0d9870_ef280875.jpeg',
    labelAr: 'للبخور والعود',
    labelEn: 'Incense & Oud',
    descAr: 'جمر متوهج يدوم طويلاً ويُبرز عبير البخور والعود الأصيل.',
    descEn: 'Long-glowing ember that brings out the authentic aroma of oud and bukhoor.',
  },
  bbq: {
    id: 'bbq',
    src: '/assets/aistudio/Gemini_Generated_Image_4193d45cc613d13c_183207a2.jpeg',
    labelAr: 'الشواء الخارجي والرحلات',
    labelEn: 'Outdoor BBQ & Trips',
    descAr: 'حرارة متساوية وثابتة دون لهب مفاجئ لشواء مثالي في الرحلات.',
    descEn: 'Steady, even heat without sudden flare-ups for outdoor grilling and trips.',
  },
  restaurants: {
    id: 'restaurants',
    src: '/assets/aistudio/Gemini_Generated_Image_4193d45cc613d13c__4__e0ce9010.jpeg',
    labelAr: 'المطاعم والمقاهي',
    labelEn: 'Restaurants & Cafés',
    descAr: 'ثبات في الأداء وسهولة في التخزين والنقل للاستخدام التجاري.',
    descEn: 'Consistent commercial performance with easy storage and transport.',
  },
  cooking: {
    id: 'cooking',
    src: '/assets/aistudio/Gemini_Generated_Image_4193d45cc613d13c__1__937b2dd7.jpeg',
    labelAr: 'الطهي التقليدي والبطيء',
    labelEn: 'Traditional & Slow Cooking',
    descAr: 'حرارة مستمرة وفترة اشتعال ممتدة للطهي التقليدي والقدور.',
    descEn: 'Continuous heat and extended burn time for traditional slow cooking.',
  },
  gatherings: {
    id: 'gatherings',
    src: '/assets/aistudio/Gemini_Generated_Image_4193d45cc613d13c__2__41f4a9b0.jpeg',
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
