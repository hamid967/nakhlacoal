import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import en from './locales/en.json';
import ar from './locales/ar.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      ar: { translation: ar },
    },
    // No explicit `lng`: the detector decides. `?lang=en|ar` (used by hreflang and
    // shared links) wins, then the visitor's saved choice; Arabic is the default.
    // The detector guards storage access, so blocked storage can't white-screen the app.
    fallbackLng: 'ar',
    supportedLngs: ['en', 'ar'],
    interpolation: { escapeValue: false },
    detection: {
      order: ['querystring', 'localStorage'],
      lookupQuerystring: 'lang',
      caches: ['localStorage'],
      lookupLocalStorage: 'palm-lang',
    },
  });

const applyDir = (lng: string) => {
  const dir = lng?.startsWith('ar') ? 'rtl' : 'ltr';
  document.documentElement.lang = lng;
  document.documentElement.dir = dir;
};

applyDir(i18n.resolvedLanguage || i18n.language || 'ar');
i18n.on('languageChanged', applyDir);

export default i18n;
