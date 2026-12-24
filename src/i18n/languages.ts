/** Every language the public site speaks. Arabic is the default; the rest are opt-in. */
export type LanguageCode = 'ar' | 'en' | 'tr' | 'zh' | 'fr';

export type Language = {
  code: LanguageCode;
  /** Name in its own language, set in its own typeface by the picker. */
  name: string;
  short: string;
  hreflang: string;
  og: string;
  dir: 'rtl' | 'ltr';
};

export const LANGUAGES: Language[] = [
  { code: 'ar', name: 'العربية', short: 'ع', hreflang: 'ar', og: 'ar_SA', dir: 'rtl' },
  { code: 'en', name: 'English', short: 'EN', hreflang: 'en', og: 'en_US', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', short: 'TR', hreflang: 'tr', og: 'tr_TR', dir: 'ltr' },
  { code: 'zh', name: '中文', short: '中', hreflang: 'zh-Hans', og: 'zh_CN', dir: 'ltr' },
  { code: 'fr', name: 'Français', short: 'FR', hreflang: 'fr', og: 'fr_FR', dir: 'ltr' },
];

export function languageOf(tag: string | null | undefined): Language {
  const code = (tag || 'ar').slice(0, 2).toLowerCase();
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}
