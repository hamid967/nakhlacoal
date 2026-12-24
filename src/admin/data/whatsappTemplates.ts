// Meta-approved WhatsApp Business message template definitions & helpers
// for the Palm Charcoal Admin WhatsApp Inbox.

export type MetaLanguageCode = 'ar' | 'ar_SA' | 'ar_AE' | 'ar_EG' | 'en' | 'en_US' | 'en_GB';

export type TemplateCategory = 'UTILITY' | 'MARKETING' | 'AUTHENTICATION';

export type VariableBindingKey =
  | 'manual'
  | 'customer_name'
  | 'company_name'
  | 'order_ref'
  | 'total_sar'
  | 'city'
  | 'tracking_number'
  | 'product_name'
  | 'sales_phone'
  | 'sales_email'
  | 'static_default';

export interface TemplateVariableField {
  index: number; // 1-based Meta {{1}}, {{2}}, ...
  label: string;
  placeholder: string;
  defaultValue?: string;
  binding?: VariableBindingKey;
}

export interface WhatsAppTemplateDef {
  id: string;
  metaId?: string;
  name: string;
  titleAr: string;
  category: TemplateCategory;
  language: MetaLanguageCode;
  status?: string;
  headerText?: string;
  headerVariables?: TemplateVariableField[];
  body: string;
  footerText?: string;
  variables: TemplateVariableField[];
  source: 'preset' | 'meta_synced';
  customized?: boolean;
  lastSyncedAt?: string;
}

export interface TemplateVariableCustomization {
  templateKey: string; // `${name}::${language}`
  name: string;
  language: MetaLanguageCode;
  titleAr?: string;
  variables: TemplateVariableField[];
  headerVariables?: TemplateVariableField[];
  updatedAt: string;
}

export interface TemplateVariableContext {
  customer_name?: string;
  company_name?: string;
  order_ref?: string;
  total_sar?: string;
  city?: string;
  tracking_number?: string;
  product_name?: string;
  sales_phone?: string;
  sales_email?: string;
}

export interface TemplateSyncSummary {
  added: number;
  updated: number;
  unchanged: number;
  removed: number;
  total: number;
}

export const VARIABLE_BINDING_OPTIONS: Array<{
  key: VariableBindingKey;
  label: string;
  sample: string;
}> = [
  { key: 'manual', label: 'إدخال يدوي عند الإرسال', sample: '' },
  { key: 'customer_name', label: 'اسم العميل', sample: 'أ. خالد العتيبي' },
  { key: 'company_name', label: 'اسم المنشأة / الشركة', sample: 'مطاعم النخلة' },
  { key: 'order_ref', label: 'رقم الطلب / عرض السعر', sample: 'NK-2026-1042' },
  { key: 'total_sar', label: 'الإجمالي (ر.س)', sample: '1,450' },
  { key: 'city', label: 'المدينة', sample: 'جدة' },
  { key: 'tracking_number', label: 'شركة الشحن / التتبع', sample: 'سمسا - 29048112' },
  { key: 'product_name', label: 'اسم المنتج', sample: 'فحم جوز الهند الطبيعي' },
  { key: 'sales_phone', label: 'واتساب المبيعات الرسمي', sample: '+966540060085' },
  { key: 'sales_email', label: 'بريد المبيعات الرسمي', sample: 'sale@alnakhlacoal.com' },
  { key: 'static_default', label: 'قيمة افتراضية ثابتة', sample: 'فريق فحم النخلة' },
];

export const OFFICIAL_SALES_DEFAULTS = {
  sales_phone: '+966540060085',
  sales_email: 'sale@alnakhlacoal.com',
} as const;

export function getTemplateKey(name: string, language: string): string {
  return `${name.trim().toLowerCase()}::${language.trim()}`;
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

export interface RawMetaTemplatePayload {
  id?: string;
  name: string;
  language: string;
  category: string;
  status?: string;
  body: string;
  header_text?: string;
  footer_text?: string;
  example_params?: string[];
  header_example_params?: string[];
}

export function buildTemplateDefFromMeta(
  raw: RawMetaTemplatePayload,
  syncedAt?: string,
): WhatsAppTemplateDef {
  const indices = extractTemplateVariableIndices(raw.body);
  const headerIndices = raw.header_text ? extractTemplateVariableIndices(raw.header_text) : [];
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
    metaId: raw.id,
    name: raw.name,
    titleAr: raw.name.replace(/_/g, ' '),
    category,
    language,
    status: raw.status ?? 'APPROVED',
    headerText: raw.header_text || undefined,
    headerVariables: headerIndices.map((index) => ({
      index,
      label: `متغير العنوان {{${index}}}`,
      placeholder: raw.header_example_params?.[index - 1]
        ? `مثال: ${raw.header_example_params[index - 1]}`
        : `أدخل قيمة عنوان {{${index}}}`,
      binding: 'manual',
    })),
    body: raw.body || `قالب Meta معتمد: ${raw.name}`,
    footerText: raw.footer_text || undefined,
    variables: indices.map((index) => ({
      index,
      label: `المتغير {{${index}}}`,
      placeholder: raw.example_params?.[index - 1]
        ? `مثال: ${raw.example_params[index - 1]}`
        : `أدخل قيمة {{${index}}}`,
      binding: 'manual',
    })),
    source: 'meta_synced',
    lastSyncedAt: syncedAt,
  };
}

function mergeVariableFieldList(
  baseFields: TemplateVariableField[],
  inheritedFields: TemplateVariableField[] | undefined,
  customFields: TemplateVariableField[] | undefined,
): TemplateVariableField[] {
  return baseFields.map((base) => {
    const inherited = inheritedFields?.find((f) => f.index === base.index);
    const custom = customFields?.find((f) => f.index === base.index);
    const label = custom?.label?.trim() || inherited?.label || base.label;
    const placeholder = custom?.placeholder?.trim() || inherited?.placeholder || base.placeholder;
    const defaultValue =
      custom?.defaultValue !== undefined
        ? custom.defaultValue
        : inherited?.defaultValue ?? base.defaultValue;
    const binding = custom?.binding ?? inherited?.binding ?? base.binding ?? 'manual';

    return {
      index: base.index,
      label,
      placeholder,
      ...(defaultValue !== undefined ? { defaultValue } : {}),
      binding,
    };
  });
}

/**
 * Merges live Meta-synced templates, curated presets, and admin variable customizations.
 * - Deduplicates by (name, language), preferring Meta-synced body/status while inheriting
 *   preset Arabic titles & friendly variable hints when no override is configured.
 * - Applies admin customizations (titleAr, labels, placeholders, defaultValue, bindings)
 *   to both synced and preset templates without mutating source arrays.
 */
export function mergeSyncedAndPresetTemplates(
  synced: WhatsAppTemplateDef[],
  presets: WhatsAppTemplateDef[],
  customizations: TemplateVariableCustomization[],
): WhatsAppTemplateDef[] {
  const presetByKey = new Map<string, WhatsAppTemplateDef>();
  const presetByName = new Map<string, WhatsAppTemplateDef>();
  for (const p of presets) {
    presetByKey.set(getTemplateKey(p.name, p.language), p);
    if (!presetByName.has(p.name)) presetByName.set(p.name, p);
  }

  const customByKey = new Map<string, TemplateVariableCustomization>();
  for (const c of customizations) {
    if (c?.name && c?.language) {
      customByKey.set(getTemplateKey(c.name, c.language), c);
    }
  }

  const seenKeys = new Set<string>();
  const merged: WhatsAppTemplateDef[] = [];

  for (const s of synced) {
    const key = getTemplateKey(s.name, s.language);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const presetMatch = presetByKey.get(key) ?? presetByName.get(s.name);
    const custom = customByKey.get(key);

    merged.push({
      ...s,
      titleAr: custom?.titleAr?.trim() || presetMatch?.titleAr || s.titleAr,
      variables: mergeVariableFieldList(
        s.variables,
        presetMatch?.variables,
        custom?.variables,
      ),
      headerVariables: s.headerVariables
        ? mergeVariableFieldList(
            s.headerVariables,
            presetMatch?.headerVariables,
            custom?.headerVariables,
          )
        : undefined,
      customized: Boolean(custom),
    });
  }

  for (const p of presets) {
    const key = getTemplateKey(p.name, p.language);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const custom = customByKey.get(key);
    merged.push({
      ...p,
      titleAr: custom?.titleAr?.trim() || p.titleAr,
      variables: mergeVariableFieldList(p.variables, undefined, custom?.variables),
      headerVariables: p.headerVariables
        ? mergeVariableFieldList(p.headerVariables, undefined, custom?.headerVariables)
        : undefined,
      customized: Boolean(custom),
    });
  }

  return merged;
}

function templateSignature(t: WhatsAppTemplateDef): string {
  return JSON.stringify({
    name: t.name,
    language: t.language,
    category: t.category,
    status: t.status ?? 'APPROVED',
    headerText: t.headerText ?? '',
    body: t.body,
    footerText: t.footerText ?? '',
    vars: t.variables.map((v) => v.index),
    headerVars: (t.headerVariables ?? []).map((v) => v.index),
  });
}

export function computeTemplateSyncSummary(
  prevSynced: WhatsAppTemplateDef[],
  nextSynced: WhatsAppTemplateDef[],
): TemplateSyncSummary {
  const prevMap = new Map<string, string>();
  for (const t of prevSynced) {
    prevMap.set(getTemplateKey(t.name, t.language), templateSignature(t));
  }

  const nextKeys = new Set<string>();
  let added = 0;
  let updated = 0;
  let unchanged = 0;

  for (const t of nextSynced) {
    const key = getTemplateKey(t.name, t.language);
    if (nextKeys.has(key)) continue;
    nextKeys.add(key);

    const prevSig = prevMap.get(key);
    if (!prevSig) {
      added += 1;
    } else if (prevSig !== templateSignature(t)) {
      updated += 1;
    } else {
      unchanged += 1;
    }
  }

  let removed = 0;
  for (const key of prevMap.keys()) {
    if (!nextKeys.has(key)) removed += 1;
  }

  return {
    added,
    updated,
    unchanged,
    removed,
    total: nextKeys.size,
  };
}

/**
 * Resolves initial parameter values for a template given a runtime context
 * (order, quote, or composer) and any customized variable bindings/defaults.
 */
export function resolveTemplateVariablesForContext(
  fields: TemplateVariableField[],
  context: TemplateVariableContext = {},
): string[] {
  const lookup: Record<VariableBindingKey, string | undefined> = {
    manual: undefined,
    customer_name: context.customer_name,
    company_name: context.company_name,
    order_ref: context.order_ref,
    total_sar: context.total_sar,
    city: context.city,
    tracking_number: context.tracking_number,
    product_name: context.product_name,
    sales_phone: context.sales_phone ?? OFFICIAL_SALES_DEFAULTS.sales_phone,
    sales_email: context.sales_email ?? OFFICIAL_SALES_DEFAULTS.sales_email,
    static_default: undefined,
  };

  return fields.map((field) => {
    const binding = field.binding ?? 'manual';
    if (binding === 'static_default') {
      return (field.defaultValue ?? '').trim();
    }
    if (binding !== 'manual') {
      const boundVal = lookup[binding]?.trim();
      if (boundVal) return boundVal;
    }
    return (field.defaultValue ?? '').trim();
  });
}

export function validateTemplateCustomization(
  input: TemplateVariableCustomization,
): { ok: true } | { ok: false; error: string } {
  if (!isValidMetaTemplateName(input.name)) {
    return { ok: false, error: 'اسم القالب غير صالح.' };
  }
  for (const field of [...input.variables, ...(input.headerVariables ?? [])]) {
    if (!field.label.trim()) {
      return { ok: false, error: `يرجى إدخال عنوان وصفي للمتغير {{${field.index}}}.` };
    }
    if (field.label.trim().length > 80) {
      return { ok: false, error: `عنوان المتغير {{${field.index}}} طويل جداً (الحد 80 حرفاً).` };
    }
    if (field.defaultValue && field.defaultValue.length > 240) {
      return { ok: false, error: `القيمة الافتراضية للمتغير {{${field.index}}} تتجاوز 240 حرفاً.` };
    }
  }
  return { ok: true };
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
