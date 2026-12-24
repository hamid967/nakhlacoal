import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { brand, waLink } from '@/lib/brand';
import type { CartItem } from '@/contexts/CartContext';

export interface CustomerOrderMeta {
  ref?: string;
  contactName?: string;
  phone?: string;
  companyName?: string;
  city?: string;
  address?: string;
  paymentMethod?: 'sales_coordination' | 'moyasar' | 'bank_transfer' | 'cash_on_delivery';
  notes?: string;
  couponCode?: string;
  discount?: number;
  shippingFee?: number;
}

const PAYMENT_LABEL = {
  sales_coordination: {
    ar: 'التنسيق مع المبيعات خارج الموقع',
    en: 'Offline Coordination with Sales',
  },
  moyasar: {
    ar: 'دفع إلكتروني سابق (سجل تاريخي)',
    en: 'Legacy Online Payment (Historical Record)',
  },
  bank_transfer: { ar: 'تحويل بنكي رسمي (بعد التأكيد)', en: 'Official Bank Transfer (After Confirmation)' },
  cash_on_delivery: { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery' },
} as const;

function fmtSar(n: number, isAr: boolean): string {
  return new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', {
    maximumFractionDigits: 2,
  }).format(Math.round(n * 100) / 100);
}

/** Formats a complete, itemized cart or checkout order message ready for WhatsApp. */
export function buildOrderWhatsAppText(
  items: CartItem[],
  subtotal: number,
  vat: number,
  total: number,
  isAr: boolean,
  customer?: CustomerOrderMeta,
): string {
  const lines: string[] = [];

  if (isAr) {
    lines.push('السلام عليكم، أرغب بطلب عرض سعر / تنسيق الطلب التالي من *فحم النخلة*:');
    if (customer?.ref) lines.push(`الرقم المرجعي: ${customer.ref}`);
    lines.push('');
    lines.push('*المنتجات:*');
    for (const item of items) {
      const unitPrice = bestPrice(item.slug, item.qty, item.unit);
      const lineTotal = unitPrice * item.qty;
      const unitLabel = UNIT_LABELS[item.unit]?.ar ?? item.unit;
      lines.push(`• ${item.nameAr} — ${item.qty} ${unitLabel} (${fmtSar(lineTotal, true)} ر.س)`);
    }
    lines.push('');
    lines.push(`المجموع الفرعي: ${fmtSar(subtotal, true)} ر.س`);
    if (customer?.discount && customer.discount > 0) {
      lines.push(
        `خصم الكوبون${customer.couponCode ? ` (${customer.couponCode})` : ''}: -${fmtSar(customer.discount, true)} ر.س`,
      );
    }
    if (typeof customer?.shippingFee === 'number') {
      lines.push(
        customer.shippingFee === 0
          ? 'الشحن والتوصيل: مجاني'
          : `الشحن والتوصيل: ${fmtSar(customer.shippingFee, true)} ر.س`,
      );
    }
    lines.push(`ضريبة القيمة المضافة (15%): ${fmtSar(vat, true)} ر.س`);
    lines.push(`*الإجمالي المستحق شامل الضريبة: ${fmtSar(total, true)} ر.س*`);

    if (customer?.contactName || customer?.phone || customer?.city) {
      lines.push('');
      lines.push('*بيانات العميل والتوصيل:*');
      if (customer.contactName) lines.push(`الاسم: ${customer.contactName}`);
      if (customer.companyName) lines.push(`المنشأة: ${customer.companyName}`);
      if (customer.phone) lines.push(`الجوال: ${customer.phone}`);
      if (customer.city) lines.push(`المدينة: ${customer.city}`);
      if (customer.address) lines.push(`العنوان: ${customer.address}`);
      if (customer.paymentMethod) {
        lines.push(`طريقة الدفع: ${PAYMENT_LABEL[customer.paymentMethod].ar}`);
      }
      if (customer.notes) lines.push(`ملاحظات: ${customer.notes}`);
    }
  } else {
    lines.push('Hello Palm Charcoal, I would like to request a quote / coordinate the following order:');
    if (customer?.ref) lines.push(`Reference: ${customer.ref}`);
    lines.push('');
    lines.push('*Items:*');
    for (const item of items) {
      const unitPrice = bestPrice(item.slug, item.qty, item.unit);
      const lineTotal = unitPrice * item.qty;
      const unitLabel = UNIT_LABELS[item.unit]?.en ?? item.unit;
      lines.push(`• ${item.nameEn} — ${item.qty} ${unitLabel} (${fmtSar(lineTotal, false)} SAR)`);
    }
    lines.push('');
    lines.push(`Subtotal: ${fmtSar(subtotal, false)} SAR`);
    if (customer?.discount && customer.discount > 0) {
      lines.push(
        `Coupon Discount${customer.couponCode ? ` (${customer.couponCode})` : ''}: -${fmtSar(customer.discount, false)} SAR`,
      );
    }
    if (typeof customer?.shippingFee === 'number') {
      lines.push(
        customer.shippingFee === 0
          ? 'Shipping: Free'
          : `Shipping: ${fmtSar(customer.shippingFee, false)} SAR`,
      );
    }
    lines.push(`VAT (15%): ${fmtSar(vat, false)} SAR`);
    lines.push(`*Grand Total (incl. VAT): ${fmtSar(total, false)} SAR*`);

    if (customer?.contactName || customer?.phone || customer?.city) {
      lines.push('');
      lines.push('*Customer & Delivery:*');
      if (customer.contactName) lines.push(`Name: ${customer.contactName}`);
      if (customer.companyName) lines.push(`Company: ${customer.companyName}`);
      if (customer.phone) lines.push(`Phone: ${customer.phone}`);
      if (customer.city) lines.push(`City: ${customer.city}`);
      if (customer.address) lines.push(`Address: ${customer.address}`);
      if (customer.paymentMethod) {
        lines.push(`Payment: ${PAYMENT_LABEL[customer.paymentMethod].en}`);
      }
      if (customer.notes) lines.push(`Notes: ${customer.notes}`);
    }
  }

  return lines.join('\n');
}

export function buildOrderWhatsAppUrl(
  items: CartItem[],
  subtotal: number,
  vat: number,
  total: number,
  isAr: boolean,
  customer?: CustomerOrderMeta,
): string {
  return waLink(buildOrderWhatsAppText(items, subtotal, vat, total, isAr, customer));
}

export function buildOrderEmailUrl(
  items: CartItem[],
  subtotal: number,
  vat: number,
  total: number,
  isAr: boolean,
  customer?: CustomerOrderMeta,
): string {
  const refPart = customer?.ref ? ` (${customer.ref})` : '';
  const subject = isAr
    ? `طلب عرض سعر — فحم النخلة${refPart}`
    : `Quote Request — Palm Charcoal${refPart}`;
  const body = buildOrderWhatsAppText(items, subtotal, vat, total, isAr, customer).replace(/\*/g, '');
  return `mailto:${brand.footer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
