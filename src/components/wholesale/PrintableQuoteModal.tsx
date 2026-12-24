import { useMemo, useState } from 'react';
import { Printer, X, MessageCircle } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { dateLocale, numberLocale, tx } from '@/i18n/tx';

interface PrintableQuoteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isAr: boolean;
  tierName: string;
  quantityKg: number;
  pricePerKg: number;
  perks: string[];
}

export default function PrintableQuoteModal({
  open,
  onOpenChange,
  isAr,
  tierName,
  quantityKg,
  pricePerKg,
  perks,
}: PrintableQuoteModalProps) {
  const [buyerName, setBuyerName] = useState('');
  const [buyerCity, setBuyerCity] = useState('');

  const quoteRef = useMemo(
    () => `QT-${new Date().getFullYear()}-${String(Math.floor(1000 + (quantityKg % 8999)))}`,
    [quantityKg],
  );
  const issueDate = new Date().toLocaleDateString(dateLocale(), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const subtotal = quantityKg * pricePerKg;
  const vat = Math.round(subtotal * 0.15);
  const grandTotal = subtotal + vat;

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);

  const waUrl = waLink(
    isAr
      ? `مرحباً فحم النخلة، أرغب باعتماد عرض السعر الاسترشادي رقم ${quoteRef}:\n• المنشأة: ${buyerName || 'غير محدد'}\n• الباقة: ${tierName}\n• الكمية: ${fmt(quantityKg)} كجم\n• الإجمالي شامل الضريبة: ${fmt(grandTotal)} ر.س`
      : `Hello Palm Charcoal, I'd like to confirm Proforma Quote ${quoteRef}:\n• Company: ${buyerName || 'N/A'}\n• Package: ${tierName}\n• Quantity: ${fmt(quantityKg)} kg\n• Grand Total (VAT incl.): SAR ${fmt(grandTotal)}`,
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white text-slate-900 p-0 border-gold/40 print:shadow-none print:border-0"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {/* Screen-only toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-slate-900 text-white print:hidden">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Printer className="w-4 h-4 text-amber-400" />
            {isAr ? 'معاينة عرض السعر الجاهز للطباعة / PDF' : tx('Printable Proforma Quote Preview')}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs hover:bg-amber-400 transition"
            >
              <Printer className="w-3.5 h-3.5" />
              {isAr ? 'طباعة / حفظ كـ PDF' : tx('Print / Save PDF')}
            </button>
            {WHATSAPP_NUMBER ? (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium text-xs hover:bg-emerald-500 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {isAr ? 'اعتماد عبر واتساب' : tx('Confirm on WhatsApp')}
              </a>
            ) : null}
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="p-1.5 rounded-lg hover:bg-white/10"
              aria-label={isAr ? 'إغلاق' : tx('Close')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional recipient fields (hidden when printing if empty) */}
        <div className="px-6 pt-4 grid sm:grid-cols-2 gap-3 print:hidden">
          <input
            type="text"
            value={buyerName}
            onChange={(e) => setBuyerName(e.target.value)}
            placeholder={isAr ? 'اسم المنشأة / العميل (يظهر في عرض السعر)' : tx('Company / Client Name (shown on quote)')}
            className="h-9 rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
          <input
            type="text"
            value={buyerCity}
            onChange={(e) => setBuyerCity(e.target.value)}
            placeholder={isAr ? 'المدينة / الوجهة (اختياري)' : tx('City / Destination (optional)')}
            className="h-9 rounded-lg border border-slate-300 px-3 text-xs text-slate-900 focus:border-emerald-700 focus:outline-none"
          />
        </div>

        {/* Printable Document Sheet */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Brand Letterhead */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-emerald-900 pb-5">
            <div>
              <h2 className="text-2xl font-bold text-emerald-950">
                {isAr ? 'فحم النخلة | Palm Charcoal' : tx('Palm Charcoal | فحم النخلة')}
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                {isAr
                  ? 'مؤسسة محمد عبدالله محمد باعشن التجارية — جدة، المملكة العربية السعودية'
                  : tx('Mohammed Abdullah Baashen Trading Est. — Jeddah, Saudi Arabia')}
              </p>
              <p className="text-xs text-slate-600" dir="ltr">
                alnakhlacoal.com
              </p>
            </div>
            <div className="text-end space-y-1">
              <div className="inline-block px-3 py-1 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold">
                {isAr ? 'عرض سعر استرشادي (Proforma Quote)' : tx('PROFORMA QUOTE')}
              </div>
              <div className="text-xs font-mono text-slate-700" dir="ltr">
                Ref: {quoteRef}
              </div>
              <div className="text-xs text-slate-500">
                {isAr ? 'التاريخ:' : tx('Date:')} {issueDate}
              </div>
            </div>
          </div>

          {/* Prepared For */}
          {(buyerName.trim() || buyerCity.trim()) && (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-xs space-y-1">
              <div className="font-semibold text-slate-500">
                {isAr ? 'مُعدّ لصالح:' : tx('Prepared for:')}
              </div>
              {buyerName.trim() && (
                <div className="text-sm font-bold text-slate-900">{buyerName.trim()}</div>
              )}
              {buyerCity.trim() && <div className="text-slate-600">{buyerCity.trim()}</div>}
            </div>
          )}

          {/* Quote Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 text-xs">
                  <th className="text-start p-3 border border-slate-200">
                    {isAr ? 'الباقة / الوصف' : tx('Package / Description')}
                  </th>
                  <th className="text-center p-3 border border-slate-200">
                    {isAr ? 'الكمية (كجم)' : tx('Qty (kg)')}
                  </th>
                  <th className="text-center p-3 border border-slate-200">
                    {isAr ? 'سعر الكيلو (ر.س)' : tx('Unit Price (SAR)')}
                  </th>
                  <th className="text-end p-3 border border-slate-200">
                    {isAr ? 'الإجمالي قبل الضريبة' : tx('Subtotal (SAR)')}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-3 border border-slate-200">
                    <div className="font-semibold text-slate-900">{tierName}</div>
                    <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
                      {perks.map((perk, idx) => (
                        <li key={idx}>• {perk}</li>
                      ))}
                    </ul>
                  </td>
                  <td className="p-3 border border-slate-200 text-center font-mono">
                    {fmt(quantityKg)}
                  </td>
                  <td className="p-3 border border-slate-200 text-center font-mono">
                    {fmt(pricePerKg)}
                  </td>
                  <td className="p-3 border border-slate-200 text-end font-mono font-semibold">
                    {fmt(subtotal)} {isAr ? 'ر.س' : tx('SAR')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals Box */}
          <div className="flex justify-end">
            <div className="w-full sm:w-80 space-y-2 text-sm border border-slate-200 rounded-xl p-4 bg-slate-50">
              <div className="flex justify-between text-slate-600">
                <span>{isAr ? 'المجموع قبل الضريبة' : tx('Subtotal')}</span>
                <span className="font-mono">{fmt(subtotal)} {isAr ? 'ر.س' : tx('SAR')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : tx('VAT (15%)')}</span>
                <span className="font-mono">{fmt(vat)} {isAr ? 'ر.س' : tx('SAR')}</span>
              </div>
              <div className="h-px bg-slate-200 my-1" />
              <div className="flex justify-between text-base font-bold text-emerald-950">
                <span>{isAr ? 'الإجمالي المستحق' : tx('Grand Total')}</span>
                <span className="font-mono">{fmt(grandTotal)} {isAr ? 'ر.س' : tx('SAR')}</span>
              </div>
            </div>
          </div>

          {/* Terms Footer */}
          <div className="text-[11px] text-slate-500 border-t border-slate-200 pt-4 leading-relaxed space-y-1">
            <p>
              {isAr
                ? '• هذا العرض استرشادي وصالح لمدة 7 أيام من تاريخ الإصدار، وتصدر الفاتورة الضريبية الإلكترونية المعتمدة (ZATCA) عند تأكيد أمر الشراء.'
                : tx('• Indicative quote valid for 7 days from issue date. ZATCA-compliant e-invoice is issued upon order confirmation.')}
            </p>
            <p>
              {isAr
                ? '• يتوفر شحن داخل جميع مدن المملكة العربية السعودية وشحن بحري/بري للتصدير (FOB / CIF).'
                : tx('• Nationwide KSA delivery and FOB/CIF international export shipping available.')}
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
