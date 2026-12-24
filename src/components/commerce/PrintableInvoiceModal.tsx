import { useState } from 'react';
import { Download, Loader2, Mail, MessageCircle, Printer, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { buildOrderEmailUrl, buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';
import { WHATSAPP_NUMBER } from '@/lib/brand';
import { LuxuryInvoiceTemplate } from '@/components/commerce/LuxuryInvoiceTemplate';
import { exportInvoiceElementToPdf } from '@/lib/exportInvoicePdf';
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
  paymentMethod?: 'sales_coordination' | 'moyasar' | 'bank_transfer' | 'cash_on_delivery';
}

interface PrintableInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAr: boolean;
  invoice: PrintableInvoiceData | null;
}

const PAYMENT_TEXT = {
  sales_coordination: { ar: 'التنسيق مع المبيعات خارج الموقع', en: 'Offline Sales Coordination' },
  cash_on_delivery: { ar: 'الدفع عند الاستلام', en: 'Cash on Delivery' },
  bank_transfer: { ar: 'تحويل بنكي رسمي (خارج الموقع)', en: 'Official Bank Transfer (Offline)' },
  moyasar: { ar: 'دفع إلكتروني سابق (سجل تاريخي)', en: 'Legacy Online Payment (Historical)' },
} as const;

export function PrintableInvoiceModal({
  open,
  onOpenChange,
  isAr,
  invoice,
}: PrintableInvoiceModalProps) {
  const [downloading, setDownloading] = useState(false);

  if (!invoice) return null;

  const emailUrl = buildOrderEmailUrl(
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

  const invoiceNo = invoice.ref.startsWith('INV-') ? invoice.ref : `INV-${invoice.ref}`;
  const sheetId = `storefront-invoice-${invoiceNo.replace(/[^A-Z0-9-]/gi, '')}`;

  const mappedItems = invoice.items.map((item) => {
    const unitPrice = bestPrice(item.slug, item.qty, item.unit);
    const uLabel = isAr
      ? UNIT_LABELS[item.unit]?.ar ?? item.unit
      : UNIT_LABELS[item.unit]?.en ?? item.unit;
    return {
      description: isAr ? item.nameAr : item.nameEn,
      descriptionEn: isAr ? item.nameEn : undefined,
      quantity: item.qty,
      unit: uLabel,
      unitPrice,
      lineTotal: unitPrice * item.qty,
    };
  });

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await exportInvoiceElementToPdf(sheetId, `${invoiceNo}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FCFBF7] text-[#17241E] p-0 border-[#C8A45D]/50 print:shadow-none print:border-0 print:max-h-none"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Screen-only toolbar */}
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-[#0E1A15] text-[#FBF7EC] border-b border-[#C8A45D]/40 print:hidden">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Printer className="h-4 w-4 text-[#DFC17B]" aria-hidden />
            <span>
              {isAr ? 'معاينة الفاتورة الضريبية الفاخرة' : 'Luxury Tax Invoice Preview'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#C8A45D] px-3.5 py-2 text-xs font-bold text-[#0B1611] transition hover:bg-[#DFC17B] whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'طباعة' : 'Print'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPdf()}
              disabled={downloading}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A45D]/60 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4D98E] transition hover:bg-white/10 disabled:opacity-60 whitespace-nowrap"
            >
              {downloading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden />
              )}
              <span>{isAr ? 'تنزيل PDF' : 'Download PDF'}</span>
            </button>
            <a
              href={emailUrl}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A45D]/50 bg-white/5 px-3 py-2 text-xs font-medium text-[#FBF7EC] transition hover:bg-white/10 whitespace-nowrap"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'إرسال بالبريد' : 'Email'}</span>
            </a>
            {WHATSAPP_NUMBER ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3 py-2 text-xs font-medium text-white transition hover:bg-emerald-600 whitespace-nowrap"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                <span>{isAr ? 'إرسال عبر واتساب' : 'Send via WhatsApp'}</span>
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Luxury Branded Invoice Sheet */}
        <LuxuryInvoiceTemplate
          containerId={sheetId}
          invoiceNo={invoiceNo}
          orderRef={invoice.ref}
          issueDate={invoice.createdAt}
          status="issued"
          isAr={isAr}
          paymentMethodLabel={
            invoice.paymentMethod
              ? isAr
                ? PAYMENT_TEXT[invoice.paymentMethod].ar
                : PAYMENT_TEXT[invoice.paymentMethod].en
              : undefined
          }
          customer={{
            name: invoice.contactName,
            company: invoice.companyName,
            phone: invoice.phone,
            city: invoice.city,
            address: invoice.address,
          }}
          items={mappedItems}
          subtotal={invoice.subtotal}
          discount={invoice.discount}
          couponCode={invoice.couponCode}
          shippingFee={invoice.shippingFee}
          vatRate={0.15}
          vatAmount={invoice.vat}
          grandTotal={invoice.total}
        />
      </DialogContent>
    </Dialog>
  );
}
