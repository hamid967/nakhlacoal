import { imgUrl } from '@/data/alNakhlaProduct';
import { COCONUT_ORIGINAL_LIST, COCONUT_ORIGINAL_POSTERS } from '@/data/coconutOriginalGallery';
import tm4 from '@/assets/trademarks/trademark-4.webp';
import productCoconutImg from '@/assets/product-coconut.jpg';
import productHookahImg from '@/assets/product-hookah.jpg';
import productBbqImg from '@/assets/product-bbq.jpg';
import productLumpImg from '@/assets/product-lump.jpg';
import productBoxImg from '@/assets/product-box.jpg';

export type ProductSpec = {
  burn: string;
  ash: string;
  carbon: string;
  moisture: string;
  heat: string;
  packaging: string;
};

export type ProductCategory = 'bbq' | 'shisha' | 'commercial' | 'export';
export type ProductUseCase = 'home' | 'restaurant' | 'lounge' | 'outdoor' | 'export';

export type Product = {
  slug: string;
  image: string;
  gallery?: string[];
  /** True when the image is an official registered trademark logo (use object-contain on warm ivory). */
  isTrademarkImage?: boolean;
  /** True when the image is a 3:4 vertical product poster (use object-contain on charcoal ground). */
  isPosterImage?: boolean;
  category: ProductCategory;
  useCases: ProductUseCase[];
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  descAr: string;
  descEn: string;
  featuresAr: string[];
  featuresEn: string[];
  useCasesAr: string[];
  useCasesEn: string[];
  specs: ProductSpec;
};

const INCENSE_GALLERY = [
  imgUrl('al-nakhla-01-main', 800, 'webp'),
  imgUrl('al-nakhla-02-details', 800, 'webp'),
  imgUrl('al-nakhla-03-lifestyle', 800, 'webp'),
  imgUrl('al-nakhla-04-collection', 800, 'webp'),
  imgUrl('al-nakhla-06-features', 800, 'webp'),
  COCONUT_ORIGINAL_POSTERS.incense.src,
];

const ALL_COCONUT_POSTERS = [productCoconutImg, ...COCONUT_ORIGINAL_LIST.map((p) => p.src)];

export const products: Product[] = [
  {
    slug: 'coconut',
    image: COCONUT_ORIGINAL_POSTERS.main.src,
    gallery: ALL_COCONUT_POSTERS,
    isPosterImage: true,
    category: 'bbq',
    useCases: ['restaurant', 'home', 'lounge', 'outdoor'],
    nameAr: 'فحم النخلة الأصلي — جوز الهند الطبيعي 100% (1 كجم)',
    nameEn: 'Original Al Nakhla — 100% Natural Coconut Charcoal (1 kg)',
    taglineAr: 'حرارة متساوية · يدوم طويلاً · لجميع الأغراض',
    taglineEn: 'Even heat · long-lasting · all-purpose',
    descAr: 'فحم طبيعي 100% من قشر جوز الهند بكثافة عالية، مثالي لجلسات الشيشة والمعسل، البخور والعود، الشواء الخارجي، الطهي التقليدي والبطيء، والمطاعم والمقاهي.',
    descEn: '100% natural pressed coconut-shell charcoal cubes with ultra-low ash and steady long burn. Built for hookah, oud & incense, outdoor BBQ, slow cooking, and restaurants.',
    featuresAr: ['100% قشر جوز هند طبيعي', 'حرارة متساوية تدوم طويلاً', 'رماد منخفض جداً وبلا رائحة', 'لجميع الأغراض — عبوة 1 كجم'],
    featuresEn: ['100% natural coconut shell', 'Even, long-lasting heat', 'Ultra-low ash & odorless', 'All-purpose 1 kg pack'],
    useCasesAr: ['الشيشة والمعسل', 'البخور والعود', 'الشواء والرحلات', 'المطاعم والمقاهي', 'الطهي التقليدي والبطيء'],
    useCasesEn: ['Hookah & Shisha', 'Incense & Oud', 'Outdoor BBQ & trips', 'Restaurants & cafés', 'Traditional slow cooking'],
    specs: { burn: '+2h', ash: '<2%', carbon: '88%', moisture: '<5%', heat: '650°C+', packaging: '1 / 5 / 10 kg' },
  },
  {
    slug: 'incense',
    image: INCENSE_GALLERY[0],
    gallery: INCENSE_GALLERY,
    isTrademarkImage: false,
    category: 'shisha',
    useCases: ['home', 'lounge'],
    nameAr: 'فحم النخلة للبخور — سريع الاشتعال (80 قرصاً)',
    nameEn: 'Al Nakhla Incense Charcoal — Quick-Light (80 Discs)',
    taglineAr: '80 قرصاً · سريع الاشتعال خلال ثوانٍ - بدون رائحة',
    taglineEn: '80 discs · Lights in seconds — odorless burn',
    descAr: 'أقراص فحم بخور فحم النخلة درجة أولى، تشتعل خلال ثوانٍ بشرارة واحدة وتحافظ على حرارة ثابتة لإطلاق أجود روائح العود والبخور دون أي طعم أو دخان دخيل.',
    descEn: 'Top-grade Al Nakhla quick-light incense discs that ignite in seconds with a single spark, holding steady heat to release the finest oud and bukhoor aromas without any off-smoke or taste.',
    featuresAr: ['عبوة 80 قرصاً', 'اشتعال فوري خلال 10 ثوانٍ', 'درجة أولى - أقراص متينة', 'مناسب لجميع أنواع العود والبخور'],
    featuresEn: ['80-disc pack', 'Instant ignition in 10 seconds', 'Grade-A durable discs', 'Ideal for all oud & bukhoor'],
    useCasesAr: ['المجالس والاستقبالات', 'المساجد والمناسبات', 'الاستخدام المنزلي اليومي'],
    useCasesEn: ['Majlis & receptions', 'Mosques & occasions', 'Daily home use'],
    specs: { burn: '~45 min', ash: '<2%', carbon: '80%', moisture: '<5%', heat: '500°C', packaging: '80 discs / pack (33mm / 40mm)' },
  },
  {
    slug: 'hookah',
    image: productHookahImg,
    gallery: [
      productHookahImg,
      COCONUT_ORIGINAL_POSTERS.hookah.src,
      COCONUT_ORIGINAL_POSTERS.restaurants.src,
    ],
    isPosterImage: false,
    category: 'shisha',
    useCases: ['lounge', 'home'],
    nameAr: 'فحم المعسل والشيشة — فحم النخلة الأصلي',
    nameEn: 'Hookah & Shisha Charcoal — Original Al Nakhla',
    taglineAr: 'مكعبات متماسكة تحافظ على النكهة الأصلية',
    taglineEn: 'Dense 100% coconut cubes — preserves original flavor',
    descAr: 'مكعبات فحم مضغوطة من قشور جوز الهند الطبيعي 100%، خالية تماماً من المواد الكيميائية والروائح الدخيلة. تمنح جلسة معسل نقية بطعم أصلي، حرارة ثابتة، ودخان نظيف لأكثر من 90 دقيقة.',
    descEn: '100% natural coconut-shell charcoal cubes, free of chemicals and off-odors. Delivers a clean, flavor-true shisha session with steady heat and pure smoke for 90+ minutes.',
    featuresAr: ['جوز هند طبيعي 100%', 'بدون كيماويات أو روائح', 'حرارة ثابتة +90 دقيقة', 'مكعبات منتظمة ورماد أبيض'],
    featuresEn: ['100% natural coconut', 'Chemical & odor free', 'Steady 90+ min burn', 'Uniform cubes, white ash'],
    useCasesAr: ['مقاهي ولاونجات شيشة', 'استخدام منزلي فاخر', 'مناسبات خاصة'],
    useCasesEn: ['Shisha lounges & cafés', 'Premium home use', 'Private events'],
    specs: { burn: '90+ min', ash: '<1.5%', carbon: '90%', moisture: '<4%', heat: '600°C', packaging: '1 kg (72/96/108 cubes)' },
  },
  {
    slug: 'bbq',
    image: productBbqImg,
    gallery: [
      productBbqImg,
      COCONUT_ORIGINAL_POSTERS.bbq.src,
      COCONUT_ORIGINAL_POSTERS.cooking.src,
      COCONUT_ORIGINAL_POSTERS.gatherings.src,
    ],
    isPosterImage: false,
    category: 'bbq',
    useCases: ['home', 'outdoor'],
    nameAr: 'فحم الشواء والرحلات — فحم النخلة الأصلي',
    nameEn: 'Outdoor BBQ & Trips Charcoal — Original Al Nakhla',
    taglineAr: 'حرارة متساوية وثابتة دون لهب مفاجئ',
    taglineEn: 'Steady, even heat without sudden flare-ups',
    descAr: 'فحم شواء طبيعي فاخر يمنحك حرارة عالية وثابتة لفترة طويلة، مع رماد أقل ودون أي روائح مزعجة، مثالي للمناسبات العائلية والرحلات البرية والطهي التقليدي البطيء.',
    descEn: 'Premium natural BBQ charcoal delivering high, steady heat for hours with minimal ash and no off-odors. Built for family gatherings, slow cooking, and outdoor escapes.',
    featuresAr: ['احتراق طويل +3 ساعات', 'حرارة ثابتة 700°C دون لهب مفاجئ', 'بدون رائحة', 'مثالي للشواء والطهي البطيء'],
    featuresEn: ['3+ hour burn', 'Steady 700°C heat, no flare-ups', 'Odor-free', 'Ideal for grilling & slow cooking'],
    useCasesAr: ['شواء خارجي ورحلات', 'طهي تقليدي وبطيء', 'تجمعات عائلية وفعاليات'],
    useCasesEn: ['Outdoor BBQ & trips', 'Traditional slow cooking', 'Family gatherings & events'],
    specs: { burn: '+3h', ash: '<3%', carbon: '85%', moisture: '<6%', heat: '700°C+', packaging: '1 / 5 / 10 / 15 kg' },
  },
  {
    slug: 'compressed',
    image: productLumpImg,
    gallery: [
      productLumpImg,
      COCONUT_ORIGINAL_POSTERS.restaurants.src,
      COCONUT_ORIGINAL_POSTERS.cooking.src,
    ],
    isPosterImage: false,
    category: 'commercial',
    useCases: ['restaurant'],
    nameAr: 'فحم المطاعم والمقاهي — فحم النخلة الأصلي',
    nameEn: 'Restaurants & Cafés Charcoal — Commercial Grade',
    taglineAr: 'ثبات في الأداء وسهولة في التخزين والنقل',
    taglineEn: 'Consistent performance, easy storage & transport',
    descAr: 'فحم عالي الكثافة مصمم للمطاعم والمقاهي والفنادق، يمنحك أطول زمن احتراق وحرارة قوية متواصلة مع سهولة التخزين والنقل وكفاءة اقتصادية عالية.',
    descEn: 'High-density charcoal built for restaurants, cafés, and hotels — delivering sustained high heat, consistent performance, and compact storage.',
    featuresAr: ['احتراق +4 ساعات', 'ثبات عالي في الأداء', 'سهولة التخزين والنقل', 'اقتصادي للمطاعم والمقاهي'],
    featuresEn: ['4+ hour burn', 'Consistent heat output', 'Easy storage & handling', 'Cost-effective for HoReCa'],
    useCasesAr: ['مطاعم المشاوي', 'المقاهي واللاونجات', 'فنادق وضيافة تجارية'],
    useCasesEn: ['Grill restaurants', 'Cafés & lounges', 'Hotels & commercial catering'],
    specs: { burn: '+4h', ash: '<3%', carbon: '86%', moisture: '<6%', heat: '750°C+', packaging: '10 kg commercial cartons' },
  },
  {
    slug: 'export',
    image: productBoxImg,
    gallery: [productBoxImg, tm4, COCONUT_ORIGINAL_POSTERS.main.src],
    isTrademarkImage: false,
    category: 'export',
    useCases: ['export'],
    nameAr: 'علبة التصدير الفاخرة — علامة باعشن',
    nameEn: 'Premium Export Box — Baashen',
    taglineAr: 'تغليف فاخر للتصدير وتخصيص العلامة',
    taglineEn: 'Luxury export packaging & private label',
    descAr: 'علبة فاخرة قابلة للتخصيص بعلامتك التجارية، مصممة للأسواق الفاخرة العالمية مع خيارات تغليف متعددة وحاويات تصدير كاملة.',
    descEn: 'A luxury, customizable retail box designed for premium global markets with private-label options and full container exports.',
    featuresAr: ['تخصيص العلامة التجارية', 'تغليف فاخر', 'جاهز للتصدير', 'حاويات 20/40 قدم'],
    featuresEn: ['Private label', 'Luxury packaging', 'Export-ready', '20/40 ft containers'],
    useCasesAr: ['التصدير العالمي', 'متاجر فاخرة', 'فنادق 5 نجوم'],
    useCasesEn: ['Global export', 'Premium retail', '5-star hotels'],
    specs: { burn: 'Mixed', ash: '<3%', carbon: '85%+', moisture: '<6%', heat: '700°C+', packaging: '20 / 40 ft container' },
  },
];

export const getProduct = (slug: string) => products.find((p) => p.slug === slug);
