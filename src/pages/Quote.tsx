import { useEffect, useMemo, useState } from 'react';
import { SEO } from '@/components/SEO';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FileText, Sparkles, MessageCircle, Phone, Mail, Clock, Calculator, Copy, Check, Send } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { QuoteForm } from '@/components/QuoteBuilder';
import { QuoteRequestForm } from '@/components/QuoteRequestForm';
import { BrandLogo } from '@/components/BrandLogo';
import { PRICING } from '@/data/pricing';
import { toast } from 'sonner';
import { brand, waLink, WHATSAPP_NUMBER } from '@/lib/brand';

// Strict URL param schemas — reject anything that isn't a clean slug/SKU.
const SlugSchema = z.string().trim().min(1).max(80).regex(/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/i);
const SkuSchema = z.string().trim().min(1).max(64).regex(/^[A-Z0-9](?:[A-Z0-9._-]{0,62}[A-Z0-9])?$/i);

// Strict schema for the live-quote payload. Any invalid item aborts URL generation.
const UnitSchema = z.enum(['kg', 'carton', 'ton']);
const LiveItemSchema = z.object({
  label: z.string().trim().min(1).max(120),
  qty: z.number().finite().positive().max(1_000_000),
  unit: UnitSchema,
  lineTotal: z.number().finite().nonnegative().max(1e9),
});
const LiveQuoteSchema = z.object({
  count: z.number().int().nonnegative().max(200),
  subtotal: z.number().finite().nonnegative().max(1e9),
  vat: z.number().finite().nonnegative().max(1e9),
  total: z.number().finite().nonnegative().max(1e9),
  items: z.array(LiveItemSchema).min(1).max(50),
});
type LiveQuote = z.infer<typeof LiveQuoteSchema>;


const PRESETS: { label: string; text: string }[] = [
  { label: 'مطعم/مشواة', text: 'مرحباً، أحتاج عرض سعر لفحم مطاعم بكميات شهرية منتظمة. ما الأنسب لي؟' },
  { label: 'مقهى شيشة', text: 'أبحث عن فحم شيشة فاخر (كيوبس) — أحتاج توصية وسعر جملة لكميات شهرية.' },
  { label: 'تصدير/جملة', text: 'لدي طلب تصدير بكميات كبيرة (طن فأكثر). أرجو إرسال عرض سعر تنافسي وشروط الشحن.' },
  { label: 'مناسبات', text: 'أحتاج فحم لمناسبة واحدة (~50–100 كجم). ما الخيار الأفضل سعراً وجودة؟' },
];

// LiveQuote type comes from LiveQuoteSchema above — kept as single source of truth.

const MAX_WA_TEXT = 3500; // WhatsApp text cap safety margin

const fmt = (n: number) => new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 2 }).format(n);
const unitAr = (u: string) => ({ kg: 'كجم', carton: 'كرتون', ton: 'طن' } as Record<string, string>)[u] || u;

export default function Quote() {
  const [sp] = useSearchParams();
  const [live, setLive] = useState<LiveQuote | null>(null);
  const [copied, setCopied] = useState(false);

  // Validate ?product= and ?variant= against strict schemas AND known catalog data.
  const { validSlug, validSku, rejected } = useMemo(() => {
    const rawSlug = sp.get('product');
    const rawSku = sp.get('variant');
    const bad: string[] = [];

    const slugParse = rawSlug ? SlugSchema.safeParse(rawSlug) : null;
    const slug = slugParse?.success && PRICING[slugParse.data] ? slugParse.data : undefined;
    if (rawSlug && !slug) bad.push('product');

    const skuParse = rawSku ? SkuSchema.safeParse(rawSku) : null;
    const sku = skuParse?.success ? skuParse.data.toUpperCase() : undefined;
    if (rawSku && !sku) bad.push('variant');

    return { validSlug: slug, validSku: sku, rejected: bad };
  }, [sp]);

  useEffect(() => {
    if (rejected.length) {
      toast.error(`تم تجاهل باراميترات غير صالحة: ${rejected.join('، ')}`);
    }
  }, [rejected]);


  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onUpdate = (e: Event) => {
      const raw = (e as CustomEvent<unknown>).detail;
      const parsed = LiveQuoteSchema.safeParse(raw);
      if (!parsed.success) {
        // Silently drop malformed payloads — never propagate to UI/URL builders.
        setLive(null);
        return;
      }
      setLive(parsed.data);
    };
    window.addEventListener('palm:quote-update', onUpdate);
    return () => window.removeEventListener('palm:quote-update', onUpdate);
  }, []);

  const openAssistant = (prefill?: string) => {
    window.dispatchEvent(new CustomEvent('palm:open-assistant', { detail: { prefill } }));
  };

  /** Build summary strictly from a re-validated LiveQuote. Returns null when invalid. */
  const buildValidatedSummary = (): string | null => {
    if (!live) return null;
    const parsed = LiveQuoteSchema.safeParse(live);
    if (!parsed.success || parsed.data.count === 0) return null;
    const d = parsed.data;
    // Strip control chars and clamp label length on the final formatting step.
    const clean = (s: string) =>
      Array.from(s)
        .filter((ch) => {
          const code = ch.charCodeAt(0);
          return code >= 32 && code !== 127;
        })
        .join('')
        .slice(0, 120);
    const lines = d.items
      .map((i, idx) => `${idx + 1}) ${clean(i.label)} — ${i.qty} ${unitAr(i.unit)} = ${fmt(i.lineTotal)} ر.س`)
      .join('\n');
    const text = `🌴 ملخص عرض السعر — فحم النخلة\n${lines}\n— عدد البنود: ${d.count}\n— الإجمالي شامل الضريبة: ${fmt(d.total)} ر.س`;
    return text.slice(0, MAX_WA_TEXT);
  };

  const copySummary = async () => {
    const t = buildValidatedSummary();
    if (!t) return toast.error('أضف منتجاً أولاً لتوليد الملخص');
    await navigator.clipboard.writeText(t);
    setCopied(true);
    toast.success('تم نسخ ملخص السعر');
    setTimeout(() => setCopied(false), 1800);
  };

  const navigate = useNavigate();
  const sendSummaryWhatsApp = () => {
    const t = buildValidatedSummary();
    if (!t) return toast.error('أضف منتجاً أولاً لتوليد الملخص');
    if (WHATSAPP_NUMBER) {
      window.open(waLink(t), '_blank', 'noopener,noreferrer');
    } else {
      navigator.clipboard?.writeText(t).catch(() => {});
      toast.info('تم نسخ ملخص التسعيرة — يمكنك إرساله عبر نموذج التواصل');
      navigate('/contact');
    }
  };

  return (
    <>
      <SEO
        title="عرض سعر فوري | فحم النخلة — Palm Charcoal"
        description="احصل على عرض سعر فوري لأنواع الفحم الفاخر مع مساعد فحم النخلة الذكي. شامل الضريبة، التسعير الجملة، وإرسال مباشر عبر واتساب."
        path="/quote"
      />

      <div dir="rtl" className="min-h-dvh pt-24 pb-16">
        {/* Hero */}
        <section className="container max-w-6xl px-4 mb-10">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-gold/40 bg-gold/5 text-gold-ink text-xs font-semibold">
              <Sparkles className="size-3.5" /> عرض سعر فوري
            </div>
            <h1 className="text-3xl md:text-5xl font-bold font-arabic">
              احسب طلبك في دقيقة <span className="text-gold-ink">واحدة</span>
            </h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              اختر المنتجات، أدخل الكميات، واحصل على إجمالي شامل الضريبة فوراً — مع إمكانية إرساله مباشرة لفريق المبيعات عبر واتساب أو البريد.
            </p>
          </div>
        </section>

        {/* Grid: form + assistant */}
        <section className="container max-w-6xl px-4 grid lg:grid-cols-3 gap-6">
          {/* Form */}
          <div className="lg:col-span-2 glass-card rounded-2xl border border-gold/20 p-5 md:p-7">
            <div className="flex items-center gap-2 mb-5 pb-4 border-b border-gold/10">
              <FileText className="size-5 text-gold-ink" />
              <h2 className="text-lg font-bold">منشئ عرض السعر</h2>
            </div>
            {validSku ? (
              <div className="mb-3 text-xs text-muted-foreground">
                المنتج المطلوب: <span className="font-mono text-gold-ink">{validSku}</span>
              </div>
            ) : null}
            <QuoteForm initialSlug={validSlug} />

            {/* Formal request form — persists to backend for sales follow-up */}
            <div className="mt-8 pt-6 border-t border-gold/10">
              <div className="flex items-center gap-2 mb-4">
                <Send className="size-5 text-gold-ink" />
                <div>
                  <h3 className="text-base font-bold">إرسال طلب رسمي لعرض السعر</h3>
                  <p className="text-xs text-muted-foreground">
                    سيصلك رد من فريق المبيعات خلال 24 ساعة عمل مع سعر مخصص وشروط الشحن.
                  </p>
                </div>
              </div>
              <QuoteRequestForm initialProduct={validSlug} initialSku={validSku} />
            </div>
          </div>

          {/* Assistant side panel */}
          <aside className="space-y-4">
            <div className="glass-card rounded-2xl border border-gold/30 p-5 bg-gradient-to-br from-gold/10 via-transparent to-transparent">
              <div className="flex items-center gap-2.5 mb-3">
                <BrandLogo variant="badge" alt="شعار فحم النخلة" className="w-9 h-9 shrink-0" />
                <h3 className="font-bold flex items-center gap-1.5">
                  مساعد فحم النخلة
                  <Sparkles className="size-4 text-gold-ink" />
                </h3>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                مستشار ذكي يرشّح لك المنتج المناسب، يحسب الكميات، ويجهّز الطلب نيابةً عنك بأسلوب احترافي.
              </p>
              <Button onClick={() => openAssistant()} className="w-full bg-gold text-dark hover:bg-gold-hi font-semibold">
                <MessageCircle className="size-4 ms-1" /> ابدأ المحادثة الآن
              </Button>

              {/* Quick prompt suggestions */}
              <div className="mt-4">
                <div className="text-[11px] font-semibold text-muted-foreground mb-2">اقتراحات جاهزة</div>
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => openAssistant(p.text)}
                      className="text-[11px] px-2.5 py-1 rounded-full border border-gold/30 bg-background/50 hover:bg-gold/10 hover:border-gold/60 transition"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-start gap-2"><span className="text-gold-ink mt-0.5">●</span> توصية فورية حسب الاستخدام</li>
                <li className="flex items-start gap-2"><span className="text-gold-ink mt-0.5">●</span> أسعار الجملة والتدرّج الكمّي</li>
                <li className="flex items-start gap-2"><span className="text-gold-ink mt-0.5">●</span> تحويل المحادثة إلى طلب جاهز</li>
              </ul>
            </div>

            {/* Live price summary */}
            <div className="glass-card rounded-2xl border border-gold/20 p-5">
              <h3 className="font-bold flex items-center gap-2 mb-3">
                <Calculator className="size-4 text-gold-ink" /> ملخص السعر المباشر
              </h3>
              {live && live.count > 0 ? (
                <>
                  <ul className="space-y-1.5 text-xs max-h-40 overflow-auto pe-1">
                    {live.items.map((i, idx) => (
                      <li key={idx} className="flex justify-between gap-2 border-b border-border/40 pb-1">
                        <span className="truncate">{i.label} <span className="text-muted-foreground">× {i.qty} {unitAr(i.unit)}</span></span>
                        <span className="font-semibold tabular-nums">{fmt(i.lineTotal)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 space-y-1 text-xs">
                    <div className="flex justify-between"><span className="text-muted-foreground">قبل الضريبة</span><span className="tabular-nums">{fmt(live.subtotal)} ر.س</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">ضريبة 15%</span><span className="tabular-nums">{fmt(live.vat)} ر.س</span></div>
                    <div className="flex justify-between text-sm font-bold pt-1 border-t border-gold/30 mt-1">
                      <span>الإجمالي</span><span className="text-gold-ink tabular-nums">{fmt(live.total)} ر.س</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <Button onClick={copySummary} variant="outline" size="sm" className="text-xs">
                      {copied ? <Check className="size-3.5 ms-1" /> : <Copy className="size-3.5 ms-1" />}
                      {copied ? 'تم النسخ' : 'نسخ الملخص'}
                    </Button>
                    <Button onClick={sendSummaryWhatsApp} size="sm" className="text-xs bg-whatsapp hover:bg-whatsapp-hover text-white">
                      <MessageCircle className="size-3.5 ms-1" /> إرسال واتساب
                    </Button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">أضف منتجاً في النموذج لعرض ملخص الأسعار هنا قبل الإرسال.</p>
              )}
            </div>

            <div className="glass-card rounded-2xl border p-5 space-y-3">
              <h3 className="font-bold flex items-center gap-2">
                <Clock className="size-4 text-gold-ink" /> أوقات العمل والتواصل
              </h3>
              {WHATSAPP_NUMBER ? (
                <a
                  href={waLink('quote')}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/40 transition"
                >
                  <MessageCircle className="size-5 text-whatsapp" />
                  <div>
                    <div className="text-sm font-semibold">واتساب المبيعات</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{brand.footer.phone}</div>
                  </div>
                </a>
              ) : null}
              {brand.footer.phone ? (
                <a
                  href={`tel:${brand.footer.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/40 transition"
                >
                  <Phone className="size-5 text-gold-ink" />
                  <div>
                    <div className="text-sm font-semibold">اتصال مباشر</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{brand.footer.phone}</div>
                  </div>
                </a>
              ) : null}
              {brand.footer.email ? (
                <a
                  href={`mailto:${brand.footer.email}`}
                  className="flex items-center gap-3 p-3 rounded-lg border hover:bg-muted/40 transition"
                >
                  <Mail className="size-5 text-gold-ink" />
                  <div>
                    <div className="text-sm font-semibold">البريد الإلكتروني</div>
                    <div className="text-xs text-muted-foreground" dir="ltr">{brand.footer.email}</div>
                  </div>
                </a>
              ) : null}
              {!brand.footer.phone && !brand.footer.email ? (
                <p className="text-xs text-muted-foreground leading-relaxed">
                  أرسل طلبك عبر النموذج أعلاه وسيتواصل معك فريق المبيعات — يتم تحديث بيانات الاتصال المباشر قريباً.
                </p>
              ) : null}
              <p className="text-[11px] text-muted-foreground pt-2 border-t">
                ساعات العمل: السبت – الخميس · 8 صباحاً – 9 مساءً
              </p>
            </div>
          </aside>
        </section>
      </div>
    </>
  );
}
