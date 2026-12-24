import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import ar from './locales/ar.json';
import contentAr from './locales/content.ar.json';
import { LANGUAGES, languageOf, type LanguageCode } from './languages';
import { setContentDictionary, type ContentDictionary } from './tx';

type Bundle = { ui: object; content: ContentDictionary };

/**
 * Arabic and English ship in the main bundle. The others are fetched only when
 * a visitor picks them: `ui` feeds `t()`, `content` feeds `tx()`.
 */
const LAZY: Partial<Record<LanguageCode, () => Promise<Bundle>>> = {
  en: async () => ({ ui: en, content: (await import('./locales/content.en.json')).default }),
  tr: async () => {
    const [ui, content] = await Promise.all([import('./locales/tr.json'), import('./locales/content.tr.json')]);
    return { ui: ui.default, content: content.default };
  },
  zh: async () => {
    const [ui, content] = await Promise.all([
      import('./locales/zh.json'),
      import('./locales/content.zh.json'),
      import('./fonts-zh.css'),
    ]);
    return { ui: ui.default, content: content.default };
  },
  fr: async () => {
    const [ui, content] = await Promise.all([import('./locales/fr.json'), import('./locales/content.fr.json')]);
    return { ui: ui.default, content: content.default };
  },
};
const loaded = new Set<LanguageCode>(['ar']);
// Arabic copy sits next to its component, except on pages written in English first.
setContentDictionary('ar', contentAr);

async function loadLanguage(code: LanguageCode) {
  if (loaded.has(code)) return;
  const bundle = await LAZY[code]?.();
  if (!bundle) return;
  i18n.addResourceBundle(code, 'translation', bundle.ui, true, true);
  setContentDictionary(code, bundle.content);
  loaded.add(code);
}

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    // No explicit `lng`: the detector decides. `?lang=<code>` (used by hreflang and
    // shared links) wins, then the visitor's saved choice; Arabic is the default.
    // The detector guards storage access, so blocked storage can't white-screen the app.
    fallbackLng: { tr: ['en'], zh: ['en'], fr: ['en'], default: ['ar'] },
    supportedLngs: LANGUAGES.map((l) => l.code),
    nonExplicitSupportedLngs: true,
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage'],
      lookupQuerystring: 'lang',
      caches: ['localStorage'],
      lookupLocalStorage: 'palm-lang',
    },
  });

const applyDir = (lng: string) => {
  const { hreflang, dir } = languageOf(lng);
  document.documentElement.lang = hreflang;
  document.documentElement.dir = dir;
};

applyDir(i18n.language);
i18n.on('languageChanged', applyDir);

/** Switch language: fetch its text first, so the page never flashes half-translated. */
export async function setLanguage(code: LanguageCode) {
  await loadLanguage(code);
  await i18n.changeLanguage(code);
  // A `?lang=` left in the address would win over the new choice on reload.
  const url = new URL(window.location.href);
  if (url.searchParams.has('lang')) {
    url.searchParams.delete('lang');
    window.history.replaceState(window.history.state, '', url);
  }
}

/** Resolves when the starting language is ready; never rejects (falls back to English). */
export const i18nReady: Promise<void> = loadLanguage(languageOf(i18n.language).code).catch(() => undefined);

export default i18n;
