export const brand = {
  // Core identity — change these to rebrand the entire site
  name: 'Palm Charcoal',
  logo: 'فحم النخلة',
  tagline: ['PREMIUM SAUDI', 'PALM CHARCOAL', 'CRAFTED TO PERFECTION'],

  // Social links (footer)
  social: {
    x: 'https://x.com/palmcharcoal',
    tiktok: 'https://www.tiktok.com/@palmcharcoal',
    instagram: 'https://www.instagram.com/palmcharcoal',
    linkedin: 'https://linkedin.com/company/palmcharcoal',
  },

  // Footer details (official sales channels)
  footer: {
    description:
      'فحم النخلة — فحم معسل وبخور وشواء فاخر من سوق الفحم في جدة البلد، للبيوت والمقاهي والجملة والتصدير.',
    copyrightYear: 2026,
    address: 'سوق الفحم، البلد، جدة — المملكة العربية السعودية / Charcoal Souq, Al-Balad, Jeddah, Kingdom of Saudi Arabia',
    phone: '+966540060085' as string,
    whatsapp: 'https://wa.me/966540060085' as string,
    email: 'sale@alnakhlacoal.com' as string,
  },

  // Small stamps / labels used across the site
  lab: 'PALM CHARCOAL CO.',

  // Legal identity — single source for footer, JSON-LD, invoices and policies.
  legal: {
    nameAr: 'شركة فحم النخلة',
    nameEn: 'Palm Charcoal Company',
    cr: '7011423162',
    vat: '314632743400003',
  },
} as const

/** Base WhatsApp number (E.164, no plus). Official sales WhatsApp. */
export const WHATSAPP_NUMBER = '966540060085'

/** Default prefilled WhatsApp messages (Arabic-first, English fallback). */
export const WHATSAPP_MESSAGES = {
  general:    'السلام عليكم، أرغب بالاستفسار عن فحم النخلة الفاخر.',
  order:      'السلام عليكم، أرغب بتقديم طلب من فحم النخلة.',
  quote:      'السلام عليكم، أرغب بطلب عرض سعر لكميات الجملة.',
  wholesale:  'السلام عليكم، أرغب باستلام قائمة أسعار الجملة (Wholesale).',
  export:     'Hello Palm Charcoal, I would like to request an export quotation.',
  support:    'السلام عليكم، أحتاج مساعدة من الدعم الفني لفحم النخلة.',
  product:    (name: string) => `السلام عليكم، أرغب بالاستفسار عن منتج: ${name}`,
} as const

/**
 * Build a WhatsApp deep link with an optional prefilled message.
 * Falls back to `/contact` when no WhatsApp number is configured yet.
 */
export function waLink(message?: keyof typeof WHATSAPP_MESSAGES | string): string {
  if (!WHATSAPP_NUMBER) return '/contact'
  const base = `https://wa.me/${WHATSAPP_NUMBER}`
  if (!message) return `${base}?text=${encodeURIComponent(WHATSAPP_MESSAGES.general)}`
  const preset = (WHATSAPP_MESSAGES as Record<string, unknown>)[message as string]
  const raw = typeof preset === 'string' ? preset : (message as string)
  return `${base}?text=${encodeURIComponent(raw)}`
}

/**
 * Attributes for anchor tags pointing to `waLink(...)`.
 * Opens external `https://wa.me/...` links in a new tab, while keeping
 * internal `/contact` fallbacks in the same tab.
 */
export function waLinkProps(message?: keyof typeof WHATSAPP_MESSAGES | string) {
  const href = waLink(message)
  return href.startsWith('http')
    ? { href, target: '_blank' as const, rel: 'noopener noreferrer' }
    : { href }
}


