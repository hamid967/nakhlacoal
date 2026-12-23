import { MessageCircle, Printer, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';
import type { CartItem } from '@/contexts/CartContext';

export interface PrintableInvoiceData {
  ref: string;
  createdAt: string;
  items: CartItem[];
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shippingFee?: number;
  vat: number;
  total: number;
  contactName?: string;
  companyName?: string;
  phone?: string;
  city?: string;
  address?: string;
  paymentMethod?: 'moyasar' | 'bank_transfer' | 'cash_on_delivery';
}

interface PrintableInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAr: boolean;
  invoice: PrintableInvoiceData | null;
}

const PAYMENT_TEXT = {
  cash_on_delivery: { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery' },
  bank_transfer: { ar: 'تحويل بنكي', en: 'Bank Transfer' },
  moyasar: { ar: 'دفع إلكتروني (مدى / بطاقة)', en: 'Online Payment (Mada / Card)' },
} as const;

export function PrintableInvoiceModal({
  open,
  onOpenChange,
  isAr,
  invoice,
}: PrintableInvoiceModalProps) {
  if (!invoice) return null;

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', { maximumFractionDigits: 2 }).format(
      Math.round(n * 100) / 100,
    );

  const issueDate = (() => {
    try {
      return new Date(invoice.createdAt).toLocaleDateString(isAr ? 'ar-SA' : 'en-GB', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  })();

  const waUrl = buildOrderWhatsAppUrl(
    invoice.items,
    invoice.subtotal,
    invoice.vat,
    invoice.total,
    isAr,
    {
      ref: invoice.ref,
      contactName: invoice.contactName,
      companyName: invoice.companyName,
      phone: invoice.phone,
      city: invoice.city,
      address: invoice.address,
      paymentMethod: invoice.paymentMethod,
      couponCode: invoice.couponCode,
      discount: invoice.discount,
      shippingFee: invoice.shippingFee,
    },
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white text-slate-900 p-0 border-slate-200 print:shadow-none print:border-0"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Screen-only toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Printer className="h-4 w-4 text-amber-400" aria-hidden />
            <span>
              {isAr ? 'معاينة الفاتورة الضريبية المبسطة' : 'Simplified VAT Invoice Preview'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'طباعة / حفظ كـ PDF' : 'Print / Save PDF'}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-500 whitespace-nowrap"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'إرسال عبر واتساب' : 'Send via WhatsApp'}</span>
            </a>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg p-1.5 hover:bg-white/10"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Sheet */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Seller Header */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-5">
            <div>
              <h2 className="text-2xl font-bold text-slate-950">
                {isAr ? 'فحم النخلة | Palm Charcoal' : 'Palm Charcoal | فحم النخلة'}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {isAr
                  ? 'مؤسسة محمد عبدالله محمد باعشن التجارية — جدة، المملكة العربية السعودية'
                  : 'Mohammed Abdullah Baashen Trading Est. — Jeddah, Saudi Arabia'}
              </p>
              <p className="text-xs text-slate-600" dir="ltr">
                WhatsApp: +966 54 006 0085 · alnakhlacoal.com
              </p>
            </div>
            <div className="text-end space-y-1">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                {isAr ? 'فاتورة ضريبية مبسطة / إيصال طلب' : 'SIMPLIFIED VAT INVOICE / RECEIPT'}
              </div>
              <div className="font-mono text-xs font-semibold text-slate-800" dir="ltr">
                Ref: {invoice.ref}
              </div>
              {issueDate && (
                <div className="text-xs text-slate-500">
                  {isAr ? 'تاريخ الإصدار:' : 'Issued:'} {issueDate}
                </div>
              )}
            </div>
          </div>

          {/* Buyer & Delivery Info */}
          {(invoice.contactName || invoice.city || invoice.phone) && (
            <div className="grid gap-3 border border-slate-200 rounded-lg bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div className="space-y-1">
                <div className="font-semibold text-slate-500">
                  {isAr ? 'بيانات العميل' : 'Billed To'}
                </div>
                {invoice.contactName && (
                  <div className="text-sm font-bold text-slate-900">{invoice.contactName}</div>
                )}
                {invoice.companyName && (
                  <div className="text-slate-700">{invoice.companyName}</div>
                )}
                {invoice.phone && (
                  <div className="font-mono text-slate-600" dir="ltr">
                    {invoice.phone}
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-slate-500">
                  {isAr ? 'التوصيل والدفع' : 'Delivery & Payment'}
                </div>
                {(invoice.city || invoice.address) && (
                  <div className="text-slate-800">
                    {[invoice.city, invoice.address].filter(Boolean).join(' · ')}
                  </div>
                )}
                {invoice.paymentMethod && (
                  <div className="text-slate-600">
                    {isAr
                      ? PAYMENT_TEXT[invoice.paymentMethod].ar
                      : PAYMENT_TEXT[invoice.paymentMethod].en}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 text-xs text-slate-700">
                  <th className="border border-slate-200 p-3 text-start">
                    {isAr ? 'المنتج' : 'Item'}
                  </th>
                  <th className="border border-slate-200 p-3 text-center">
                    {isAr ? 'الكمية' : 'Qty'}
                  </th>
                  <th className="border border-slate-200 p-3 text-center">
                    {isAr ? 'سعر الوحدة' : 'Unit Price'}
                  </th>
                  <th className="border border-slate-200 p-3 text-end">
                    {isAr ? 'الإجمالي' : 'Amount'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item) => {
                  const unitPrice = bestPrice(item.slug, item.qty, item.unit);
                  const lineTotal = unitPrice * item.qty;
                  const uLabel = isAr
                    ? UNIT_LABELS[item.unit]?.ar ?? item.unit
                    : UNIT_LABELS[item.unit]?.en ?? item.unit;
                  return (
                    <tr key={`${item.slug}-${item.unit}`}>
                      <td className="border border-slate-200 p-3 font-medium text-slate-900">
                        {isAr ? item.nameAr : item.nameEn}
                      </td>
                      <td className="border border-slate-200 p-3 text-center font-mono tabular-nums">
                        {item.qty} {uLabel}
                      </td>
                      <td className="border border-slate-200 p-3 text-center font-mono tabular-nums">
                        {fmt(unitPrice)} {isAr ? 'ر.س' : 'SAR'}
                      </td>
                      <td className="border border-slate-200 p-3 text-end font-mono font-semibold tabular-nums">
                        {fmt(lineTotal)} {isAr ? 'ر.س' : 'SAR'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="flex justify-end">
            <div className="w-full space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:w-80">
              <div className="flex justify-between text-slate-600">
                <span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span>
                <span className="font-mono tabular-nums">
                  {fmt(invoice.subtotal)} {isAr ? 'ر.س' : 'SAR'}
                </span>
              </div>
              {invoice.discount && invoice.discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <span>
                    {isAr ? 'خصم الكوبون' : 'Coupon Discount'}
                    {invoice.couponCode ? ` (${invoice.couponCode})` : ''}
                  </span>
                  <span className="font-mono tabular-nums">
                    -{fmt(invoice.discount)} {isAr ? 'ر.س' : 'SAR'}
                  </span>
                </div>
              ) : null}
              {typeof invoice.shippingFee === 'number' && (
                <div className="flex justify-between text-slate-600">
                  <span>{isAr ? 'الشحن والتوصيل' : 'Shipping'}</span>
                  <span className="font-mono tabular-nums">
                    {invoice.shippingFee === 0
                      ? isAr
                        ? 'مجاني'
                        : 'Free'
                      : `${fmt(invoice.shippingFee)} ${isAr ? 'ر.س' : 'SAR'}`}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : 'VAT (15%)'}</span>
                <span className="font-mono tabular-nums">
                  {fmt(invoice.vat)} {isAr ? 'ر.س' : 'SAR'}
                </span>
              </div>
              <div className="my-1 h-px bg-slate-200" />
              <div className="flex justify-between text-base font-bold text-slate-950">
                <span>{isAr ? 'الإجمالي المستحق' : 'Grand Total'}</span>
                <span className="font-mono tabular-nums">
                  {fmt(invoice.total)} {isAr ? 'ر.س' : 'SAR'}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="border-t border-slate-200 pt-4 text-[11px] leading-relaxed text-slate-500 space-y-1">
            <p>
              {isAr
                ? '• هذه الوثيقة إيصال طلب وفاتورة ضريبية مبسطة شاملة ضريبة القيمة المضافة (15%) في المملكة العربية السعودية.'
                : '• This document serves as your order receipt and simplified VAT invoice (15% KSA VAT included).'}
            </p>
            <p>
              {isAr
                ? '• لمتابعة حالة الشحن أو تعديل العنوان، تواصل معنا عبر واتساب مع ذكر رقم الطلب المرجعي.'
                : '• To track delivery or update your address, message us on WhatsApp with your order reference.'}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
