import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { Json } from '@/integrations/supabase/types';

function isSupabaseEnvReady(): boolean {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  return Boolean(url && key);
}

/**
 * Admin-editable site content, stored as one JSON row in `site_settings`
 * (key = "site_content"). Every field has a default, so the public site
 * renders correctly before the admin ever saves anything.
 */
export type Bilingual = { ar: string; en: string };

export const HOME_SECTIONS = [
  { id: 'hero', label: '1 · الواجهة الرئيسية + المزايا', locked: true },
  { id: 'trademarks', label: '2 · العلامات التجارية المسجلة' },
  { id: 'shop', label: '3 · فحم البخور والمتجر للأفراد (السلة)' },
  { id: 'quality', label: '4 · المواصفات ومراحل الإنتاج' },
  { id: 'trade', label: '5 · الجملة والتصدير (عينة / عرض سعر)' },
  { id: 'journal', label: '6 · المقالات' },
] as const;
export type HomeSectionId = (typeof HOME_SECTIONS)[number]['id'];

export type SiteContent = {
  promo: { enabled: boolean; items: Bilingual[]; cta: Bilingual & { href: string } };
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
    home: { order, hidden: (s.home?.hidden ?? []).filter((id) => known.has(id) && id !== 'hero') },
  };
}

export function useSiteContent(): SiteContent {
  const { data } = useQuery({
    queryKey: ['site-content'],
    staleTime: 5 * 60_000,
    enabled: isSupabaseEnvReady(),
    queryFn: async () => {
      const { supabase } = await import('@/integrations/supabase/client');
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
    const { supabase } = await import('@/integrations/supabase/client');
    const { error } = await supabase
      .from('site_settings')
      .upsert({ key: KEY, value: content as unknown as Json, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    if (error) throw error;
    qc.setQueryData(['site-content'], content);
  };
}
