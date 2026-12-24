import i18n from 'i18next';

/**
 * `tx` translates copy that lives next to its component.
 *
 * Pages keep writing `isAr ? 'عربي' : tx('English')`. The source text is the key:
 * for Turkish, Chinese and French it is looked up in `locales/content.<lang>.json`;
 * a missing entry falls back to the source, so a page can never render blank.
 *
 *   tx('Add to cart')
 *   tx`Order ${ref} saved`     → key "Order {0} saved"
 *   tx(COPY.en)                → every string inside, recursively
 */
export type ContentDictionary = Record<string, string>;

const dictionaries = new Map<string, ContentDictionary>();
const objectCache = new Map<string, WeakMap<object, unknown>>();

export function setContentDictionary(lang: string, dictionary: ContentDictionary) {
  dictionaries.set(lang, dictionary);
  objectCache.set(lang, new WeakMap());
}

/** Fields that hold identifiers, never copy. */
const CODE_FIELDS = new Set(['id', 'slug', 'slugs', 'productSlugs', 'cat', 'category', 'key', 'unit', 'href', 'to', 'src', 'image', 'sku', 'value', 'code', 'locale']);

const currentLang = () => (i18n.language || 'ar').slice(0, 2);

function isPlain(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype && !('$$typeof' in value);
}

/** Look a string up by its trimmed text; spacing around it is kept. */
function lookup(text: string, dict?: ContentDictionary): string {
  const key = text.trim();
  const hit = dict?.[key];
  return hit === undefined ? text : text.replace(key, () => hit);
}

function translate(value: unknown, dict: ContentDictionary, cache: WeakMap<object, unknown>): unknown {
  if (typeof value === 'string') return lookup(value, dict);
  if (Array.isArray(value) || isPlain(value)) {
    const hit = cache.get(value);
    if (hit) return hit;
    const out = Array.isArray(value)
      ? value.map((v) => translate(v, dict, cache))
      : Object.fromEntries(
          Object.entries(value).map(([k, v]) => [k, CODE_FIELDS.has(k) ? v : translate(v, dict, cache)]),
        );
    cache.set(value, out);
    return out;
  }
  return value;
}

export function tx(strings: TemplateStringsArray, ...values: unknown[]): string;
export function tx<T>(value: T): T;
export function tx(first: unknown, ...values: unknown[]): unknown {
  const lang = currentLang();
  const dict = dictionaries.get(lang);
  if (Array.isArray(first) && 'raw' in first) {
    const parts = first as unknown as TemplateStringsArray;
    const key = parts.reduce((s, p, i) => s + (i ? `{${i - 1}}` : '') + p, '');
    return lookup(key, dict).replace(/\{(\d+)\}/g, (_, i) => {
      const value = values[Number(i)];
      return typeof value === 'string' ? lookup(value, dict) : String(value);
    });
  }
  if (!dict) return first;
  return translate(first, dict, objectCache.get(lang)!);
}

/** Locale for `Intl` formatting that follows the site language. */
export function numberLocale(): string {
  return { ar: 'ar-SA', en: 'en-US', tr: 'tr-TR', zh: 'zh-CN', fr: 'fr-FR' }[currentLang()] ?? 'en-US';
}

/** Same, for dates: English keeps day-month-year order. */
export const dateLocale = () => (currentLang() === 'en' ? 'en-GB' : numberLocale());

export const isArabicUi = () => currentLang() === 'ar';
