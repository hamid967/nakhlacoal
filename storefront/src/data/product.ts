export const WHATSAPP_NUMBER = '966540060085';

/**
 * مصدر البيانات المركزي لمنتج «فحم النخلة للبخور».
 * كل نص أو رابط صورة أو رابط تواصل يخص صفحة المنتج وقسم الرئيسية يُعدَّل من هذا الملف فقط.
 *
 * قاعدة المحتوى: لا نضيف هنا أي ادعاء عن السلامة أو خلو المنتج من الكيماويات أو مدة الاحتراق
 * أو شهادات أو وزن أو أبعاد أو بلد منشأ أو سعر أو مخزون إلا بعد توفر مستند يثبته.
 */

export const SITE_URL = 'https://alnakhlacoal.com';
export const PRODUCT_PATH = '/products/al-nakhla-coal';
export const PRODUCT_URL = `${SITE_URL}${PRODUCT_PATH}`;

/** عدد الأقراص في العبوة — يُستخدم في الرسائل والبيانات المنظمة */
export const DISC_COUNT = 80;

type Bi = { ar: string; en: string };

/* ──────────────────────────── الصور ──────────────────────────── */

export const IMAGE_BASE = '/images/products/al-nakhla';
/** الأحجام المولّدة بواسطة scripts/optimize-al-nakhla-images.mjs */
export const IMAGE_WIDTHS = [480, 800, 1024] as const;

export type ProductImage = {
  id: string;
  /** اسم الملف بدون الحجم والامتداد */
  file: string;
  label: Bi;
  alt: Bi;
  /**
   * اجعلها true لإخفاء الصورة من المعرض دون حذفها.
   * الصورتان 05 و06 تحتويان نصوصًا مطبوعة تحتاج مراجعة قبل النشر (انظر تقرير التسليم).
   */
  hidden?: boolean;
};

/** مرتبة حسب الأهمية التسويقية: الأولى هي الصورة الرئيسية */
export const productImages: ProductImage[] = [
  {
    id: 'main',
    file: 'al-nakhla-01-main',
    label: { ar: 'العبوة الرئيسية', en: 'The pack' },
    alt: {
      ar: 'عبوة فحم النخلة للبخور السوداء بزخرفة ذهبية بجانب مبخرة وأقراص فحم على سطح رخامي',
      en: 'Al Nakhla incense charcoal black pack with gold ornament beside a brass incense burner and charcoal discs on marble',
    },
  },
  {
    id: 'details',
    file: 'al-nakhla-02-details',
    label: { ar: 'تفاصيل الأقراص', en: 'Disc details' },
    alt: {
      ar: 'العبوة مع لفائف أقراص الفحم المغلّفة وأقراص مفردة وملقط نحاسي وقطع عود',
      en: 'The pack with foil-wrapped charcoal disc rolls, loose discs, a brass tongs and oud chips',
    },
  },
  {
    id: 'lifestyle',
    file: 'al-nakhla-03-lifestyle',
    label: { ar: 'تجربة البخور', en: 'The incense moment' },
    alt: {
      ar: 'مجلس عربي فيه عبوة فحم النخلة ومبخرة نحاسية يتصاعد منها الدخان وفنجان قهوة وقطع عود على صينية خشبية',
      en: 'A majlis scene with the Al Nakhla pack, a brass burner with rising smoke, a coffee cup and oud chips on a wooden tray',
    },
  },
  {
    id: 'collection',
    file: 'al-nakhla-04-collection',
    label: { ar: 'مجموعة العبوات', en: 'The collection' },
    alt: {
      ar: 'مجموعة عبوات فحم النخلة للبخور مع مبخرة نحاسية وأقراص فحم وقطع عود',
      en: 'A stack of Al Nakhla incense charcoal packs with a brass burner, charcoal discs and oud chips',
    },
  },
  {
    id: 'size',
    hidden: true, // يحتوي نصًا مطبوعًا غير موثق؛ أخفيناه في المتجر الجديد حتى المراجعة
    file: 'al-nakhla-05-size',
    label: { ar: 'أبعاد العبوة', en: 'Pack size' },
    alt: {
      ar: 'عبوة فحم النخلة مع بطاقات تعريفية بحجم العبوة وعدد الأقراص',
      en: 'The Al Nakhla pack with info cards about pack size and disc count',
    },
  },
  {
    id: 'features',
    hidden: true, // يحتوي نصًا مطبوعًا غير موثق؛ أخفيناه في المتجر الجديد حتى المراجعة
    file: 'al-nakhla-06-features',
    label: { ar: 'مميزات المنتج', en: 'Product features' },
    alt: {
      ar: 'عبوة فحم النخلة مع بطاقات مميزات المنتج',
      en: 'The Al Nakhla pack with product feature cards',
    },
  },
];

export const visibleImages = () => productImages.filter((i) => !i.hidden);

export const imgUrl = (file: string, width: number, ext: 'webp' | 'avif' = 'webp') =>
  `${IMAGE_BASE}/${file}-${width}.${ext}`;
export const imgSrcSet = (file: string, ext: 'webp' | 'avif' = 'webp') =>
  IMAGE_WIDTHS.map((w) => `${imgUrl(file, w, ext)} ${w}w`).join(', ');
export const thumbUrl = (file: string) => imgUrl(file, 160);

/* ──────────────────────────── الهوية والنصوص ──────────────────────────── */

export const product = {
  name: { ar: 'فحم النخلة للبخور', en: 'Al Nakhla Coal' } as Bi,
  category: { ar: 'فحم البخور والعود', en: 'Incense & oud charcoal' } as Bi,
  badge: { ar: 'سريع الاشتعال', en: 'Quick-light' } as Bi,
  eyebrow: { ar: 'أصالة الضيافة العربية', en: 'The spirit of Arabian hospitality' } as Bi,
  headline: {
    ar: ['فخامة البخور', 'تبدأ من الفحم'],
    en: ['The luxury of incense', 'begins with the coal'],
  } as { ar: string[]; en: string[] },
  subhead: { ar: 'جمرٌ يدوم.. وعبيرٌ يليق بضيافتك', en: 'An ember that lasts — a fragrance worthy of your hospitality' } as Bi,
  heroText: {
    ar: '80 قرصًا من فحم النخلة سريع الاشتعال، لتكتمل بها تفاصيل ضيافتك.',
    en: '80 quick-light discs of Al Nakhla charcoal, to complete every detail of your hospitality.',
  } as Bi,
  description: {
    ar: 'اكتشف تجربة بخور استثنائية مع فحم النخلة، المصمم بعناية لعشاق العود والبخور الأصيل. تحتوي كل عبوة على 80 قرصًا متوسط الحجم، سهلة الاستخدام وسريعة الاشتعال، لتمنحك تجربة عطرية متكاملة في مجالسك ومناسباتك ولحظاتك اليومية.',
    en: 'Discover an exceptional incense experience with Al Nakhla charcoal, designed with care for lovers of oud and authentic bukhoor. Each pack holds 80 medium-sized discs that are easy to use and quick to light, for a complete fragrance experience in your majlis, your occasions and your everyday moments.',
  } as Bi,
  /** فقرة قصيرة تحمل الكلمات المفتاحية بشكل طبيعي */
  seoParagraph: {
    ar: 'فحم النخلة فحم بخور سريع الاشتعال للعود والمباخر، في عبوة من 80 قرصًا متوسط الحجم تناسب الأفراد وطلبات فحم البخور بالجملة في السعودية.',
    en: 'Al Nakhla is a quick-light incense charcoal for oud and incense burners, in a pack of 80 medium-sized discs for individual buyers and wholesale incense-charcoal orders in Saudi Arabia.',
  } as Bi,
};

/** بطاقات المواصفات الأربع بجانب المعرض */
export type SpecCard = { id: 'count' | 'form' | 'size' | 'use'; value: Bi; label: Bi };
export const specCards: SpecCard[] = [
  { id: 'count', value: { ar: '80', en: '80' }, label: { ar: 'قرصًا في العبوة', en: 'discs per pack' } },
  { id: 'form', value: { ar: 'أقراص', en: 'Discs' }, label: { ar: 'شكل الفحم', en: 'Charcoal form' } },
  { id: 'size', value: { ar: 'متوسط', en: 'Medium' }, label: { ar: 'حجم القرص', en: 'Disc size' } },
  { id: 'use', value: { ar: 'البخور والعود', en: 'Incense & oud' }, label: { ar: 'الاستخدام', en: 'Use' } },
];

export type Feature = { id: 'ignite' | 'clean' | 'natural' | 'size' | 'economy'; title: Bi; text: Bi };
export const features: Feature[] = [
  {
    id: 'ignite',
    title: { ar: 'اشتعال سريع', en: 'Quick lighting' },
    text: { ar: 'تجربة استخدام سهلة ومريحة دون انتظار طويل.', en: 'An easy, comfortable experience without a long wait.' },
  },
  {
    id: 'clean',
    title: { ar: 'احتراق نظيف', en: 'Clean burn' },
    text: { ar: 'احتراق يساعد على الاستمتاع برائحة البخور والعود.', en: 'A burn that lets you enjoy the scent of incense and oud.' },
  },
  {
    id: 'natural',
    title: { ar: 'مكونات طبيعية', en: 'Natural ingredients' },
    text: {
      ar: 'فحم مصنوع من مواد طبيعية وفق المواصفات المعتمدة للمنتج.',
      en: 'Charcoal made from natural materials, according to the approved product specifications.',
    },
  },
  {
    id: 'size',
    title: { ar: 'حجم عملي', en: 'Practical size' },
    text: { ar: 'أقراص متوسطة الحجم سهلة الاستخدام والتخزين.', en: 'Medium-sized discs that are easy to use and store.' },
  },
  {
    id: 'economy',
    title: { ar: 'استخدام اقتصادي', en: 'Economical use' },
    text: {
      ar: '80 قرصًا في عبوة واحدة تلبي احتياجات الاستخدام اليومي والمناسبات.',
      en: '80 discs in one pack, covering everyday use and occasions.',
    },
  },
];

export const hospitality = {
  imageId: 'lifestyle',
  title: { ar: 'لكل مجلسٍ عبيره', en: 'Every majlis has its fragrance' } as Bi,
  text: {
    ar: 'من قهوتك الصباحية إلى استقبال ضيوفك، يرافقك فحم النخلة لتمنح مجالسك لمسة من عبق الأصالة العربية.',
    en: 'From your morning coffee to welcoming your guests, Al Nakhla accompanies you, giving your gatherings a touch of authentic Arabian fragrance.',
  } as Bi,
};

export const specsTable: { label: Bi; value: Bi }[] = [
  { label: { ar: 'اسم المنتج', en: 'Product' }, value: { ar: 'فحم النخلة للبخور', en: 'Al Nakhla Coal for incense' } },
  { label: { ar: 'العلامة التجارية', en: 'Brand' }, value: { ar: 'النخلة', en: 'Al Nakhla' } },
  { label: { ar: 'عدد الأقراص', en: 'Discs per pack' }, value: { ar: '80 قرصًا', en: '80 discs' } },
  { label: { ar: 'الشكل', en: 'Shape' }, value: { ar: 'أقراص دائرية', en: 'Round discs' } },
  { label: { ar: 'الحجم', en: 'Size' }, value: { ar: 'متوسط', en: 'Medium' } },
  { label: { ar: 'نوع الاشتعال', en: 'Ignition' }, value: { ar: 'سريع الاشتعال', en: 'Quick-light' } },
  { label: { ar: 'الاستخدام', en: 'Use' }, value: { ar: 'البخور والعود', en: 'Incense & oud' } },
  {
    label: { ar: 'المناسبات', en: 'Occasions' },
    value: { ar: 'الاستخدام اليومي والضيافة والمناسبات', en: 'Everyday use, hospitality and occasions' },
  },
];

/** تنبيه الاستخدام الآمن — يظهر مع الأسئلة الشائعة */
export const safetyNote = {
  title: { ar: 'تنبيه الاستخدام الآمن', en: 'Safe-use notice' } as Bi,
  text: {
    ar: 'اتبع تعليمات الاستخدام المطبوعة على العبوة. الفحم المشتعل يطلق غاز أول أكسيد الكربون السام، فلا تُشعله في الأماكن المغلقة أو غير المهوّاة، ولا تترك الجمر دون مراقبة، وأبعده عن متناول الأطفال.',
    en: 'Follow the usage instructions printed on the pack. Burning charcoal releases toxic carbon monoxide: never light it in closed or unventilated spaces, never leave embers unattended, and keep it away from children.',
  } as Bi,
};

export const faq: { q: Bi; a: Bi }[] = [
  {
    q: { ar: 'كم عدد الأقراص داخل العبوة؟', en: 'How many discs are in the pack?' },
    a: { ar: 'تحتوي العبوة الواحدة على 80 قرصًا.', en: 'Each pack contains 80 discs.' },
  },
  {
    q: { ar: 'هل الفحم سريع الاشتعال؟', en: 'Is the charcoal quick-light?' },
    a: { ar: 'نعم، فحم النخلة للبخور مصنّف سريع الاشتعال.', en: 'Yes. Al Nakhla incense charcoal is a quick-light charcoal.' },
  },
  {
    q: { ar: 'هل يناسب البخور والعود؟', en: 'Is it suitable for incense and oud?' },
    a: { ar: 'نعم، هو مخصص للبخور والعود.', en: 'Yes. It is made for incense and oud.' },
  },
  {
    q: { ar: 'ما حجم أقراص الفحم؟', en: 'What size are the discs?' },
    a: { ar: 'أقراص دائرية متوسطة الحجم، سهلة الاستخدام والتخزين.', en: 'Round, medium-sized discs that are easy to use and store.' },
  },
  {
    q: { ar: 'هل يناسب الاستخدام اليومي؟', en: 'Is it suitable for everyday use?' },
    a: {
      ar: 'نعم، يناسب الاستخدام اليومي والمجالس والضيافة والمناسبات.',
      en: 'Yes. It suits everyday use, majlis gatherings, hospitality and occasions.',
    },
  },
  {
    q: { ar: 'كيف يمكنني طلب المنتج؟', en: 'How can I order?' },
    a: {
      ar: 'اضغط «اطلب فحم النخلة الآن» لتصلك رسالة واتساب جاهزة بالكمية التي اخترتها، وسيؤكد لك فريق المبيعات السعر والتوفر وخيارات التوصيل.',
      en: 'Tap “Order Al Nakhla now” to open a ready WhatsApp message with your chosen quantity. Our sales team will confirm price, availability and delivery options.',
    },
  },
  {
    q: { ar: 'هل تتوفر طلبات الجملة والتوزيع؟', en: 'Do you take wholesale and distribution orders?' },
    a: {
      ar: 'نعم، نستقبل استفسارات الجملة والتوزيع. اطلب عرض سعر أو تواصل مع المبيعات.',
      en: 'Yes, we welcome wholesale and distribution enquiries. Request a quote or contact sales.',
    },
  },
];

export const trade = {
  title: { ar: 'شريكك في عالم البخور والعود', en: 'Your partner in the world of incense and oud' } as Bi,
  text: {
    ar: 'لأصحاب محلات العود والعطور والبخور والموزعين، يسعدنا استقبال استفساراتكم حول طلبات الجملة وفرص التعاون التجاري.',
    en: 'For oud, perfume and incense shops and distributors, we welcome your enquiries about wholesale orders and trade partnerships.',
  } as Bi,
};

/* ──────────────────────────── الطلب عبر واتساب ──────────────────────────── */

/** رسالة الطلب حسب القالب المعتمد؛ الكمية والرابط يُحقنان وقت الضغط */
export function orderMessage(quantity: number): string {
  const q = Math.max(1, Math.floor(quantity) || 1);
  return [
    'السلام عليكم ورحمة الله وبركاته',
    '',
    'أرغب في طلب فحم النخلة للبخور.',
    '',
    'المنتج: فحم النخلة سريع الاشتعال',
    `عدد الأقراص: ${DISC_COUNT} قرصًا`,
    `الكمية المطلوبة: ${q}`,
    '',
    'أرجو إفادتي بالسعر والتوفر وخيارات التوصيل.',
    '',
    'رابط المنتج:',
    PRODUCT_URL,
  ].join('\n');
}

export const inquiryMessage = [
  'السلام عليكم ورحمة الله وبركاته',
  '',
  'أرغب بالاستفسار عن فحم النخلة للبخور (80 قرصًا).',
  '',
  'رابط المنتج:',
  PRODUCT_URL,
].join('\n');

export const whatsappUrl = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
export const orderUrl = (quantity: number) => whatsappUrl(orderMessage(quantity));
export const inquiryUrl = () => whatsappUrl(inquiryMessage);

/* ──────────────────────────── SEO ──────────────────────────── */

export const seo = {
  title: { ar: 'فحم النخلة للبخور سريع الاشتعال | 80 قرصًا', en: 'Al Nakhla Quick-Light Incense Charcoal | 80 Discs' } as Bi,
  description: {
    ar: 'اكتشف فحم النخلة للبخور والعود، عبوة تحتوي على 80 قرصًا متوسط الحجم وسريع الاشتعال، مناسب للاستخدام اليومي والمجالس والمناسبات.',
    en: 'Discover Al Nakhla charcoal for incense and oud: a pack of 80 medium-sized quick-light discs, suited to everyday use, majlis gatherings and occasions.',
  } as Bi,
};

/** Product JSON-LD — بلا سعر ولا تقييمات ولا مخزون (غير مؤكدة) */
export function productJsonLd(lang: 'ar' | 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${PRODUCT_URL}#product`,
    url: PRODUCT_URL,
    name: product.name[lang],
    alternateName: lang === 'ar' ? 'Al Nakhla Coal' : 'فحم النخلة للبخور',
    description: seo.description[lang],
    category: product.category[lang],
    brand: { '@type': 'Brand', name: lang === 'ar' ? 'النخلة' : 'Al Nakhla' },
    image: visibleImages().map((i) => `${SITE_URL}${imgUrl(i.file, 1024)}`),
    additionalProperty: [
      { '@type': 'PropertyValue', name: lang === 'ar' ? 'عدد الأقراص' : 'Discs per pack', value: DISC_COUNT },
      { '@type': 'PropertyValue', name: lang === 'ar' ? 'نوع الاشتعال' : 'Ignition', value: lang === 'ar' ? 'سريع الاشتعال' : 'Quick-light' },
      { '@type': 'PropertyValue', name: lang === 'ar' ? 'الحجم' : 'Size', value: lang === 'ar' ? 'متوسط' : 'Medium' },
    ],
  };
}

export function faqJsonLd(lang: 'ar' | 'en') {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q[lang],
      acceptedAnswer: { '@type': 'Answer', text: f.a[lang] },
    })),
  };
}

/* ──────────────────────────── بيانات التواصل (من brand.ts الأصلي، الموثقة فقط) ──────────────────────────── */
export const contact = {
  phoneDisplay: '+966 54 006 0085',
  phoneHref: 'tel:+966540060085',
  email: 'sale@alnakhlacoal.com',
  address: 'سوق الفحم، البلد، جدة — المملكة العربية السعودية',
  legalName: 'شركة فحم النخلة',
  cr: '7011423162',
  vat: '314632743400003',
};
export const quoteMessage = [
  'السلام عليكم ورحمة الله وبركاته',
  '',
  'أرغب بطلب عرض سعر لكميات الجملة من فحم النخلة للبخور (عبوة 80 قرصًا).',
  '',
  'الكمية التقريبية:',
  'المدينة:',
  'اسم المحل / الشركة:',
].join('\n');
export const quoteUrl = () => whatsappUrl(quoteMessage);
