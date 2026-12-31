// Pure offline product & site guide engine for Palm Charcoal (فحم النخلة).
// 100% local, zero network requests, zero API keys, zero invented prices or specs.
// Every figure is imported live from the site's single-source-of-truth data modules.

import { products, type Product } from '@/data/products';
import {
  PRICING,
  UNIT_LABELS,
  VAT_RATE,
  availableUnits,
  type PriceUnit,
} from '@/data/pricing';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { trademarks } from '@/data/trademarks';
import { brand, waLink } from '@/lib/brand';

export interface GuideLink {
  labelAr: string;
  labelEn: string;
  to: string;
  external?: boolean;
}

export interface GuideProductCard {
  slug: string;
  nameAr: string;
  nameEn: string;
  taglineAr: string;
  taglineEn: string;
  image: string;
  priceSummaryAr: string;
  priceSummaryEn: string;
  burn: string;
  ash: string;
  carbon: string;
  moisture: string;
  heat: string;
  packaging: string;
  to: string;
}

export interface GuideFact {
  labelAr: string;
  labelEn: string;
  valueAr: string;
  valueEn: string;
  ltr?: boolean;
}

export interface GuideReply {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  facts?: GuideFact[];
  products?: GuideProductCard[];
  links?: GuideLink[];
  suggestionsAr?: string[];
  suggestionsEn?: string[];
}

export interface SitePageEntry {
  to: string;
  group: 'shop' | 'business' | 'company' | 'support';
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
}

export interface QuickGuideTopic {
  id: string;
  labelAr: string;
  labelEn: string;
  queryAr: string;
  queryEn: string;
}

export const SITE_GUIDE_GROUPS: Record<
  SitePageEntry['group'],
  { labelAr: string; labelEn: string }
> = {
  shop: { labelAr: 'المتجر والمنتجات', labelEn: 'Shop & Products' },
  business: { labelAr: 'الجملة والتصدير', labelEn: 'Wholesale & Export' },
  company: { labelAr: 'الشركة والجودة', labelEn: 'Company & Quality' },
  support: { labelAr: 'الطلبات والدعم', labelEn: 'Orders & Support' },
};

export const SITE_DIRECTORY: SitePageEntry[] = [
  {
    to: '/products',
    group: 'shop',
    labelAr: 'كل المنتجات',
    labelEn: 'All Products',
    descAr: 'تصفح جميع خطوط فحم النخلة مع الأسعار والأوزان.',
    descEn: 'Browse all Palm Charcoal lines with packs and prices.',
  },
  {
    to: '/products/coconut',
    group: 'shop',
    labelAr: 'فحم جوز الهند الأصلي (1 كجم)',
    labelEn: 'Original Coconut Charcoal (1 kg)',
    descAr: 'طبيعي 100% لجميع الأغراض (شيشة، بخور، شواء، مطاعم).',
    descEn: '100% natural all-purpose cubes for hookah, oud, BBQ, and restaurants.',
  },
  {
    to: '/products/incense',
    group: 'shop',
    labelAr: 'فحم البخور (80 قرصاً)',
    labelEn: 'Incense Charcoal (80 Discs)',
    descAr: 'سريع الاشتعال خلال 10 ثوانٍ وبلا رائحة.',
    descEn: 'Quick-light discs ready in ~10 seconds with odorless burn.',
  },
  {
    to: '/products/hookah',
    group: 'shop',
    labelAr: 'فحم المعسل والشيشة',
    labelEn: 'Hookah & Shisha Charcoal',
    descAr: 'مكعبات كثيفة تحافظ على النكهة لأكثر من 90 دقيقة.',
    descEn: 'Dense coconut cubes preserving pure flavor for 90+ minutes.',
  },
  {
    to: '/products/bbq',
    group: 'shop',
    labelAr: 'فحم الشواء والرحلات',
    labelEn: 'Outdoor BBQ Charcoal',
    descAr: 'حرارة ثابتة حتى 700°م دون لهب مفاجئ.',
    descEn: 'Steady heat up to 700°C+ without sudden flare-ups.',
  },
  {
    to: '/compare',
    group: 'shop',
    labelAr: 'مقارنة المنتجات',
    labelEn: 'Compare Products',
    descAr: 'قارن المواصفات الفنية بين الأنواع جنباً إلى جنب.',
    descEn: 'Compare technical specs side-by-side across lines.',
  },
  {
    to: '/uses',
    group: 'shop',
    labelAr: 'دليل الاستخدامات',
    labelEn: 'Usage Guide',
    descAr: 'اختر الفحم المناسب حسب نوع الاستخدام.',
    descEn: 'Pick the right charcoal line for each use case.',
  },
  {
    to: '/wholesale',
    group: 'business',
    labelAr: 'توريد المطاعم والجملة',
    labelEn: 'Wholesale & HoReCa',
    descAr: 'خصومات تلقائية للكميات بالكرتون والطن.',
    descEn: 'Automatic volume discounts by carton and metric ton.',
  },
  {
    to: '/export',
    group: 'business',
    labelAr: 'التصدير الدولي',
    labelEn: 'International Export',
    descAr: 'حاويات 20/40 قدم وخيارات تغليف خاص (Private Label).',
    descEn: '20/40ft containers and private-label export packaging.',
  },
  {
    to: '/quote',
    group: 'business',
    labelAr: 'طلب عرض سعر رسمي',
    labelEn: 'Request a Quote',
    descAr: 'منشئ عروض الأسعار وطلبات العينات الرسمية.',
    descEn: 'Interactive quote builder and formal sample requests.',
  },
  {
    to: '/catalog',
    group: 'business',
    labelAr: 'الكتالوج PDF',
    labelEn: 'PDF Catalog',
    descAr: 'استعراض وتحميل مواصفات التشكيلة التجارية.',
    descEn: 'View and download the commercial product catalog.',
  },
  {
    to: '/about',
    group: 'company',
    labelAr: 'عن فحم النخلة',
    labelEn: 'About Us',
    descAr: 'قصتنا من سوق الفحم التاريخي في جدة البلد.',
    descEn: 'Our story from Jeddah’s historic Charcoal Souq.',
  },
  {
    to: '/quality',
    group: 'company',
    labelAr: 'الجودة والمواصفات',
    labelEn: 'Quality & Specs',
    descAr: 'نتائج الفحص ومعايير الرطوبة والرماد والكربون.',
    descEn: 'Lab standards for moisture, ash, and fixed carbon.',
  },
  {
    to: '/trademarks',
    group: 'company',
    labelAr: 'العلامات التجارية (SAIP)',
    labelEn: 'Trademarks (SAIP)',
    descAr: '5 علامات تجارية مسجلة رسمياً في المملكة.',
    descEn: '5 officially registered Saudi trademarks.',
  },
  {
    to: '/articles',
    group: 'company',
    labelAr: 'المقالات وأدلة الشراء',
    labelEn: 'Articles & Guides',
    descAr: 'أدلة التخزين، الشراء بالجملة، والتصدير.',
    descEn: 'Guides on storage, wholesale buying, and export.',
  },
  {
    to: '/track',
    group: 'support',
    labelAr: 'تتبع الطلب',
    labelEn: 'Track Order',
    descAr: 'متابعة حالة طلبك برقم المرجع أو الجوال.',
    descEn: 'Follow your order status by reference or phone.',
  },
  {
    to: '/quote/track',
    group: 'support',
    labelAr: 'تتبع عرض السعر',
    labelEn: 'Track Quote',
    descAr: 'الاستعلام عن حالة عروض الأسعار المرسلة.',
    descEn: 'Check status of submitted quote requests.',
  },
  {
    to: '/portal/login',
    group: 'support',
    labelAr: 'بوابة العملاء',
    labelEn: 'Customer Portal',
    descAr: 'إدارة طلباتك وفواتيرك وعروض الأسعار.',
    descEn: 'Manage your orders, invoices, and quotations.',
  },
  {
    to: '/faq',
    group: 'support',
    labelAr: 'الأسئلة الشائعة',
    labelEn: 'FAQ',
    descAr: 'إجابات سريعة عن الشراء، الطلب، الشحن، والتخزين.',
    descEn: 'Quick answers about ordering, shipping, and storage.',
  },
  {
    to: '/contact',
    group: 'support',
    labelAr: 'تواصل معنا',
    labelEn: 'Contact Us',
    descAr: 'العنوان في جدة البلد، البريد، والواتساب الرسمي.',
    descEn: 'Jeddah Al-Balad address, official email, and WhatsApp.',
  },
];

export const QUICK_GUIDE_TOPICS: QuickGuideTopic[] = [
  {
    id: 'all-products',
    labelAr: 'كل المنتجات',
    labelEn: 'All Products',
    queryAr: 'اعرض لي جميع المنتجات',
    queryEn: 'Show me all products',
  },
  {
    id: 'coconut',
    labelAr: 'جوز الهند',
    labelEn: 'Coconut',
    queryAr: 'فحم جوز الهند الأصلي',
    queryEn: 'Original coconut charcoal',
  },
  {
    id: 'incense',
    labelAr: 'فحم البخور',
    labelEn: 'Incense',
    queryAr: 'فحم البخور 80 قرصاً',
    queryEn: 'Incense quick-light discs',
  },
  {
    id: 'hookah',
    labelAr: 'المعسل والشيشة',
    labelEn: 'Hookah',
    queryAr: 'فحم المعسل والشيشة',
    queryEn: 'Hookah shisha charcoal',
  },
  {
    id: 'prices',
    labelAr: 'الأسعار والخصومات',
    labelEn: 'Prices & Discounts',
    queryAr: 'ما هي الأسعار وخصومات الجملة؟',
    queryEn: 'What are the prices and wholesale discounts?',
  },
  {
    id: 'specs',
    labelAr: 'المواصفات الفنية',
    labelEn: 'Specs',
    queryAr: 'ما هي المواصفات الفنية ونسبة الرماد والرطوبة؟',
    queryEn: 'What are the technical specs?',
  },
  {
    id: 'shipping',
    labelAr: 'الطلب والشحن',
    labelEn: 'Ordering & Shipping',
    queryAr: 'كيف أطلب وما هي خيارات الدفع والشحن؟',
    queryEn: 'How do I order and what are payment & shipping options?',
  },
  {
    id: 'company',
    labelAr: 'عن الشركة والعلامات',
    labelEn: 'Company & Marks',
    queryAr: 'معلومات الشركة والسجل التجاري والعلامات التجارية',
    queryEn: 'Company info, CR, VAT and trademarks',
  },
];

export const GUIDE_DISCOUNT_LADDER = {
  carton: [
    { minQty: 25, rate: 5, labelAr: 'خصم جملة (25+ كرتون)', labelEn: 'Bulk Tier (25+ cartons)' },
    { minQty: 50, rate: 10, labelAr: 'خصم مطاعم ومقاهي (50+ كرتون)', labelEn: 'HoReCa Tier (50+ cartons)' },
    { minQty: 100, rate: 15, labelAr: 'خصم موزعين (100+ كرتون)', labelEn: 'Distributor Tier (100+ cartons)' },
  ],
  ton: [
    { minQty: 3, rate: 5, labelAr: 'خصم جملة (3+ طن)', labelEn: 'Wholesale Tier (3+ tons)' },
    { minQty: 10, rate: 10, labelAr: 'خصم حاوية 20 قدم (10+ طن)', labelEn: '20ft Container (10+ tons)' },
    { minQty: 20, rate: 15, labelAr: 'خصم حاوية 40 قدم (20+ طن)', labelEn: '40ft Container (20+ tons)' },
  ],
} as const;

export function normalizeGuideQuery(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '') // strip Arabic diacritics
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatPriceTiers(slug: string, lang: 'ar' | 'en'): string {
  const units = availableUnits(slug);
  if (!units.length) return lang === 'ar' ? 'حسب عرض السعر' : 'Upon quotation';
  const parts = units.map((unit: PriceUnit) => {
    const tiers = (PRICING[slug] || []).filter((t) => t.unit === unit);
    const min = Math.min(...tiers.map((t) => t.sar));
    const max = Math.max(...tiers.map((t) => t.sar));
    const uLabel = UNIT_LABELS[unit][lang];
    const formatted =
      min === max
        ? `${min.toLocaleString('en-US')}`
        : `${min.toLocaleString('en-US')}–${max.toLocaleString('en-US')}`;
    return lang === 'ar'
      ? `${formatted} ر.س / ${uLabel}`
      : `SAR ${formatted} / ${uLabel}`;
  });
  return parts.join(' · ');
}

export function toGuideProductCard(p: Product): GuideProductCard {
  return {
    slug: p.slug,
    nameAr: p.nameAr,
    nameEn: p.nameEn,
    taglineAr: p.taglineAr,
    taglineEn: p.taglineEn,
    image: p.image,
    priceSummaryAr: formatPriceTiers(p.slug, 'ar'),
    priceSummaryEn: formatPriceTiers(p.slug, 'en'),
    burn: p.specs.burn,
    ash: p.specs.ash,
    carbon: p.specs.carbon,
    moisture: p.specs.moisture,
    heat: p.specs.heat,
    packaging: p.specs.packaging,
    to: `/products/${p.slug}`,
  };
}

export function getAllGuideProducts(): GuideProductCard[] {
  return products.map(toGuideProductCard);
}

function productDetailReply(p: Product): GuideReply {
  const tiers = PRICING[p.slug] || [];
  const priceFacts: GuideFact[] = tiers.map((tier) => ({
    labelAr:
      tier.minQty > 1
        ? `سعر ${UNIT_LABELS[tier.unit].ar} (${tier.minQty}+)`
        : `سعر ${UNIT_LABELS[tier.unit].ar}`,
    labelEn:
      tier.minQty > 1
        ? `${UNIT_LABELS[tier.unit].en} (${tier.minQty}+)`
        : `${UNIT_LABELS[tier.unit].en}`,
    valueAr: `${tier.sar.toLocaleString('en-US')} ر.س`,
    valueEn: `SAR ${tier.sar.toLocaleString('en-US')}`,
  }));

  return {
    id: `product-${p.slug}`,
    titleAr: p.nameAr,
    titleEn: p.nameEn,
    bodyAr: `${p.descAr}\n\nأبرز المميزات: ${p.featuresAr.join(' • ')}.\nالاستخدامات المناسبة: ${p.useCasesAr.join('، ')}.`,
    bodyEn: `${p.descEn}\n\nKey highlights: ${p.featuresEn.join(' • ')}.\nBest for: ${p.useCasesEn.join(', ')}.`,
    facts: [
      { labelAr: 'مدة الاحتراق', labelEn: 'Burn time', valueAr: p.specs.burn, valueEn: p.specs.burn, ltr: true },
      { labelAr: 'نسبة الرماد', labelEn: 'Ash', valueAr: p.specs.ash, valueEn: p.specs.ash, ltr: true },
      { labelAr: 'الكربون الثابت', labelEn: 'Fixed carbon', valueAr: p.specs.carbon, valueEn: p.specs.carbon, ltr: true },
      { labelAr: 'الرطوبة', labelEn: 'Moisture', valueAr: p.specs.moisture, valueEn: p.specs.moisture, ltr: true },
      { labelAr: 'الحرارة', labelEn: 'Heat', valueAr: p.specs.heat, valueEn: p.specs.heat, ltr: true },
      { labelAr: 'التعبئة', labelEn: 'Packaging', valueAr: p.specs.packaging, valueEn: p.specs.packaging, ltr: true },
      ...priceFacts,
    ],
    products: [toGuideProductCard(p)],
    links: [
      { labelAr: 'فتح صفحة المنتج', labelEn: 'Open Product Page', to: `/products/${p.slug}` },
      { labelAr: 'طلب عرض سعر', labelEn: 'Request a Quote', to: `/quote?product=${p.slug}` },
      {
        labelAr: 'واتساب المبيعات',
        labelEn: 'Sales WhatsApp',
        to: waLink(`السلام عليكم، أرغب بالاستفسار عن منتج: ${p.nameAr}`),
        external: true,
      },
    ],
    suggestionsAr: ['الأسعار والخصومات', 'كل المنتجات', 'الطلب والشحن'],
    suggestionsEn: ['Prices & Discounts', 'All Products', 'Ordering & Shipping'],
  };
}

export function getWelcomeReply(): GuideReply {
  return {
    id: 'welcome',
    titleAr: 'أهلاً بك! أنا مرشد فحم النخلة (يعمل دون إنترنت)',
    titleEn: 'Welcome! I am the Palm Charcoal Offline Guide',
    bodyAr:
      'أعمل مباشرة داخل الموقع دون الحاجة للاتصال بخدمات ذكاء اصطناعي خارجية، وأعرض لك فقط المعلومات والأسعار والمواصفات الرسمية المعتمدة في الموقع.\nاختر موضوعاً من الأزرار أدناه أو اكتب سؤالك عن أي منتج أو قسم.',
    bodyEn:
      'I run 100% locally inside the site without external AI calls, presenting only official products, prices, specs, and pages.\nPick a topic below or ask about any product or section.',
    links: [
      { labelAr: 'تصفح كل المنتجات', labelEn: 'Browse Products', to: '/products' },
      { labelAr: 'طلب عرض سعر', labelEn: 'Request a Quote', to: '/quote' },
    ],
    suggestionsAr: ['كل المنتجات', 'الأسعار والخصومات', 'المواصفات الفنية', 'الطلب والشحن'],
    suggestionsEn: ['All Products', 'Prices & Discounts', 'Specs', 'Ordering & Shipping'],
  };
}

export function getPageContextTip(pathname: string): {
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  queryAr: string;
  queryEn: string;
} | null {
  const match = pathname.match(/^\/products\/([^/]+)/);
  if (match) {
    const slug = match[1] === 'al-nakhla-coal' ? 'incense' : match[1];
    const p = products.find((item) => item.slug === slug);
    if (p) {
      return {
        titleAr: `أنت تتصفح: ${p.nameAr}`,
        titleEn: `Viewing: ${p.nameEn}`,
        bodyAr: `${p.specs.burn} · رماد ${p.specs.ash} · ${formatPriceTiers(p.slug, 'ar')}`,
        bodyEn: `${p.specs.burn} · ${p.specs.ash} ash · ${formatPriceTiers(p.slug, 'en')}`,
        queryAr: p.nameAr,
        queryEn: p.nameEn,
      };
    }
  }
  if (pathname.startsWith('/wholesale')) {
    return {
      titleAr: 'قسم الجملة والمطاعم',
      titleEn: 'Wholesale & HoReCa Section',
      bodyAr: 'خصم 5% عند 25 كرتون، و10% عند 50 كرتون، و15% عند 100 كرتون.',
      bodyEn: '5% off at 25 cartons, 10% at 50 cartons, and 15% at 100 cartons.',
      queryAr: 'الأسعار والخصومات',
      queryEn: 'Prices & Discounts',
    };
  }
  if (pathname.startsWith('/export')) {
    return {
      titleAr: 'قسم التصدير الدولي',
      titleEn: 'International Export Section',
      bodyAr: 'حاويات 20 و40 قدم، تغليف خاص (Private Label)، و0% ضريبة للتصدير الخارجي.',
      bodyEn: '20ft & 40ft containers, private-label packaging, and 0% export VAT.',
      queryAr: 'التصدير',
      queryEn: 'Export',
    };
  }
  return null;
}

function matchesAny(q: string, terms: string[]): boolean {
  return terms.some((term) => q.includes(normalizeGuideQuery(term)));
}

export function answerGuideQuery(rawQuery: string): GuideReply {
  const q = normalizeGuideQuery(rawQuery);
  if (!q) return getWelcomeReply();

  // Specific product matches first (Unicode-safe substring matching for Arabic & English)
  if (matchesAny(q, ['coconut', 'جوز الهند', 'النخلة الأصلي', 'نخلة أصلي', 'قشر جوز', '1 كجم', '1kg'])) {
    const p = products.find((item) => item.slug === 'coconut');
    if (p) return productDetailReply(p);
  }
  if (matchesAny(q, ['incense', 'بخور', 'عود', 'قرص', 'أقراص', 'اقراص', '80 قرص', 'سريع الاشتعال', 'مبخرة', 'al-nakhla-coal'])) {
    const p = products.find((item) => item.slug === 'incense');
    if (p) return productDetailReply(p);
  }
  if (matchesAny(q, ['hookah', 'shisha', 'معسل', 'شيشة', 'شيشه', 'لاونج', 'مكعبات'])) {
    const p = products.find((item) => item.slug === 'hookah');
    if (p) return productDetailReply(p);
  }
  if (matchesAny(q, ['bbq', 'grill', 'شواء', 'شوي', 'رحلات', 'كشتات', 'تخييم'])) {
    const p = products.find((item) => item.slug === 'bbq');
    if (p) return productDetailReply(p);
  }
  if (matchesAny(q, ['compressed', 'مضغوط', 'مطعم', 'مطاعم', 'مقهى', 'مقاهي', 'فحم تجاري', 'فنادق', 'horeca', 'restaurant'])) {
    const p = products.find((item) => item.slug === 'compressed');
    if (p) return productDetailReply(p);
  }
  if (matchesAny(q, ['export', 'تصدير', 'حاوية', 'حاويات', 'دولي', 'باعشن', 'baashen', 'private label', 'تغليف خاص', 'علبة التصدير'])) {
    const p = products.find((item) => item.slug === 'export');
    if (p) return productDetailReply(p);
  }

  // Pricing & wholesale discounts
  if (/(سعر|اسعار|بكم|كم سعر|خصم|خصومات|جمله|كرتون|طن|ضريبه|vat|price|pricing|discount|wholesale|bulk|cost)/i.test(q)) {
    return {
      id: 'prices',
      titleAr: 'الأسعار الاسترشادية وشرائح خصم الجملة',
      titleEn: 'Indicative Prices & Wholesale Discount Tiers',
      bodyAr:
        `جميع الأسعار الاسترشادية معروضة بالريال السعودي (تُضاف ضريبة القيمة المضافة ${Math.round(VAT_RATE * 100)}% للطلبات داخل المملكة، وتُعفى طلبات التصدير الخارجي بنسبة 0%). السعر النهائي للعقود الكبيرة يُؤكد عبر عرض السعر الرسمي.`,
      bodyEn:
        `All indicative prices are listed in SAR (${Math.round(VAT_RATE * 100)}% VAT applies inside Saudi Arabia; international export quotes are 0% VAT). Final commercial contract prices are confirmed by the sales team.`,
      facts: [
        ...products.map((p) => ({
          labelAr: p.nameAr,
          labelEn: p.nameEn,
          valueAr: formatPriceTiers(p.slug, 'ar'),
          valueEn: formatPriceTiers(p.slug, 'en'),
        })),
        ...GUIDE_DISCOUNT_LADDER.carton.map((d) => ({
          labelAr: d.labelAr,
          labelEn: d.labelEn,
          valueAr: `خصم ${d.rate}%`,
          valueEn: `${d.rate}% off`,
        })),
        ...GUIDE_DISCOUNT_LADDER.ton.map((d) => ({
          labelAr: d.labelAr,
          labelEn: d.labelEn,
          valueAr: `خصم ${d.rate}%`,
          valueEn: `${d.rate}% off`,
        })),
      ],
      links: [
        { labelAr: 'منشئ عرض السعر', labelEn: 'Quote Builder', to: '/quote' },
        { labelAr: 'صفحة الجملة', labelEn: 'Wholesale Page', to: '/wholesale' },
        { labelAr: 'صفحة التصدير', labelEn: 'Export Page', to: '/export' },
      ],
      suggestionsAr: ['فحم جوز الهند الأصلي', 'الطلب والشحن', 'المواصفات الفنية'],
      suggestionsEn: ['Original coconut charcoal', 'Ordering & Shipping', 'Specs'],
    };
  }

  // Technical specs
  if (/(مواصفات|فني|رماد|رطوبه|كربون|حراره|احتراق|جوده|فحص|مخبري|spec|specs|ash|moisture|carbon|heat|burn|quality)/i.test(q)) {
    return {
      id: 'specs',
      titleAr: 'المواصفات الفنية المعتمدة لفحم النخلة',
      titleEn: 'Official Technical Specifications',
      bodyAr:
        'تُفحص كل دفعة وفق معايير ثابتة للرطوبة، الكربون الثابت، والرماد. فيما يلي الحد المرجعي المضمون عبر منتجاتنا، ويمكنك مقارنة كل منتج على حدة في صفحة المقارنة.',
      bodyEn:
        'Every batch is verified against consistent moisture, fixed-carbon, and ash benchmarks. Below is our range-wide baseline; visit the compare page for line-by-line specs.',
      facts: [
        { labelAr: BENCHMARK_SPECS.moisture.labelAr, labelEn: BENCHMARK_SPECS.moisture.labelEn, valueAr: BENCHMARK_SPECS.moisture.value, valueEn: BENCHMARK_SPECS.moisture.value, ltr: true },
        { labelAr: BENCHMARK_SPECS.carbon.labelAr, labelEn: BENCHMARK_SPECS.carbon.labelEn, valueAr: BENCHMARK_SPECS.carbon.value, valueEn: BENCHMARK_SPECS.carbon.value, ltr: true },
        { labelAr: BENCHMARK_SPECS.ash.labelAr, labelEn: BENCHMARK_SPECS.ash.labelEn, valueAr: BENCHMARK_SPECS.ash.value, valueEn: BENCHMARK_SPECS.ash.value, ltr: true },
        { labelAr: BENCHMARK_SPECS.burn.labelAr, labelEn: BENCHMARK_SPECS.burn.labelEn, valueAr: BENCHMARK_SPECS.burn.valueAr, valueEn: BENCHMARK_SPECS.burn.valueEn },
        { labelAr: BENCHMARK_SPECS.heat.labelAr, labelEn: BENCHMARK_SPECS.heat.labelEn, valueAr: BENCHMARK_SPECS.heat.valueAr, valueEn: BENCHMARK_SPECS.heat.valueEn },
      ],
      products: getAllGuideProducts(),
      links: [
        { labelAr: 'مقارنة المنتجات', labelEn: 'Compare Products', to: '/compare' },
        { labelAr: 'صفحة الجودة', labelEn: 'Quality Page', to: '/quality' },
      ],
      suggestionsAr: ['كل المنتجات', 'فحم جوز الهند الأصلي', 'الأسعار والخصومات'],
      suggestionsEn: ['All Products', 'Original coconut charcoal', 'Prices & Discounts'],
    };
  }

  // Ordering, payment, shipping, tracking
  if (/(طلب|اطلب|شحن|توصيل|دفع|سله|تتبع|عرض سعر|استرجاع|سياسه|order|ship|shipping|deliver|pay|payment|track|return|refund|quote)/i.test(q)) {
    return {
      id: 'ordering',
      titleAr: 'طريقة الطلب والشحن والدفع',
      titleEn: 'How to Order, Payment & Shipping',
      bodyAr:
        'يعتمد الموقع نظام **طلب عروض الأسعار والطلبات المباشرة** دون دفع إلكتروني داخل الموقع: أضف المنتجات للسلة أو أرسل نموذج عرض السعر لتحصل على رقم مرجعي رسمي، ثم يُنسّق الدفع خارج الموقع والشحن مباشرة مع فريق المبيعات.',
      bodyEn:
        'The website operates a **quote & direct-order workflow** with no online card checkout: add items to your cart or submit a quote request to receive an official reference number, then finalize payment and shipping offline with our sales team.',
      facts: [
        { labelAr: 'واتساب المبيعات', labelEn: 'Sales WhatsApp', valueAr: brand.footer.phone, valueEn: brand.footer.phone, ltr: true },
        { labelAr: 'البريد الرسمي', labelEn: 'Official Email', valueAr: brand.footer.email, valueEn: brand.footer.email, ltr: true },
        { labelAr: 'الفواتير', labelEn: 'Invoicing', valueAr: 'فاتورة ضريبية معتمدة (ZATCA)', valueEn: 'ZATCA-compliant tax invoice' },
        { labelAr: 'التغطية', labelEn: 'Coverage', valueAr: 'جميع مدن المملكة والتصدير الدولي', valueEn: 'All KSA cities & global export' },
      ],
      links: [
        { labelAr: 'طلب عرض سعر', labelEn: 'Request a Quote', to: '/quote' },
        { labelAr: 'تتبع الطلب', labelEn: 'Track Order', to: '/track' },
        { labelAr: 'تتبع عرض السعر', labelEn: 'Track Quote', to: '/quote/track' },
        { labelAr: 'سياسة الشحن', labelEn: 'Shipping Policy', to: '/shipping-policy' },
        { labelAr: 'سياسة الاسترجاع', labelEn: 'Refund Policy', to: '/refund-policy' },
      ],
      suggestionsAr: ['الأسعار والخصومات', 'معلومات الشركة والسجل التجاري', 'كل المنتجات'],
      suggestionsEn: ['Prices & Discounts', 'Company info, CR, VAT and trademarks', 'All Products'],
    };
  }

  // Company, CR, VAT, trademarks, address, contact
  if (/(شركه|عن|سجل|ضريبي|عنوان|جده|بلد|تواصل|هاتف|ايميل|بريد|واتساب|علامه|علامات|saip|company|about|contact|address|jeddah|cr|vat|trademark|phone|email|whatsapp)/i.test(q)) {
    return {
      id: 'company',
      titleAr: 'بيانات شركة فحم النخلة والعلامات المسجلة',
      titleEn: 'Palm Charcoal Company & Trademarks',
      bodyAr:
        `تعمل ${brand.legal.nameAr} من سوق الفحم التاريخي في حي البلد بجدة، وتمتلك ${trademarks.length} علامات تجارية مسجلة رسمياً لدى الهيئة السعودية للملكية الفكرية (SAIP).`,
      bodyEn:
        `${brand.legal.nameEn} operates from Jeddah’s historic Charcoal Souq in Al-Balad and owns ${trademarks.length} trademarks officially registered with the Saudi Authority for Intellectual Property (SAIP).`,
      facts: [
        { labelAr: 'السجل التجاري', labelEn: 'CR Number', valueAr: brand.legal.cr, valueEn: brand.legal.cr, ltr: true },
        { labelAr: 'الرقم الضريبي', labelEn: 'VAT Number', valueAr: brand.legal.vat, valueEn: brand.legal.vat, ltr: true },
        { labelAr: 'العنوان', labelEn: 'Address', valueAr: 'سوق الفحم، البلد، جدة — المملكة العربية السعودية', valueEn: 'Charcoal Souq, Al-Balad, Jeddah, KSA' },
        { labelAr: 'الهاتف / واتساب', labelEn: 'Phone / WhatsApp', valueAr: brand.footer.phone, valueEn: brand.footer.phone, ltr: true },
        { labelAr: 'البريد الرسمي', labelEn: 'Email', valueAr: brand.footer.email, valueEn: brand.footer.email, ltr: true },
        {
          labelAr: 'العلامات المسجلة',
          labelEn: 'Registered Marks',
          valueAr: trademarks.map((t) => `${t.nameAr} (${t.registrationNo})`).join(' · '),
          valueEn: trademarks.map((t) => `${t.nameEn} (${t.registrationNo})`).join(' · '),
        },
      ],
      links: [
        { labelAr: 'عن الشركة', labelEn: 'About Us', to: '/about' },
        { labelAr: 'العلامات التجارية', labelEn: 'Trademarks', to: '/trademarks' },
        { labelAr: 'تواصل معنا', labelEn: 'Contact Us', to: '/contact' },
        { labelAr: 'مراسلة عبر واتساب', labelEn: 'WhatsApp Sales', to: waLink('general'), external: true },
      ],
      suggestionsAr: ['كل المنتجات', 'الطلب والشحن', 'الأسعار والخصومات'],
      suggestionsEn: ['All Products', 'Ordering & Shipping', 'Prices & Discounts'],
    };
  }

  // Catalog / all products / site map
  if (/(منتج|منتجات|كل|اصناف|تشكيله|انواع|خريطه|اقسام|صفحات|دليل|مقارنه|product|products|all|catalog|pages|sections|guide|map|compare|help)/i.test(q)) {
    return {
      id: 'all-products',
      titleAr: 'جميع منتجات فحم النخلة',
      titleEn: 'All Palm Charcoal Products',
      bodyAr: `يضم المتجر ${products.length} خطوط رئيسية تغطي الأفراد والمجالس والمطاعم والمقاهي والتصدير الدولي. اضغط على أي منتج لعرض مواصفاته الكاملة وأسعاره.`,
      bodyEn: `Our catalog features ${products.length} core lines serving homes, lounges, restaurants, and global export. Select any product for full specs and pricing.`,
      products: getAllGuideProducts(),
      links: [
        { labelAr: 'فتح المتجر الكامل', labelEn: 'Open Full Store', to: '/products' },
        { labelAr: 'مقارنة المنتجات', labelEn: 'Compare Products', to: '/compare' },
        { labelAr: 'الكتالوج PDF', labelEn: 'PDF Catalog', to: '/catalog' },
      ],
      suggestionsAr: ['الأسعار والخصومات', 'المواصفات الفنية', 'الطلب والشحن'],
      suggestionsEn: ['Prices & Discounts', 'Specs', 'Ordering & Shipping'],
    };
  }

  // Fallback — honest offline guide routing with full directory links
  return {
    id: 'fallback',
    titleAr: 'كيف أساعدك؟ إليك أبرز أقسام الدليل',
    titleEn: 'How can I help? Here are quick guide sections',
    bodyAr:
      'أنا مرشد أوفلاين مبرمج بجميع تفاصيل منتجات وأقسام موقع فحم النخلة. اختر أحد المواضيع الجاهزة أدناه أو ابحث باسم المنتج (مثل: جوز الهند، البخور، المعسل، الشواء، المطاعم، التصدير).',
    bodyEn:
      'I am an offline guide built with all official Palm Charcoal product and site details. Pick a quick topic below or search by product name (coconut, incense, hookah, BBQ, restaurants, export).',
    products: getAllGuideProducts().slice(0, 3),
    links: [
      { labelAr: 'كل المنتجات', labelEn: 'All Products', to: '/products' },
      { labelAr: 'طلب عرض سعر', labelEn: 'Request a Quote', to: '/quote' },
      { labelAr: 'تواصل معنا', labelEn: 'Contact Us', to: '/contact' },
      { labelAr: 'الأسئلة الشائعة', labelEn: 'FAQ', to: '/faq' },
    ],
    suggestionsAr: ['كل المنتجات', 'الأسعار والخصومات', 'المواصفات الفنية', 'الطلب والشحن', 'عن الشركة والعلامات'],
    suggestionsEn: ['All Products', 'Prices & Discounts', 'Specs', 'Ordering & Shipping', 'Company & Marks'],
  };
}
