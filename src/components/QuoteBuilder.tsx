import { useEffect, useMemo, useState } from 'react';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2, Plus, MessageCircle, Mail, FileText, Download } from 'lucide-react';
import { products } from '@/data/products';
import { PRICING, VAT_RATE, bestPrice, availableUnits } from '@/data/pricing';
import { saveQuote } from '@/lib/quoteStore';
import { exportQuoteToPdf } from '@/lib/exportQuotePdf';
import { toast } from 'sonner';
import { brand, WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { useTranslation } from 'react-i18next';
import { isArabicUi, numberLocale, tx } from '@/i18n/tx';

type Line = { slug: string; qty: number; unit: 'kg' | 'carton' | 'ton' };

const fmt = (n: number) => new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);
const labelOf = (slug: string) => products.find((p) => p.slug === slug)?.nameAr || slug;
const labelUi = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  return !p ? slug : isArabicUi() ? p.nameAr : tx(p.nameEn);
};
const unitLabel = (u: string) => ({ kg: tx('كجم'), carton: tx('كرتون'), ton: tx('طن') }[u] || u);
/** Messages to the sales team are always written in Arabic. */
const unitMsg = (u: string) => ({ kg: 'كجم', carton: 'كرتون', ton: 'طن' } as Record<string, string>)[u] || u;

function defaultLine(): Line {
  const slug = Object.keys(PRICING)[0];
  return { slug, qty: 10, unit: availableUnits(slug)[0] };
}

/** Inner content — usable inside a dialog OR a full page */
export function QuoteForm({ initialSlug, compact = false }: { initialSlug?: string; compact?: boolean }) {
  useTranslation(); // re-render when the language changes
  const [lines, setLines] = useState<Line[]>(() => [
    initialSlug && PRICING[initialSlug]
      ? { slug: initialSlug, qty: 10, unit: availableUnits(initialSlug)[0] }
      : defaultLine(),
  ]);
  const [customer, setCustomer] = useState({ name: '', phone: '', email: '', company: '', city: '' });

  const computed = useMemo(() => {
    const items = lines.map((l) => {
      const unitPrice = bestPrice(l.slug, l.qty, l.unit);
      return { ...l, unitPrice, lineTotal: unitPrice * l.qty };
    });
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const vat = subtotal * VAT_RATE;
    return { items, subtotal, vat, total: subtotal + vat };
  }, [lines]);

  // Broadcast live totals so side panels (e.g. /quote assistant) can show a summary
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent('palm:quote-update', {
        detail: {
          count: computed.items.length,
          subtotal: computed.subtotal,
          vat: computed.vat,
          total: computed.total,
          items: computed.items.map((i) => ({
            slug: i.slug,
            label: labelOf(i.slug),
            qty: i.qty,
            unit: i.unit,
            unitPrice: i.unitPrice,
            lineTotal: i.lineTotal,
          })),
        },
      })
    );
  }, [computed]);

  const updateLine = (i: number, patch: Partial<Line>) =>
    setLines((ls) => ls.map((l, idx) => (idx === i ? { ...l, ...patch, ...(patch.slug ? { unit: availableUnits(patch.slug)[0] } : {}) } : l)));

  const summaryText = () => {
    const sep = '────────────────────';
    const lns = computed.items
      .map(
        (i, idx) =>
          `${idx + 1}) ${labelOf(i.slug)}\n   • الكمية: ${i.qty} ${unitMsg(i.unit)}\n   • السعر: ${fmt(i.unitPrice)} ر.س / ${unitMsg(i.unit)}\n   • الإجمالي: ${fmt(i.lineTotal)} ر.س`
      )
      .join(`\n${sep}\n`);
    return [
      '🌴 *طلب عرض سعر — فحم النخلة*',
      `📦 *عدد البنود:* ${computed.items.length}`,
      `💰 *الإجمالي النهائي (شامل الضريبة):* ${fmt(computed.total)} ر.س`,
      sep,
      lns,
      sep,
      `*المجموع قبل الضريبة:* ${fmt(computed.subtotal)} ر.س`,
      `*ضريبة القيمة المضافة (15%):* ${fmt(computed.vat)} ر.س`,
      `*الإجمالي شامل الضريبة:* ${fmt(computed.total)} ر.س`,
      sep,
      '*بيانات العميل*',
      `• الاسم: ${customer.name || '—'}`,
      `• الجوال: ${customer.phone || '—'}`,
      customer.email && `• البريد: ${customer.email}`,
      customer.company && `• المنشأة: ${customer.company}`,
      customer.city && `• المدينة: ${customer.city}`,
      sep,
      '_تم إنشاء العرض من موقع alnakhlacoal.com_',
    ].filter(Boolean).join('\n');
  };

  const validate = () => {
    if (!customer.name.trim() || !customer.phone.trim()) {
      toast.error(tx('يرجى تعبئة الاسم ورقم الجوال'));
      return false;
    }
    if (!computed.items.length) {
      toast.error(tx('أضف منتجاً واحداً على الأقل'));
      return false;
    }
    return true;
  };

  const persist = async (channel: 'whatsapp' | 'email') => {
    try {
      await saveQuote({
        channel,
        customer: { ...customer },
        items: computed.items.map((i) => ({ slug: i.slug, qty: i.qty, unit: i.unit, unitPrice: i.unitPrice, lineTotal: i.lineTotal })),
        subtotal: computed.subtotal,
        vat: computed.vat,
        total: computed.total,
      });
      toast.success(tx('تم حفظ عرض السعر — يمكنك مراجعته من صفحة عروضي'), {
        action: { label: tx('عروضي'), onClick: () => (window.location.href = '/quotes') },
      });
    } catch {
      /* noop */
    }
  };

  const sendWhatsApp = async () => {
    if (!validate()) return;
    await persist('whatsapp');
    if (WHATSAPP_NUMBER) {
      window.open(waLink(summaryText()), '_blank', 'noopener');
    } else {
      navigator.clipboard?.writeText(summaryText()).catch(() => {});
      toast.info(tx('تم حفظ العرض ونسخ تفاصيله — سيتم تحديث رقم التواصل قريباً'));
    }
  };

  const sendEmail = async () => {
    if (!validate()) return;
    await persist('email');
    if (brand.footer.email) {
      const subject = `طلب عرض سعر — ${customer.name}`;
      window.location.href = `mailto:${brand.footer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(summaryText())}`;
    } else {
      navigator.clipboard?.writeText(summaryText()).catch(() => {});
      toast.info(tx('تم حفظ العرض ونسخ تفاصيله — سيتم تحديث البريد الإلكتروني قريباً'));
    }
  };

  return (
    <div className="space-y-4" dir={isArabicUi() ? 'rtl' : 'ltr'}>
      {/* Lines */}
      <div className="space-y-2">
        {computed.items.map((line, i) => (
          <div key={i} className="grid grid-cols-12 gap-2 items-end p-3 rounded-lg border bg-muted/30">
            <div className="col-span-12 sm:col-span-5">
              <Label className="text-xs">{tx("المنتج")}</Label>
              <select
                aria-label={tx("اختر المنتج")}
                value={line.slug}
                onChange={(e) => updateLine(i, { slug: e.target.value })}
                className="w-full mt-1 h-10 rounded-md border bg-background px-2 text-sm"
              >
                {Object.keys(PRICING).map((slug) => (
                  <option key={slug} value={slug}>{labelUi(slug)}</option>
                ))}
              </select>
            </div>
            <div className="col-span-5 sm:col-span-3">
              <Label className="text-xs">{tx("الكمية")}</Label>
              <Input aria-label={tx("الكمية")} type="number" min={1} value={line.qty} onChange={(e) => updateLine(i, { qty: Math.max(1, +e.target.value || 1) })} className="mt-1" />
            </div>
            <div className="col-span-4 sm:col-span-2">
              <Label className="text-xs">{tx("الوحدة")}</Label>
              <select
                aria-label={tx("وحدة القياس")}
                value={line.unit}
                onChange={(e) => updateLine(i, { unit: e.target.value as Line['unit'] })}
                className="w-full mt-1 h-10 rounded-md border bg-background px-2 text-sm"
              >
                {availableUnits(line.slug).map((u) => <option key={u} value={u}>{unitLabel(u)}</option>)}
              </select>

            </div>
            <div className="col-span-3 sm:col-span-2 flex items-center justify-between gap-1">
              <div className="text-sm font-semibold text-gold-ink whitespace-nowrap">{fmt(line.lineTotal)}{' '}{tx("ر.س")}</div>
              {computed.items.length > 1 && (
                <Button aria-label={tx("حذف المنتج")} size="icon" variant="ghost" onClick={() => setLines((ls) => ls.filter((_, idx) => idx !== i))}>
                  <Trash2 className="size-4" />
                </Button>

              )}
            </div>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => setLines((ls) => [...ls, defaultLine()])} className="w-full">
          <Plus className="size-4 ms-1" />{' '}{tx("إضافة منتج")}</Button>
      </div>

      {/* Totals */}
      <div className="rounded-lg border bg-gold/5 p-4 space-y-1 text-sm">
        <div className="flex justify-between"><span>{tx("الإجمالي قبل الضريبة")}</span><span>{fmt(computed.subtotal)}{' '}{tx("ر.س")}</span></div>
        <div className="flex justify-between text-muted-foreground"><span>{tx("الضريبة (15%)")}</span><span>{fmt(computed.vat)}{' '}{tx("ر.س")}</span></div>
        <div className="flex justify-between text-base font-bold text-gold-ink border-t pt-2 mt-2"><span>{tx("الإجمالي")}</span><span>{fmt(computed.total)}{' '}{tx("ر.س")}</span></div>
      </div>

      {/* Customer */}
      <div className={`grid gap-3 ${compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <div><Label>{tx("الاسم *")}</Label><Input aria-label={tx("الاسم")} value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} /></div>
        <div><Label>{tx("الجوال *")}</Label><Input aria-label={tx("رقم الجوال")} value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} placeholder="05xxxxxxxx" /></div>
        <div><Label>{tx("البريد")}</Label><Input aria-label={tx("البريد الإلكتروني")} type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} /></div>
        <div><Label>{tx("المنشأة")}</Label><Input aria-label={tx("اسم المنشأة")} value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })} /></div>
        <div className="sm:col-span-2"><Label>{tx("المدينة")}</Label><Input aria-label={tx("المدينة")} value={customer.city} onChange={(e) => setCustomer({ ...customer, city: e.target.value })} /></div>

      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-2 pt-2">
        <Button onClick={sendWhatsApp} className="flex-1 bg-whatsapp hover:bg-whatsapp-hover text-white">
          <MessageCircle className="size-4 ms-1" />{' '}{tx("إرسال عبر واتساب")}</Button>
        <Button onClick={sendEmail} variant="outline" className="flex-1">
          <Mail className="size-4 ms-1" />{' '}{tx("إرسال عبر البريد")}</Button>
        <Button
          onClick={async () => {
            if (!validate()) return;
            try {
              toast.loading(tx('جارٍ إنشاء ملف PDF…'), { id: 'pdf' });
              await exportQuoteToPdf({
                customer: { ...customer },
                items: computed.items.map((i) => ({ slug: i.slug, qty: i.qty, unit: i.unit, unitPrice: i.unitPrice, lineTotal: i.lineTotal })),
                subtotal: computed.subtotal,
                vat: computed.vat,
                total: computed.total,
                createdAt: Date.now(),
              });
              toast.success(tx('تم تنزيل ملف PDF'), { id: 'pdf' });
            } catch {
              toast.error(tx('تعذّر إنشاء الملف'), { id: 'pdf' });
            }
          }}
          variant="outline"
          className="flex-1 border-gold/40 text-gold-ink hover:bg-gold/10"
        >
          <Download className="size-4 ms-1" />{' '}{tx("تصدير PDF")}</Button>
      </div>
    </div>
  );
}

export function QuoteBuilder({
  open,
  onOpenChange,
  initialSlug,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialSlug?: string;
}) {
  useTranslation(); // re-render when the language changes
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto glass-card !border-gold/30" dir={isArabicUi() ? 'rtl' : 'ltr'}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FileText className="size-5 text-gold-ink" />{tx("عرض سعر فوري")}</DialogTitle>
          <DialogDescription>{tx("احسب تكلفة طلبك تقديرياً وأرسله مباشرة عبر واتساب أو البريد. التسعير النهائي يؤكَّد من فريق المبيعات.")}</DialogDescription>
        </DialogHeader>
        <QuoteForm initialSlug={initialSlug} />
      </DialogContent>
    </Dialog>
  );
}
