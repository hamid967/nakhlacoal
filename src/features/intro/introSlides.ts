import { brand } from '@/lib/brand';
import { trademarks } from '@/data/trademarks';

/**
 * Content of the 10-second home intro. One source for both languages.
 * Durations add up to INTRO_TOTAL_MS (10 s).
 */
export type IntroSlideId = 'logo' | 'about' | 'marks' | 'closing';

export const INTRO_SLIDES: { id: IntroSlideId; ms: number }[] = [
  { id: 'logo', ms: 2400 },
  { id: 'about', ms: 2800 },
  { id: 'marks', ms: 3000 },
  { id: 'closing', ms: 1800 },
];

export const INTRO_TOTAL_MS = INTRO_SLIDES.reduce((s, x) => s + x.ms, 0);

/** Earliest registration year among the company's marks (Hijri), e.g. "1434". */
const firstFiledHijri = trademarks
  .map((t) => t.filedHijri.slice(0, 4))
  .sort()[0];

export const INTRO_COPY = {
  ar: {
    dialog: 'مقدمة تعريفية بشركة فحم النخلة',
    skip: 'تخطي',
    enter: 'ادخل الموقع',
    company: brand.legal.nameAr,
    logoLine: 'فحم سعودي فاخر من سوق الفحم في جدة البلد',
    aboutTitle: 'من نحن',
    about:
      'شركة سعودية من سوق الفحم التاريخي في جدة البلد، متخصصة في فحم المعسل وفحم البخور وفحم الشواء. نخدم البيوت والمقاهي والمطاعم وتجّار الجملة، ونصدّر إلى الخارج بمواصفات ثابتة وجودة مفحوصة.',
    facts: [
      'سوق الفحم · جدة البلد',
      `علامات مسجّلة منذ ${firstFiledHijri}هـ`,
      'تجزئة · جملة · تصدير',
      `سجل تجاري ${brand.legal.cr}`,
    ],
    marksTitle: 'علاماتنا التجارية المسجّلة',
    marksSub: `${trademarks.length} علامات تجارية مسجّلة في المملكة العربية السعودية`,
    tagline: 'من جدة البلد.. إلى العالم',
  },
  en: {
    dialog: 'Palm Charcoal company introduction',
    skip: 'Skip',
    enter: 'Enter site',
    company: brand.legal.nameEn,
    logoLine: "Premium Saudi charcoal from Jeddah's historic Charcoal Souq",
    aboutTitle: 'Who we are',
    about:
      "A Saudi company from the historic Charcoal Souq in Jeddah's Al-Balad, specialising in hookah, incense and BBQ charcoal. We serve homes, cafés, restaurants and wholesalers, and export abroad with consistent, lab-checked quality.",
    facts: [
      'Charcoal Souq · Al-Balad, Jeddah',
      `Registered marks since ${firstFiledHijri} AH`,
      'Retail · Wholesale · Export',
      `CR ${brand.legal.cr}`,
    ],
    marksTitle: 'Our registered trademarks',
    marksSub: `${trademarks.length} trademarks registered in Saudi Arabia`,
    tagline: 'From Al-Balad, to the world',
  },
} as const;
