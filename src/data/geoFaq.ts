import { BENCHMARK_SPECS } from './charcoalSpecs';
import { products } from './products';
import { trademarks } from './trademarks';
import { brand } from '@/lib/brand';

export type GeoFaqItem = {
  id: string;
  qAr: string;
  aAr: string;
  qEn: string;
  aEn: string;
};

/**
 * Direct, answer-first bilingual Q&A designed for both shoppers and
 * search / AI answer engines (SEO, GEO, AEO).
 * Every number is pulled from live brand, spec, product, and trademark modules.
 */
export const HOME_GEO_FAQS: GeoFaqItem[] = [
  {
    id: 'what-is-palm-charcoal',
    qAr: 'ما هو فحم النخلة وما الأصناف التي يوفّرها؟',
    aAr: `فحم النخلة (Palm Charcoal) علامة سعودية مسجّلة مقرّها سوق الفحم بجدة البلد، توفّر ${products.length} خطوط منتجات رئيسية: فحم جوز الهند الطبيعي 100% (1 كجم)، فحم البخور سريع الاشتعال (80 قرصاً)، فحم المعسل والشيشة، فحم الشواء والرحلات، فحم المطاعم والمقاهي المضغوط، وعلبة التصدير الفاخرة بنظام العلامة الخاصة.`,
    aEn: `Palm Charcoal is a registered Saudi brand headquartered in Jeddah's historic Charcoal Souq, offering ${products.length} core lines: 100% natural coconut-shell charcoal (1 kg), quick-light incense discs (80 discs), hookah & shisha cubes, BBQ charcoal, high-density restaurant charcoal, and private-label export cartons.`,
    qEn: 'What is Palm Charcoal and which product lines do you offer?',
  },
  {
    id: 'lab-specs',
    qAr: 'ما هي المواصفات المخبرية المضمونة لفحم النخلة؟',
    aAr: `تلتزم خطوط التشكيلة بمعايير جودة ثابتة: كربون ثابت لا يقل عن 85%، ونسبة رماد أقل من 3%، ونسبة رطوبة أقل من 6%، وذروة حرارة ${BENCHMARK_SPECS.heat.valueAr}، ومدة احتراق ${BENCHMARK_SPECS.burn.valueAr} حسب نوع المنتج.`,
    aEn: `Every core line meets strict lab benchmarks: fixed carbon ${BENCHMARK_SPECS.carbon.value}, ash below ${BENCHMARK_SPECS.ash.value.replace('< ', '')}, moisture below ${BENCHMARK_SPECS.moisture.value.replace('< ', '')}, peak heat ${BENCHMARK_SPECS.heat.valueEn.toLowerCase()}, and burn time ${BENCHMARK_SPECS.burn.valueEn.toLowerCase()} depending on the product line.`,
    qEn: 'What are the guaranteed laboratory specifications of Palm Charcoal?',
  },
  {
    id: 'trademarks-legal',
    qAr: 'هل فحم النخلة شركة مسجّلة وبعلامات تجارية رسمية؟',
    aAr: `نعم. تمتلك ${brand.legal.nameAr} سجلاً تجارياً رقم ${brand.legal.cr} ورقماً ضريبياً ${brand.legal.vat} (مع إصدار فواتير إلكترونية متوافقة مع ZATCA)، إضافةً إلى ${trademarks.length} علامات تجارية مسجّلة رسمياً لدى الهيئة السعودية للملكية الفكرية (SAIP): ${trademarks.map((t) => t.nameAr).join('، ')}.`,
    aEn: `Yes. ${brand.legal.nameEn} operates under Saudi CR ${brand.legal.cr} and VAT ${brand.legal.vat} with ZATCA-compliant e-invoicing, and owns ${trademarks.length} officially registered SAIP trademarks: ${trademarks.map((t) => t.nameEn).join(', ')}.`,
    qEn: 'Is Palm Charcoal legally registered with official trademarks?',
  },
  {
    id: 'wholesale-export',
    qAr: 'كيف أطلب بالجملة أو للتصدير من جدة؟',
    aAr: `يمكنك استخدام حاسبة الجملة في الصفحة الرئيسية لتقدير التكلفة بالكرتون أو الطن، ثم إرسال طلب عرض سعر رسمي أو عينة فحص عبر النموذج أو واتساب (${brand.footer.phone}). يتوفر التصدير بحاويات 20 و40 قدماً مع شهادة المنشأ السعودية وخيار العلامة الخاصة (Private Label).`,
    aEn: `Use the wholesale calculator on the homepage to estimate carton or tonnage pricing, then submit a formal quote or sample request online or via WhatsApp (${brand.footer.phone}). We ship 20 ft and 40 ft export containers with Saudi Certificate of Origin and Private Label packaging options.`,
    qEn: 'How can I order wholesale or export containers from Jeddah?',
  },
  {
    id: 'how-to-order-contact',
    qAr: 'ما طريقة الطلب والدفع والتواصل المباشر؟',
    aAr: `يتم تجهيز الطلبات عبر السلة أو نموذج عرض السعر دون دفع إلكتروني عبر الموقع حالياً، ثم يتولى فريق المبيعات تأكيد التوصيل والدفع الرسمي (تحويل بنكي أو عند الاستلام أو شروط آجلة للشركات المعتمدة). للتواصل المباشر: هاتف وواتساب ${brand.footer.phone} أو البريد الإلكتروني ${brand.footer.email}.`,
    aEn: `Orders are submitted via the cart or quote form with no online card checkout at this time; our sales desk confirms delivery and official payment (bank transfer, cash on delivery, or approved net terms for companies). Direct sales: ${brand.footer.phone} or ${brand.footer.email}.`,
    qEn: 'How do ordering, payment, and direct contact work?',
  },
];

const SITE = 'https://alnakhlacoal.com';

export function buildHomeGeoJsonLd(lang: 'ar' | 'en') {
  const isAr = lang === 'ar';

  const faqPage = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    inLanguage: lang,
    mainEntity: HOME_GEO_FAQS.map((item) => ({
      '@type': 'Question',
      name: isAr ? item.qAr : item.qEn,
      acceptedAnswer: {
        '@type': 'Answer',
        text: isAr ? item.aAr : item.aEn,
      },
    })),
  };

  const productList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: isAr ? 'منتجات فحم النخلة' : 'Palm Charcoal Products',
    numberOfItems: products.length,
    itemListElement: products.map((p, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: isAr ? p.nameAr : p.nameEn,
      url: `${SITE}/products/${p.slug}`,
      description: isAr ? p.descAr : p.descEn,
    })),
  };

  return [faqPage, productList];
}
