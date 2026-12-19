import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';

/**
 * Admin-editable site content, stored as one JSON row in `site_settings`
 * (key = "site_content"). Every field has a default, so the public site
 * renders correctly before the admin ever saves anything.
 */
export type Bilingual = { ar: string; en: string };

export const HOME_SECTIONS = [
  { id: 'hero', label: 'الواجهة الرئيسية (Hero)', locked: true },
  { id: 'trust', label: 'شريط المزايا (توصيل، جودة…)' },
  { id: 'shop', label: 'المنتجات الأكثر طلباً (متجر)' },
  { id: 'alnakhla', label: 'منتج النخلة للبخور' },
  { id: 'collections', label: 'المجموعات' },
  { id: 'origin', label: 'قصة المنشأ' },
  { id: 'craft', label: 'مراحل التصنيع' },
  { id: 'quality', label: 'مختبر الجودة والمواصفات' },
  { id: 'lifestyle', label: 'لحظات الاستخدام' },
  { id: 'testimonials', label: 'آراء العملاء' },
  { id: 'trade', label: 'الجملة والتصدير' },
  { id: 'journal', label: 'المقالات' },
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number]['id'];

export type SiteContent = {
  promo: { enabled: boolean; items: Bilingual[]; cta: Bilingual & { href: string } };
  trust: { title: Bilingual; desc: Bilingual }[];
  shop: { eyebrow: Bilingual; title: Bilingual; note: Bilingual };
  home: { order: HomeSectionId[]; hidden: HomeSectionId[] };
};

export const DEFAULT_SITE_CONTENT: SiteContent = {
  promo: {
    enabled: true,
    items: [
      { ar: 'شحن سريع لجميع مدن المملكة', en: 'Fast delivery across Saudi Arabia' },
      { ar: 'خصومات تلقائية على الكميات والجملة', en: 'Automatic volume & wholesale discounts' },
      { ar: 'ضمان جودة · فاتورة ضريبية', en: 'Quality guarantee · VAT invoice' },
    ],
    cta: { ar: 'اطلب عرض سعر', en: 'Get a quote', href: '/quote' },
  },
  trust: [
    { title: { ar: 'توصيل سريع', en: 'Fast delivery' }, desc: { ar: 'لجميع مدن المملكة', en: 'Across the Kingdom' } },
    { title: { ar: 'جودة مضمونة', en: 'Quality guaranteed' }, desc: { ar: 'فحص مخبري لكل دفعة', en: 'Lab-tested batches' } },
    { title: { ar: 'أسعار الجملة', en: 'Wholesale pricing' }, desc: { ar: 'خصم تلقائي على الكميات', en: 'Volume discounts' } },
    { title: { ar: 'دعم واتساب', en: 'WhatsApp support' }, desc: { ar: 'نرد خلال دقائق', en: 'Replies in minutes' } },
  ],
  shop: {
    eyebrow: { ar: 'تسوّق الآن', en: 'Shop now' },
    title: { ar: 'منتجاتنا الأكثر طلباً', en: 'Best sellers' },
    note: { ar: 'الأسعار قبل ضريبة القيمة المضافة 15%، وتتحدد نهائياً عند تأكيد الطلب.', en: 'Prices exclude 15% VAT; final pricing is confirmed at order.' },
  },
  home: { order: HOME_SECTIONS.map((s) => s.id), hidden: [] },
};

const KEY = 'site_content';

/** Deep-merge saved JSON over defaults; unknown/missing fields fall back. */
export function mergeSiteContent(saved: unknown): SiteContent {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Partial<SiteContent>;
  const d = DEFAULT_SITE_CONTENT;
  const known = new Set<string>(HOME_SECTIONS.map((x) => x.id));
  const order = (s.home?.order ?? []).filter((id) => known.has(id));
  for (const id of d.home.order) if (!order.includes(id)) order.push(id);
  // The hero is always first (it carries the page's only <h1>).
  order.splice(order.indexOf('hero'), 1);
  order.unshift('hero');
  return {
    promo: { ...d.promo, ...s.promo, cta: { ...d.promo.cta, ...s.promo?.cta }, items: s.promo?.items?.length ? s.promo.items : d.promo.items },
    trust: s.trust?.length === 4 ? s.trust : d.trust,
    shop: { ...d.shop, ...s.shop },
    home: { order, hidden: (s.home?.hidden ?? []).filter((id) => known.has(id) && id !== 'hero') },
  };
}

export function useSiteContent(): SiteContent {
  const { data } = useQuery({
    queryKey: ['site-content'],
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from('site_settings').select('value').eq('key', KEY).maybeSingle();
      if (error) throw error;
      return mergeSiteContent(data?.value);
    },
  });
  return data ?? DEFAULT_SITE_CONTENT;
}

export function useSaveSiteContent() {
  const qc = useQueryClient();
  return async (content: SiteContent) => {
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: KEY, value: content as unknown as Json, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) throw error;
    qc.setQueryData(['site-content'], content);
  };
}
