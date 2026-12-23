import { useEffect, useState } from 'react';
import { brand } from '@/lib/brand';

export type InvoiceHeaderTheme = 'obsidian-emerald' | 'royal-gold' | 'charcoal-slate';

export interface InvoiceBrandingSettings {
  nameAr: string;
  legalEntityAr: string;
  nameEn: string;
  cr: string;
  vatNumber: string;
  addressAr: string;
  addressEn: string;
  website: string;
  phone: string;
  email: string;
  bankName: string;
  iban: string;
  invoicePrefix: string;
  vatRatePct: number;
  headerTheme: InvoiceHeaderTheme;
  showLogo: boolean;
  showBarcode: boolean;
  showZatcaQr: boolean;
  showStamp: boolean;
  stampTitleAr: string;
  footerHeadlineAr: string;
  footerLegalAr: string;
  defaultNotesAr: string;
  customLogoDataUrl: string;
}

export const INVOICE_SETTINGS_KEY = 'palm-invoice-settings-v1';
const INVOICE_SETTINGS_EVENT = 'palm-invoice-settings-updated';

export const DEFAULT_INVOICE_SETTINGS: InvoiceBrandingSettings = {
  nameAr: 'شركة فحم النخلة التجارية',
  legalEntityAr: 'مؤسسة محمد عبدالله محمد باعشن التجارية',
  nameEn: 'Palm Charcoal Trading Co.',
  cr: brand.legal.cr,
  vatNumber: brand.legal.vat,
  addressAr: 'سوق الفحم، حي البلد، جدة 21433 — المملكة العربية السعودية',
  addressEn: 'Charcoal Souq, Al-Balad, Jeddah 21433 — Saudi Arabia',
  website: 'alnakhlacoal.com',
  phone: '',
  email: '',
  bankName: '',
  iban: '',
  invoicePrefix: 'PN',
  vatRatePct: 15,
  headerTheme: 'obsidian-emerald',
  showLogo: true,
  showBarcode: true,
  showZatcaQr: true,
  showStamp: true,
  stampTitleAr: 'مستند إلكتروني معتمد',
  footerHeadlineAr: 'شكراً لاختياركم فحم النخلة — جودة سعودية فاخرة',
  footerLegalAr:
    'هذه الفاتورة صادرة إلكترونياً ومتوافقة مع متطلبات هيئة الزكاة والضريبة والجمارك (ZATCA) بنسبة 15% ولا تحتاج إلى توقيع يدوي.',
  defaultNotesAr: '',
  customLogoDataUrl: '',
};

export const INVOICE_THEME_PRESETS: Record<
  InvoiceHeaderTheme,
  {
    labelAr: string;
    descriptionAr: string;
    headerGradient: string;
    tableHeadBg: string;
    totalBg: string;
    accentHex: string;
    accentSoftHex: string;
    surfaceHex: string;
  }
> = {
  'obsidian-emerald': {
    labelAr: 'الزمردي الملكي والذهب',
    descriptionAr: 'هوية فحم النخلة الرسمية — زمردي داكن مع إطار ذهبي مصقول',
    headerGradient: 'linear-gradient(135deg, #0B1611 0%, #132820 55%, #0D1B15 100%)',
    tableHeadBg: '#11221B',
    totalBg: '#0E1A15',
    accentHex: '#C8A45D',
    accentSoftHex: '#F3D78A',
    surfaceHex: '#FAF8F2',
  },
  'royal-gold': {
    labelAr: 'البرونز الذهبي الدافئ',
    descriptionAr: 'تدرج داكن دافئ بنحاس وذهب عتيق لعقود الضيافة الفاخرة',
    headerGradient: 'linear-gradient(135deg, #1E170F 0%, #342616 55%, #1A140C 100%)',
    tableHeadBg: '#271D12',
    totalBg: '#1E170F',
    accentHex: '#D4A853',
    accentSoftHex: '#F7DF9E',
    surfaceHex: '#FBF8F0',
  },
  'charcoal-slate': {
    labelAr: 'الفحم الأوبسيديان الحديث',
    descriptionAr: 'أسود فحمي معماري مع لمسات ذهبية رفيعة لفواتير الجملة والتصدير',
    headerGradient: 'linear-gradient(135deg, #0E1012 0%, #1C2024 55%, #111417 100%)',
    tableHeadBg: '#171A1E',
    totalBg: '#111417',
    accentHex: '#C6A35B',
    accentSoftHex: '#EFE0B3',
    surfaceHex: '#F8F7F4',
  },
};

export function loadInvoiceSettings(): InvoiceBrandingSettings {
  try {
    const raw = localStorage.getItem(INVOICE_SETTINGS_KEY);
    if (!raw) return DEFAULT_INVOICE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<InvoiceBrandingSettings>;
    return {
      ...DEFAULT_INVOICE_SETTINGS,
      ...parsed,
      vatRatePct:
        typeof parsed.vatRatePct === 'number' && parsed.vatRatePct >= 0 && parsed.vatRatePct <= 50
          ? parsed.vatRatePct
          : DEFAULT_INVOICE_SETTINGS.vatRatePct,
    };
  } catch {
    return DEFAULT_INVOICE_SETTINGS;
  }
}

export function saveInvoiceSettings(next: InvoiceBrandingSettings): void {
  try {
    localStorage.setItem(INVOICE_SETTINGS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(INVOICE_SETTINGS_EVENT, { detail: next }));
  } catch {
    /* ignore storage quota errors */
  }
}

export function resetInvoiceSettings(): InvoiceBrandingSettings {
  try {
    localStorage.removeItem(INVOICE_SETTINGS_KEY);
    window.dispatchEvent(
      new CustomEvent(INVOICE_SETTINGS_EVENT, { detail: DEFAULT_INVOICE_SETTINGS }),
    );
  } catch {
    /* ignore */
  }
  return DEFAULT_INVOICE_SETTINGS;
}

export function useInvoiceSettings(): InvoiceBrandingSettings {
  const [settings, setSettings] = useState<InvoiceBrandingSettings>(() => loadInvoiceSettings());

  useEffect(() => {
    const onCustom = (e: Event) => {
      const detail = (e as CustomEvent<InvoiceBrandingSettings>).detail;
      setSettings(detail ? { ...DEFAULT_INVOICE_SETTINGS, ...detail } : loadInvoiceSettings());
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === INVOICE_SETTINGS_KEY) {
        setSettings(loadInvoiceSettings());
      }
    };
    window.addEventListener(INVOICE_SETTINGS_EVENT, onCustom);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(INVOICE_SETTINGS_EVENT, onCustom);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  return settings;
}
