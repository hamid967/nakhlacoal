import { useEffect, useState } from 'react';

export type StoreSkin = 'palm-ivory' | 'majlis-obsidian' | 'sand-minimal' | 'emerald-heritage';
export type HeroLayoutStyle = 'editorial-split' | 'cinematic-banner' | 'commerce-showcase';
export type HeaderStyle = 'glass' | 'floating' | 'solid';
export type RadiusStyle = 'architectural' | 'modern' | 'soft';
export type CardStyle = 'elevated' | 'bordered' | 'minimal';
export type DensityStyle = 'comfortable' | 'compact';
export type FontScaleStyle = 'normal' | 'large';

export interface SiteTemplateConfig {
  skin: StoreSkin;
  heroLayout: HeroLayoutStyle;
  headerStyle: HeaderStyle;
  radiusStyle: RadiusStyle;
  cardStyle: CardStyle;
  density: DensityStyle;
  fontScale: FontScaleStyle;
  showQuickCategoryBar: boolean;
  showTrustStrip: boolean;
  showQuickView: boolean;
  enableScrollProgress: boolean;
  showQuickCustomizer: boolean;
}

export const SITE_TEMPLATE_KEY = 'palm-site-template-v2';
const SITE_TEMPLATE_EVENT = 'palm-site-template-updated';

export const DEFAULT_SITE_TEMPLATE: SiteTemplateConfig = {
  skin: 'palm-ivory',
  heroLayout: 'editorial-split',
  headerStyle: 'glass',
  radiusStyle: 'modern',
  cardStyle: 'elevated',
  density: 'comfortable',
  fontScale: 'normal',
  showQuickCategoryBar: true,
  showTrustStrip: true,
  showQuickView: true,
  enableScrollProgress: true,
  showQuickCustomizer: true,
};

export const STORE_SKINS: Array<{
  id: StoreSkin;
  nameAr: string;
  nameEn: string;
  descAr: string;
  swatches: [string, string, string];
  isDark?: boolean;
}> = [
  {
    id: 'palm-ivory',
    nameAr: 'العاجي الملكي',
    nameEn: 'Palm Ivory',
    descAr: 'عاجي دافئ مع زمرد النخلة والذهب المصقول',
    swatches: ['#FBF8F1', '#112B22', '#CFA94F'],
  },
  {
    id: 'majlis-obsidian',
    nameAr: 'مجلس أوبسيديان الداكن',
    nameEn: 'Majlis Obsidian',
    descAr: 'وضع ليلي فحمي فاخر مع ذهب لامع وتباين مريح للعين',
    swatches: ['#0B120F', '#16241D', '#E6C473'],
    isDark: true,
  },
  {
    id: 'sand-minimal',
    nameAr: 'الحجري المعاصر',
    nameEn: 'Sand Minimal',
    descAr: 'تصميم أبيض حجري نقي بخطوط معمارية وبرونز حديث',
    swatches: ['#FAF9F6', '#181B1F', '#B98D3B'],
  },
  {
    id: 'emerald-heritage',
    nameAr: 'تراث الزمرد',
    nameEn: 'Emerald Heritage',
    descAr: 'خلفية كتان مائلة للأخضر المرمري مع هوية تراثية فاخرة',
    swatches: ['#F2F6F2', '#0E3125', '#C79A3F'],
  },
];

export const HERO_LAYOUTS: Array<{
  id: HeroLayoutStyle;
  nameAr: string;
  nameEn: string;
  descAr: string;
}> = [
  {
    id: 'editorial-split',
    nameAr: 'معماري متوازن',
    nameEn: 'Editorial Split',
    descAr: 'عرض نصي فاخر مع مؤشرات الجودة وصورة المنتج المكبرة',
  },
  {
    id: 'cinematic-banner',
    nameAr: 'لوحة عرض سينمائية',
    nameEn: 'Cinematic Showcase',
    descAr: 'بطاقة رئيسية زمردية داكنة عالية الفخامة مع تباين ذهبي',
  },
  {
    id: 'commerce-showcase',
    nameAr: 'شراء فوري من الواجهة',
    nameEn: 'Instant Commerce',
    descAr: 'بطاقة طلب سريع مباشر فوق الطيّ لاختيار الوزن والإضافة للسلة',
  },
];

export function loadSiteTemplate(): SiteTemplateConfig {
  try {
    const raw = localStorage.getItem(SITE_TEMPLATE_KEY);
    if (!raw) return DEFAULT_SITE_TEMPLATE;
    const parsed = JSON.parse(raw) as Partial<SiteTemplateConfig>;
    return { ...DEFAULT_SITE_TEMPLATE, ...parsed };
  } catch {
    return DEFAULT_SITE_TEMPLATE;
  }
}

export function applySiteTemplateToDom(cfg: SiteTemplateConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-store-skin', cfg.skin);
  root.setAttribute('data-store-radius', cfg.radiusStyle);
  root.setAttribute('data-store-density', cfg.density);
  root.setAttribute('data-store-font', cfg.fontScale);
  root.setAttribute('data-store-card', cfg.cardStyle);
}

export function saveSiteTemplate(next: SiteTemplateConfig): void {
  applySiteTemplateToDom(next);
  try {
    localStorage.setItem(SITE_TEMPLATE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(SITE_TEMPLATE_EVENT, { detail: next }));
  } catch {
    /* ignore */
  }
}

export function patchSiteTemplate(partial: Partial<SiteTemplateConfig>): SiteTemplateConfig {
  const next = { ...loadSiteTemplate(), ...partial };
  saveSiteTemplate(next);
  return next;
}

export function resetSiteTemplate(): SiteTemplateConfig {
  applySiteTemplateToDom(DEFAULT_SITE_TEMPLATE);
  try {
    localStorage.removeItem(SITE_TEMPLATE_KEY);
    window.dispatchEvent(
      new CustomEvent(SITE_TEMPLATE_EVENT, { detail: DEFAULT_SITE_TEMPLATE }),
    );
  } catch {
    /* ignore */
  }
  return DEFAULT_SITE_TEMPLATE;
}

export function useSiteTemplate(): SiteTemplateConfig {
  const [config, setConfig] = useState<SiteTemplateConfig>(() => {
    const loaded = loadSiteTemplate();
    applySiteTemplateToDom(loaded);
    return loaded;
  });

  useEffect(() => {
    applySiteTemplateToDom(config);
  }, [config]);

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<SiteTemplateConfig>).detail;
      const next = detail ? { ...DEFAULT_SITE_TEMPLATE, ...detail } : loadSiteTemplate();
      applySiteTemplateToDom(next);
      setConfig(next);
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === SITE_TEMPLATE_KEY) {
        const next = loadSiteTemplate();
        applySiteTemplateToDom(next);
        setConfig(next);
      }
    };
    window.addEventListener(SITE_TEMPLATE_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(SITE_TEMPLATE_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return config;
}
