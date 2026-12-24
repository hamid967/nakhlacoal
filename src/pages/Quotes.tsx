import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { FileText, Trash2, MessageCircle, Mail, Plus, Archive, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { listQuotes, deleteQuote, clearQuotes, type SavedQuote } from '@/lib/quoteStore';
import { exportQuoteToPdf } from '@/lib/exportQuotePdf';
import { products } from '@/data/products';
import { toast } from 'sonner';
import { brand, WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { useTranslation } from 'react-i18next';
import { isArabicUi, numberLocale, tx } from '@/i18n/tx';

const fmt = (n: number) => new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);
const labelOf = (slug: string) => products.find((p) => p.slug === slug)?.nameAr || slug;
const labelUi = (slug: string) => {
  const p = products.find((x) => x.slug === slug);
  return !p ? slug : isArabicUi() ? p.nameAr : tx(p.nameEn);
};
const unitLabel = (u: string) => ({ kg: tx('كجم'), carton: tx('كرتون'), ton: tx('طن') }[u] || u);
/** Messages to the sales team are always written in Arabic. */
const unitMsg = (u: string) => ({ kg: 'كجم', carton: 'كرتون', ton: 'طن' } as Record<string, string>)[u] || u;

function quoteText(q: SavedQuote) {
  const sep = '────────────────────';
  const lns = q.items
    .map((i, idx) =>
      `${idx + 1}) ${labelOf(i.slug)}\n   • الكمية: ${i.qty} ${unitMsg(i.unit)}\n   • السعر: ${fmt(i.unitPrice)} ر.س\n   • الإجمالي: ${fmt(i.lineTotal)} ر.س`,
    )
    .join(`\n${sep}\n`);
  return [
    '🌴 *عرض سعر — فحم النخلة*',
    sep,
    lns,
    sep,
    `*الإجمالي قبل الضريبة:* ${fmt(q.subtotal)} ر.س`,
    `*الضريبة (15%):* ${fmt(q.vat)} ر.س`,
    `*الإجمالي شامل الضريبة:* ${fmt(q.total)} ر.س`,
    sep,
    `العميل: ${q.customer.name} — ${q.customer.phone}`,
  ].join('\n');
}

export default function Quotes() {
  useTranslation(); // re-render when the language changes
  const [quotes, setQuotes] = useState<SavedQuote[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    setLoading(true);
    setQuotes(await listQuotes());
    setLoading(false);
  };

  useEffect(() => {
    refresh();
  }, []);

  const onDelete = async (id: string) => {
    await deleteQuote(id);
    toast.success(tx('تم حذف العرض'));
    refresh();
  };

  const onClear = async () => {
    if (!confirm(tx('حذف جميع العروض المحفوظة؟'))) return;
    await clearQuotes();
    refresh();
  };

  const resend = (q: SavedQuote, channel: 'whatsapp' | 'email') => {
    const text = quoteText(q);
    if (channel === 'whatsapp') {
      if (WHATSAPP_NUMBER) {
        window.open(waLink(text), '_blank', 'noopener');
      } else {
        navigator.clipboard?.writeText(text).catch(() => {});
        toast.info(tx('تم نسخ تفاصيل العرض — سيتم تحديث رقم التواصل قريباً'));
      }
    } else if (brand.footer.email) {
      window.location.href = `mailto:${brand.footer.email}?subject=${encodeURIComponent(`عرض سعر — ${q.customer.name}`)}&body=${encodeURIComponent(text)}`;
    } else {
      navigator.clipboard?.writeText(text).catch(() => {});
      toast.info(tx('تم نسخ تفاصيل العرض — سيتم تحديث البريد الإلكتروني قريباً'));
    }
  };

  return (
    <>
      <Helmet>
        <title>{tx("عروضي المحفوظة | فحم النخلة")}</title>
        <meta name="description" content={tx("مراجعة وإعادة إرسال عروض الأسعار التي أنشأتها سابقًا من فحم النخلة.")} />
        <link rel="canonical" href="https://alnakhlacoal.com/quotes" />
      </Helmet>

      <div dir={isArabicUi() ? 'rtl' : 'ltr'} className="min-h-dvh pt-24 pb-16">
        <section className="container max-w-5xl px-4">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
                <Archive className="size-6 text-gold-ink" />{' '}{tx("عروضي المحفوظة")}</h1>
              <p className="text-sm text-muted-foreground mt-1">{tx("تُحفظ العروض محلياً على جهازك (ومرتبطة بحسابك عند تسجيل الدخول).")}</p>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/quote"><Plus className="size-4 ms-1" />{' '}{tx("عرض جديد")}</Link>
              </Button>
              {quotes.length > 0 && (
                <Button onClick={onClear} variant="ghost" size="sm" className="text-destructive">{tx("حذف الكل")}</Button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="text-center py-12 text-muted-foreground">{tx("جارٍ التحميل…")}</div>
          ) : quotes.length === 0 ? (
            <div className="text-center py-16 glass-card rounded-2xl border border-dashed">
              <FileText className="size-10 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground mb-4">{tx("لا توجد عروض محفوظة بعد.")}</p>
              <Button asChild className="bg-gold text-dark hover:bg-gold-hi">
                <Link to="/quote">{tx("إنشاء أول عرض")}</Link>
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {quotes.map((q) => (
                <li key={q.id} className="glass-card rounded-xl border border-gold/20 p-4 md:p-5">
                  <div className="flex flex-wrap justify-between gap-3 mb-3">
                    <div>
                      <div className="font-semibold">{q.customer.name || tx('عميل')}</div>
                      <div className="text-xs text-muted-foreground" dir="ltr">{tx(q.customer.phone)}</div>
                    </div>
                    <div className="text-end">
                      <div className="text-lg font-bold text-gold-ink">{fmt(q.total)}{' '}{tx("ر.س")}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(q.createdAt).toLocaleString(numberLocale())}
                      </div>
                    </div>
                  </div>
                  <ul className="text-sm space-y-1 mb-3">
                    {q.items.map((i, idx) => (
                      <li key={idx} className="flex justify-between border-b border-border/50 py-1">
                        <span>{labelUi(i.slug)} — {i.qty} {unitLabel(i.unit)}</span>
                        <span className="text-muted-foreground">{fmt(i.lineTotal)}{' '}{tx("ر.س")}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => resend(q, 'whatsapp')} className="bg-whatsapp hover:bg-whatsapp-hover text-white">
                      <MessageCircle className="size-4 ms-1" />{' '}{tx("واتساب")}</Button>
                    <Button size="sm" variant="outline" onClick={() => resend(q, 'email')}>
                      <Mail className="size-4 ms-1" />{' '}{tx("بريد")}</Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-gold/40 text-gold-ink hover:bg-gold/10"
                      onClick={async () => {
                        try {
                          toast.loading(tx('جارٍ إنشاء PDF…'), { id: q.id });
                          await exportQuoteToPdf({ ...q, quoteId: q.id });
                          toast.success(tx('تم التنزيل'), { id: q.id });
                        } catch {
                          toast.error(tx('تعذّر إنشاء الملف'), { id: q.id });
                        }
                      }}
                    >
                      <Download className="size-4 ms-1" /> PDF
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => onDelete(q.id)} className="text-destructive ms-auto">
                      <Trash2 className="size-4 ms-1" />{' '}{tx("حذف")}</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
