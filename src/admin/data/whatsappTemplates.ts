// Meta-approved WhatsApp Business message template definitions & helpers
// for the Palm Charcoal Admin WhatsApp Inbox.

export type MetaLanguageCode = 'ar' | 'ar_SA' | 'ar_AE' | 'ar_EG' | 'en' | 'en_US' | 'en_GB';

export type TemplateCategory = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';

export interface TemplateVariableField {
  index: number; // 1-based Meta {{1}}, {{2}}, ...
  label: string;
  placeholder: string;
}

export interface WhatsAppTemplateDef {
  id: string;
  name: string;
  titleAr: string;
  category: TemplateCategory;
  language: MetaLanguageCode;
  body: string;
  variables: TemplateVariableField[];
  source: 'preset' | 'meta_synced';
}

export const META_LANGUAGE_OPTIONS: Array<{ code: MetaLanguageCode; label: string }> = [
  { code: 'ar', label: 'العربية (ar)' },
  { code: 'ar_SA', label: 'العربية — السعودية (ar_SA)' },
  { code: 'en_US', label: 'English — US (en_US)' },
  { code: 'en', label: 'English (en)' },
];

export const CATEGORY_LABELS: Record<TemplateCategory, string> = {
  UTILITY: 'خدمي (Utility)',
  MARKETING: 'تسويقي (Marketing)',
  AUTHENTICATION: 'توثيق (Auth)',
};

/**
 * Curated Meta-approved template presets for Palm Charcoal (فحم النخلة).
 * Names follow Meta's lowercase snake_case specification and can be overridden
 * or complemented by live synced templates from Meta Business Manager (META_WABA_ID)
 * or custom template mode.
 */
export const PRESET_WHATSAPP_TEMPLATES: WhatsAppTemplateDef[] = [
  {
    id: 'preset_order_confirmed',
    name: 'order_confirmed',
    titleAr: 'تأكيد استلام الطلب',
    category: 'UTILITY',
    language: 'ar',
    body: 'أهلاً {{1}}، تم تأكيد طلبك رقم {{2}} من فحم النخلة بقيمة {{3}} ر.س وجارٍ تجهيزه للشحن. شكراً لثقتك بنا.',
    variables: [
      { index: 1, label: 'اسم العميل', placeholder: 'مثال: أ. خالد' },
      { index: 2, label: 'رقم الطلب', placeholder: 'مثال: NK-2026-1042' },
      { index: 3, label: 'الإجمالي (ر.س)', placeholder: 'مثال: 245' },
    ],
    source: 'preset',
  },
  {
    id: 'preset_order_shipped',
    name: 'order_shipped',
    titleAr: 'إشعار شحن الطلب ورقم التتبع',
    category: 'UTILITY',
    language: 'ar',
    body: 'مرحباً {{1}}، تم تسليم طلبك رقم {{2}} إلى شركة الشحن ({{3}}). نتمنى لك تجربة مميزة مع فحم النخلة.',
    variables: [
      { index: 1, label: 'اسم العميل', placeholder: 'مثال: أ. فهد' },
      { index: 2, label: 'رقم الطلب', placeholder: 'مثال: NK-2026-1042' },
      { index: 3, label: 'شركة الشحن / رقم البوليصة', placeholder: 'مثال: سمسا - 29048112' },
    ],
    source: 'preset',
  },
  {
    id: 'preset_wholesale_quote_ready',
    name: 'wholesale_quote_ready',
    titleAr: 'جاهزية عرض سعر الجملة والتصدير',
    category: 'UTILITY',
    language: 'ar',
    body: 'السادة {{1}}، عرض السعر رقم {{2}} لتوريد فحم النخلة جاهز بقيمة {{3}} ر.س شاملة التفاصيل. يسعدنا الرد على استفساراتكم.',
    variables: [
      { index: 1, label: 'اسم الشركة أو العميل', placeholder: 'مثال: مطاعم الديرة' },
      { index: 2, label: 'مرجع عرض السعر', placeholder: 'مثال: QT-8841' },
      { index: 3, label: 'القيمة الإجمالية (ر.س)', placeholder: 'مثال: 14,500' },
    ],
    source: 'preset',
  },
  {
    id: 'preset_sample_dispatched',
    name: 'sample_dispatched',
    titleAr: 'إرسال عينة اختبار للمنشآت والمقاهي',
    category: 'UTILITY',
    language: 'ar',
    body: 'مرحباً {{1}}، تم إرسال عينة فحم النخلة التجريبية إلى {{2}}. يسعدنا سماع تقييمكم بعد التجربة.',
    variables: [
      { index: 1, label: 'اسم العميل أو المقهى', placeholder: 'مثال: لاونج الواحة' },
      { index: 2, label: 'المدينة / العنوان المختصر', placeholder: 'مثال: الرياض - حي العليا' },
    ],
    source: 'preset',
  },
  {
    id: 'preset_payment_reminder',
    name: 'payment_reminder',
    titleAr: 'تذكير بإتمام التحويل البنكي',
    category: 'UTILITY',
    language: 'ar',
    body: 'أهلاً {{1}}، نذكركم بطلبكم رقم {{2}} بمبلغ {{3}} ر.س لدى فحم النخلة. يمكنكم إرسال إيصال التحويل هنا لتأكيد الشحن فوراً.',
    variables: [
      { index: 1, label: 'اسم العميل', placeholder: 'مثال: أ. سلطان' },
      { index: 2, label: 'رقم الطلب أو الفاتورة', placeholder: 'مثال: INV-5190' },
      { index: 3, label: 'المبلغ المستحق (ر.س)', placeholder: 'مثال: 1,850' },
    ],
    source: 'preset',
  },
  {
    id: 'preset_customer_followup',
    name: 'customer_followup',
    titleAr: 'متابعة رضا العميل وإعادة الطلب',
    category: 'MARKETING',
    language: 'ar',
    body: 'مرحباً {{1}}، نأمل أن تكون تجربتكم مع {{2}} من فحم النخلة ممتازة. هل ترغبون في إعادة التوريد أو طلب كمية جديدة؟',
    variables: [
      { index: 1, label: 'اسم العميل', placeholder: 'مثال: أ. عبدالله' },
      { index: 2, label: 'اسم المنتج', placeholder: 'مثال: فحم جوز الهند الفاخر' },
    ],
    source: 'preset',
  },
];

const META_TEMPLATE_NAME_RE = /^[a-z0-9_]{1,512}$/;

export function isValidMetaTemplateName(name: string): boolean {
  return META_TEMPLATE_NAME_RE.test(name.trim());
}

/**
 * Normalizes Saudi & international phone inputs into E.164 digits (without leading '+').
 * Examples:
 * - "0551234567" -> "966551234567"
 * - "551234567"  -> "966551234567"
 * - "+966 55 123 4567" -> "966551234567"
 */
export function normalizePhoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('05')) return `966${digits.slice(1)}`;
  if (digits.length === 9 && digits.startsWith('5')) return `966${digits}`;
  return digits;
}

export function isValidPhoneDigits(digits: string): boolean {
  return /^\d{8,15}$/.test(digits);
}

export function formatPhoneDisplay(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (clean.startsWith('966') && clean.length === 12) {
    return `+966 ${clean.slice(3, 5)} ${clean.slice(5, 8)} ${clean.slice(8)}`;
  }
  return clean ? `+${clean}` : digits;
}

export function extractTemplateVariableIndices(body: string): number[] {
  const found = new Set<number>();
  const re = /\{\{(\d+)\}\}/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body)) !== null) {
    const idx = Number(match[1]);
    if (Number.isInteger(idx) && idx >= 1 && idx <= 10) found.add(idx);
  }
  return Array.from(found).sort((a, b) => a - b);
}

export function renderTemplatePreview(body: string, params: string[]): string {
  if (!body) return '';
  return body.replace(/\{\{(\d+)\}\}/g, (full, numStr) => {
    const idx = Number(numStr) - 1;
    const val = params[idx]?.trim();
    return val ? val : full;
  });
}

export function buildTemplateDefFromMeta(raw: {
  name: string;
  language: string;
  category: string;
  body: string;
}): WhatsAppTemplateDef {
  const indices = extractTemplateVariableIndices(raw.body);
  const validLangs = new Set<MetaLanguageCode>(['ar', 'ar_SA', 'ar_AE', 'ar_EG', 'en', 'en_US', 'en_GB']);
  const language: MetaLanguageCode = validLangs.has(raw.language as MetaLanguageCode)
    ? (raw.language as MetaLanguageCode)
    : raw.language.startsWith('en')
      ? 'en_US'
      : 'ar';

  const category: TemplateCategory =
    raw.category === 'MARKETING' || raw.category === 'AUTHENTICATION'
      ? raw.category
      : 'UTILITY';

  return {
    id: `meta_${raw.name}_${raw.language}`,
    name: raw.name,
    titleAr: raw.name.replace(/_/g, ' '),
    category,
    language,
    body: raw.body || `قالب Meta معتمد: ${raw.name}`,
    variables: indices.map((index) => ({
      index,
      label: `المتغير {{${index}}}`,
      placeholder: `أدخل قيمة {{${index}}}`,
    })),
    source: 'meta_synced',
  };
}

export interface SessionWindowInfo {
  open: boolean;
  hoursRemaining: number;
  lastInboundAt: string | null;
}

/**
 * Meta WhatsApp Business API rule:
 * Free-form text replies are only permitted within 24 hours of the customer's
 * most recent inbound message. Outside that window, only Meta-approved templates may be sent.
 */
export function compute24HourWindow(
  messages: Array<{ direction: string; created_at: string }>,
): SessionWindowInfo {
  let latestMs = 0;
  let lastInboundAt: string | null = null;
  for (const m of messages) {
    if (m.direction !== 'inbound') continue;
    const ms = Date.parse(m.created_at);
    if (!Number.isNaN(ms) && ms > latestMs) {
      latestMs = ms;
      lastInboundAt = m.created_at;
    }
  }
  if (!latestMs) {
    return { open: false, hoursRemaining: 0, lastInboundAt: null };
  }
  const elapsedMs = Date.now() - latestMs;
  const windowMs = 24 * 60 * 60 * 1000;
  if (elapsedMs >= windowMs) {
    return { open: false, hoursRemaining: 0, lastInboundAt };
  }
  const hoursRemaining = Math.max(1, Math.ceil((windowMs - elapsedMs) / (60 * 60 * 1000)));
  return { open: true, hoursRemaining, lastInboundAt };
}
