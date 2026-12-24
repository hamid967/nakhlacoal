import { supabase } from '@/integrations/supabase/client';
import {
  PRESET_WHATSAPP_TEMPLATES,
  type MetaLanguageCode,
  type TemplateVariableContext,
  type WhatsAppTemplateDef,
  formatPhoneDisplay,
  isValidPhoneDigits,
  normalizePhoneDigits,
  renderTemplatePreview,
  resolveTemplateVariablesForContext,
} from '@/admin/data/whatsappTemplates';

export interface AdminOrderRecord {
  id: string;
  company_name?: string | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  product_type?: string | null;
  quantity?: number | null;
  unit?: string | null;
  status: string;
  city?: string | null;
  address?: string | null;
  total_sar?: number | null;
  tracking_number?: string | null;
  created_at: string;
}

export interface OrderTemplateDispatchResult {
  ok: boolean;
  templateName: string;
  message: string;
  notConfigured?: boolean;
}

export const ORDER_TEMPLATE_KEYS = [
  'order_confirmed',
  'order_shipped',
  'payment_reminder',
  'customer_followup',
] as const;

export type OrderTemplateKey = (typeof ORDER_TEMPLATE_KEYS)[number];

export function mapOrderStatusToTemplate(status: string): OrderTemplateKey | null {
  if (status === 'confirmed') return 'order_confirmed';
  if (status === 'shipped') return 'order_shipped';
  if (status === 'completed') return 'customer_followup';
  return null;
}

export function buildOrderTemplateContext(order: AdminOrderRecord): TemplateVariableContext {
  const customer = (order.contact_name || order.company_name || 'عميلنا العزيز').trim();
  const orderRef = `NK-${order.id.slice(0, 8).toUpperCase()}`;
  const productSummary =
    order.total_sar && Number(order.total_sar) > 0
      ? String(Math.round(Number(order.total_sar)))
      : `${order.quantity ?? 1} ${order.unit ?? 'وحدة'}`;

  return {
    customer_name: customer,
    company_name: order.company_name?.trim() || customer,
    order_ref: orderRef,
    total_sar: productSummary,
    city: order.city?.trim() || undefined,
    tracking_number:
      order.tracking_number?.trim() ||
      (order.city ? `شحن إلى ${order.city}` : 'الشحن السريع'),
    product_name: order.product_type?.trim() || 'فحم النخلة الطبيعي',
  };
}

export function buildDefaultParamsForOrder(
  order: AdminOrderRecord,
  templateName: OrderTemplateKey,
  customTemplate?: WhatsAppTemplateDef | null,
): string[] {
  const ctx = buildOrderTemplateContext(order);

  // Fallback mapping when a variable has no custom binding configured
  const fallbackByTemplate: Record<OrderTemplateKey, string[]> = {
    order_confirmed: [ctx.customer_name ?? '', ctx.order_ref ?? '', ctx.total_sar ?? ''],
    order_shipped: [ctx.customer_name ?? '', ctx.order_ref ?? '', ctx.tracking_number ?? ''],
    payment_reminder: [ctx.customer_name ?? '', ctx.order_ref ?? '', ctx.total_sar ?? ''],
    customer_followup: [ctx.customer_name ?? '', ctx.product_name ?? ''],
  };

  if (customTemplate && customTemplate.variables.length > 0) {
    const resolved = resolveTemplateVariablesForContext(customTemplate.variables, ctx);
    const defaults = fallbackByTemplate[templateName] ?? [];
    return customTemplate.variables.map((field, idx) => {
      if (field.binding && field.binding !== 'manual') return resolved[idx];
      if (field.defaultValue?.trim()) return resolved[idx];
      return defaults[idx] ?? '';
    });
  }

  return fallbackByTemplate[templateName];
}

export async function dispatchOrderWhatsAppTemplate(
  order: AdminOrderRecord,
  templateName: OrderTemplateKey,
  options?: {
    language?: MetaLanguageCode;
    parameters?: string[];
  },
): Promise<OrderTemplateDispatchResult> {
  const digits = normalizePhoneDigits(order.phone ?? '');
  if (!isValidPhoneDigits(digits)) {
    return {
      ok: false,
      templateName,
      message: 'رقم هاتف العميل غير صالح للإرسال عبر واتساب.',
    };
  }

  const preset = PRESET_WHATSAPP_TEMPLATES.find((t) => t.name === templateName);
  const parameters =
    options?.parameters && options.parameters.length > 0
      ? options.parameters.map((p) => p.trim())
      : buildDefaultParamsForOrder(order, templateName);
  const language: MetaLanguageCode = options?.language ?? preset?.language ?? 'ar';
  const renderedBody = preset
    ? renderTemplatePreview(preset.body, parameters)
    : `[${templateName}]`;

  try {
    const { data, error } = await supabase.functions.invoke('whatsapp-send', {
      body: {
        action: 'send',
        to: digits,
        template: templateName,
        language,
        parameters,
        rendered_body: renderedBody,
      },
    });

    if (error) {
      let errMsg = error.message || 'تعذر إرسال قالب واتساب.';
      let notConfigured = false;
      if ('context' in error && error.context && typeof (error.context as Response).json === 'function') {
        try {
          const parsed = (await (error.context as Response).clone().json()) as Record<string, unknown>;
          if (typeof parsed.error === 'string' && parsed.error) errMsg = parsed.error;
          if (parsed.error_code === 'meta_not_configured') notConfigured = true;
        } catch {
          // keep fallback message
        }
      }
      return { ok: false, templateName, message: errMsg, notConfigured };
    }

    if (!data?.ok) {
      return {
        ok: false,
        templateName,
        message: typeof data?.error === 'string' ? data.error : 'رفضت Meta Cloud API إرسال القالب.',
      };
    }

    return {
      ok: true,
      templateName,
      message: `تم إرسال قالب "${preset?.titleAr ?? templateName}" إلى ${formatPhoneDisplay(digits)}.`,
    };
  } catch (err) {
    return {
      ok: false,
      templateName,
      message: err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بخدمة واتساب.',
    };
  }
}
