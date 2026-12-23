import { useState, FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  Award,
  Box,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Send,
  ShieldCheck,
  Ship,
} from 'lucide-react';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { ScrollReveal } from '@/components/ScrollReveal';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { brand, waLink } from '@/lib/brand';

const COUNTRIES = [
  { flag: '🇸🇦', ar: 'السعودية', en: 'Saudi Arabia' },
  { flag: '🇦🇪', ar: 'الإمارات', en: 'UAE' },
  { flag: '🇰🇼', ar: 'الكويت', en: 'Kuwait' },
  { flag: '🇶🇦', ar: 'قطر', en: 'Qatar' },
  { flag: '🇧🇭', ar: 'البحرين', en: 'Bahrain' },
  { flag: '🇴🇲', ar: 'عُمان', en: 'Oman' },
  { flag: '🇪🇬', ar: 'مصر', en: 'Egypt' },
  { flag: '🇯🇴', ar: 'الأردن', en: 'Jordan' },
  { flag: '🇩🇪', ar: 'ألمانيا', en: 'Germany' },
  { flag: '🇬🇧', ar: 'بريطانيا', en: 'UK' },
  { flag: '🇫🇷', ar: 'فرنسا', en: 'France' },
  { flag: '🇪🇸', ar: 'إسبانيا', en: 'Spain' },
  { flag: '🇮🇹', ar: 'إيطاليا', en: 'Italy' },
  { flag: '🇳🇱', ar: 'هولندا', en: 'Netherlands' },
  { flag: '🇯🇵', ar: 'اليابان', en: 'Japan' },
  { flag: '🇰🇷', ar: 'كوريا الجنوبية', en: 'South Korea' },
  { flag: '🇸🇬', ar: 'سنغافورة', en: 'Singapore' },
  { flag: '🇺🇸', ar: 'أمريكا', en: 'USA' },
  { flag: '🇨🇦', ar: 'كندا', en: 'Canada' },
];

const TRADE_TERMS = [
  { icon: Package, arLabel: 'الحد الأدنى للطلب', enLabel: 'MOQ', arVal: '500 كجم', enVal: '500 KG' },
  { icon: Clock, arLabel: 'مدة التجهيز', enLabel: 'Lead time', arVal: '7–14 يوماً', enVal: '7–14 days' },
  { icon: Box, arLabel: 'التغليف OEM', enLabel: 'Packaging', arVal: 'تعبئة خاصة ✓', enVal: 'Custom OEM ✓' },
  { icon: Award, arLabel: 'الاعتمادات', enLabel: 'Certifications', arVal: 'ISO 9001 · SASO', enVal: 'ISO 9001 · SASO' },
  { icon: CreditCard, arLabel: 'الدفع', enLabel: 'Payment', arVal: 'T/T · L/C', enVal: 'T/T · L/C' },
  { icon: Ship, arLabel: 'ميناء الشحن', enLabel: 'Shipping', arVal: 'FOB جدة / CIF', enVal: 'FOB Jeddah / CIF' },
];

const EXPORT_DOCUMENTS = [
  {
    code: 'CO',
    arTitle: 'شهادة المنشأ السعودية (Certificate of Origin)',
    enTitle: 'Saudi Certificate of Origin (Chamber of Commerce)',
    arDesc: 'مصدّقة من الغرفة التجارية لتسهيل الإعفاء الجمركي بدول الخليج والاتفاقيات الثنائية.',
    enDesc: 'Attested by the Saudi Chamber of Commerce for preferential GCC & customs clearance.',
  },
  {
    code: 'MSDS / IMDG',
    arTitle: 'تقرير السلامة وعدم الاشتعال الذاتي (MSDS & SHT)',
    enTitle: 'MSDS & Self-Heating Test (IMDG Class 4.2)',
    arDesc: 'معتمد لخطوط الشحن البحري العالمية لإثبات أمان الشحنة وسلامتها في الحاويات المغلقة.',
    enDesc: 'Certified for international ocean carriers confirming non-self-heating container safety.',
  },
  {
    code: 'SGS / LAB',
    arTitle: 'تقرير تحليل المختبر (الرماد، الرطوبة، السعرات)',
    enTitle: 'Lab Quality Analysis (Ash, Moisture & Calorific)',
    arDesc: 'شهادة فحص دُفعة الإنتاج تثبت نسبة رماد أقل من 2.5% ورطوبة منخفضة وكربون ثابت عالٍ.',
    enDesc: 'Batch test report verifying <2.5% ash, low moisture, and high fixed carbon content.',
  },
  {
    code: 'ISO / SASO',
    arTitle: 'شهادات المطابقة والجودة (ISO 9001 & SASO)',
    enTitle: 'ISO 9001 & SASO Conformity Certificates',
    arDesc: 'ضمان ثبات الجودة والتصنيع وفق المواصفات القياسية السعودية والدولية.',
    enDesc: 'Consistent manufacturing compliance with Saudi SASO and ISO 9001 standards.',
  },
  {
    code: 'CI + PL',
    arTitle: 'الفاتورة التجارية وقائمة التعبئة (Invoice & Packing List)',
    enTitle: 'Commercial Invoice & Detailed Packing List',
    arDesc: 'توثيق كامل برمز النظام المنسق HS Code 4402 وأوزان الكراتين والطبالي والحاوية.',
    enDesc: 'Complete HS Code 4402 documentation with carton weights, pallets, and net/gross tonnage.',
  },
  {
    code: 'B/L + PHYTO',
    arTitle: 'بوليصة الشحن البحري وشهادة التبخير عند الطلب',
    enTitle: 'Bill of Lading & Fumigation / Phytosanitary',
    arDesc: 'إصدار بوليصة الشحن وتصديق شهادة التبخير للطبالي الخشبية (ISPM-15) لوجهات أوروبا وآسيا.',
    enDesc: 'Ocean Bill of Lading plus ISPM-15 pallet fumigation certificates for EU/Asia ports.',
  },
];

interface SubmittedExport {
  ref: string;
  savedToDb: boolean;
  waUrl: string;
  mailtoUrl: string;
}

export default function ExportPage() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  const stats = [
    { icon: MapPin, label: t('exportPage.countries'), value: '32' },
    { icon: Ship, label: t('exportPage.ports'), value: '8' },
    { icon: Box, label: t('exportPage.containers'), value: "20' / 40'" },
    { icon: Package, label: t('exportPage.packaging'), value: '12+' },
  ];

  const [form, setForm] = useState({
    fullName: '',
    company: '',
    country: '',
    port: '',
    phone: '',
    product: 'فحم جوز الهند الفاخر (مكعبات معسل)',
    containerType: '20ft (~14 Ton)',
    incoterm: 'FOB Jeddah',
    qty: '14000',
    email: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<SubmittedExport | null>(null);

  const onChange =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleContainerPreset = (preset: string) => {
    setForm((f) => ({
      ...f,
      containerType: preset,
      qty:
        preset === '20ft (~14 Ton)'
          ? '14000'
          : preset === '40ft HC (~26 Ton)'
            ? '26000'
            : f.qty || '1000',
    }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.country.trim() || !form.qty || !form.phone.trim()) {
      toast.error(isAr ? 'الرجاء تعبئة الحقول المطلوبة' : 'Please complete all required fields');
      return;
    }

    setSubmitting(true);
    let ref = `EXP-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    let savedToDb = false;

    const destinationText = [form.country.trim(), form.port.trim()].filter(Boolean).join(' — ');
    const detailsNote = [
      `الشحن: ${form.incoterm}`,
      `نوع الشحنة: ${form.containerType}`,
      form.notes.trim() ? `ملاحظات: ${form.notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    if (isSupabaseConfigured) {
      try {
        const { data, error } = await supabase
          .from('quote_requests')
          .insert({
            full_name: form.fullName.trim() || form.company.trim(),
            company_name: form.company.trim(),
            phone: form.phone.trim(),
            email: form.email.trim() || null,
            product: form.product,
            quantity: Math.max(500, Number(form.qty) || 500),
            unit: 'kg',
            destination: destinationText,
            notes: detailsNote,
            status: 'new',
          })
          .select('id')
          .single();

        if (!error && data?.id) {
          ref = `EXP-${String(data.id).slice(0, 8).toUpperCase()}`;
          savedToDb = true;
        }
      } catch {
        // Resilient fallback: keep local reference and provide instant WhatsApp/Email handoff
      }
    }

    const summaryLines = isAr
      ? [
          `مرحباً فحم النخلة — طلب تصدير دولي B2B:`,
          `• المرجع: ${ref}`,
          `• الشركة: ${form.company.trim()}`,
          `• المسؤول: ${form.fullName.trim() || '—'}`,
          `• الجوال: ${form.phone.trim()}`,
          `• الوجهة: ${destinationText}`,
          `• المنتج: ${form.product}`,
          `• الشحنة: ${form.containerType} (${form.qty} كجم)`,
          `• شروط الشحن: ${form.incoterm}`,
          form.email.trim() ? `• البريد: ${form.email.trim()}` : '',
          form.notes.trim() ? `• ملاحظات: ${form.notes.trim()}` : '',
        ]
      : [
          `Hello Palm Charcoal — B2B Export Inquiry:`,
          `• Ref: ${ref}`,
          `• Company: ${form.company.trim()}`,
          `• Contact: ${form.fullName.trim() || '—'} · ${form.phone.trim()}`,
          `• Destination: ${destinationText}`,
          `• Product: ${form.product}`,
          `• Shipment: ${form.containerType} (${form.qty} KG)`,
          `• Incoterm: ${form.incoterm}`,
          form.email.trim() ? `• Email: ${form.email.trim()}` : '',
          form.notes.trim() ? `• Notes: ${form.notes.trim()}` : '',
        ];

    const plainText = summaryLines.filter(Boolean).join('\n');
    const waUrl = waLink(plainText);
    const mailtoUrl = brand.footer.email
      ? `mailto:${brand.footer.email}?subject=${encodeURIComponent(
          `Export Inquiry ${ref} — ${form.company.trim()}`,
        )}&body=${encodeURIComponent(plainText)}`
      : '/contact';

    setSubmitted({ ref, savedToDb, waUrl, mailtoUrl });
    setSubmitting(false);
    toast.success(
      isAr
        ? 'تم حفظ طلب التصدير بنجاح — يمكنك إرساله فوراً لفريق التصدير عبر واتساب'
        : 'Export inquiry saved — tap WhatsApp below to connect directly with our export desk',
    );
  };

  return (
    <>
      <SEO
        title={isAr ? 'التصدير الدولي B2B | فحم النخلة' : 'Global Export B2B | Palm Charcoal'}
        description={
          isAr
            ? t('exportPage.subtitle')
            : 'Supplying premium Saudi charcoal worldwide — MOQ 500 KG, FOB Jeddah, ISO 9001 / SASO / MSDS certified.'
        }
        path="/export"
      />
      <PageHero
        number={7}
        eyebrow={isAr ? t('exportPage.eyebrow') : 'Global Export'}
        title={isAr ? t('exportPage.title') : 'Supplying Premium Saudi Charcoal to 20+ Countries'}
        subtitle={
          isAr
            ? t('exportPage.subtitle')
            : 'Weekly shipments, full customs clearance, OEM packaging. We ship from Jeddah to the Gulf, Europe, Asia and beyond.'
        }
      />

      {/* Topline stats */}
      <section className="section-tight" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container grid grid-cols-2 md:grid-cols-4 gap-5">
          {stats.map((s, i) => (
            <ScrollReveal key={s.label} delay={i * 80}>
              <div className="p-7 rounded-2xl bg-surface border-luxe text-center hover:border-luxe-strong transition-all duration-700">
                <s.icon className="w-7 h-7 text-gold-hi mx-auto mb-3" />
                <div className={`text-3xl text-gold-hi mb-1.5 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                  {s.value}
                </div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{s.label}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* Trade terms */}
      <section className="section-tight section-dark border-y border-gold/10" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container">
          <ScrollReveal>
            <div className="text-center mb-12">
              <span className="eyebrow mb-3">{isAr ? 'شروط التجارة الدولية' : 'Trade Terms'}</span>
              <h2 className={`text-3xl md:text-5xl mt-3 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                <span className="text-gold-metal">{isAr ? 'بيانات للمستورد' : 'B2B Importer Sheet'}</span>
              </h2>
            </div>
          </ScrollReveal>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 max-w-5xl mx-auto">
            {TRADE_TERMS.map((tt, i) => (
              <ScrollReveal key={tt.enLabel} delay={i * 60}>
                <div className="glass-card p-5 rounded-2xl text-center h-full">
                  <tt.icon className="w-5 h-5 text-gold-hi mx-auto mb-2.5" />
                  <div className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-1">
                    {isAr ? tt.arLabel : tt.enLabel}
                  </div>
                  <div className="text-sm font-bold text-gold-hi">
                    {isAr ? tt.arVal : tt.enVal}
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Certified Export Documents Checklist */}
      <section className="section" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container max-w-5xl">
          <ScrollReveal>
            <div className="text-center mb-12 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.24em] text-gold-ink">
                <ShieldCheck className="w-4 h-4" />
                {isAr ? 'مستندات التخليص والشحن البحري' : 'EXPORT COMPLIANCE PACK'}
              </span>
              <h2 className={`text-3xl md:text-5xl ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                {isAr ? 'قائمة مستندات التصدير المعتمدة' : 'Certified Export Documents Included'}
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
                {isAr
                  ? 'نجهّز مع كل شحنة تصدير ملفاً جمركياً وبحرياً متكاملاً لضمان سرعة التخليص في ميناء الوصول دون تأخير.'
                  : 'Every export shipment includes a complete customs and maritime compliance dossier for smooth clearance at destination ports.'}
              </p>
            </div>
          </ScrollReveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {EXPORT_DOCUMENTS.map((doc, idx) => (
              <ScrollReveal key={doc.code} delay={idx * 50}>
                <div className="h-full rounded-2xl border border-gold/20 bg-surface p-6 flex flex-col gap-3 hover:border-gold/55 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-gold/15 text-gold-hi">
                      <FileCheck2 className="w-3.5 h-3.5" />
                      {doc.code}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-emerald dark:text-gold-hi font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isAr ? 'متوفر مع الشحنة' : 'Included'}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-foreground leading-snug">
                    {isAr ? doc.arTitle : doc.enTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {isAr ? doc.arDesc : doc.enDesc}
                  </p>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Countries */}
      <section className="section bg-surface border-y border-gold/10" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container">
          <ScrollReveal>
            <h2 className={`text-3xl md:text-5xl text-center mb-12 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
              {isAr ? 'الدول التي نُصدّر إليها' : 'Countries We Export To'}
            </h2>
          </ScrollReveal>
          <div className="flex flex-wrap gap-2.5 justify-center max-w-4xl mx-auto">
            {COUNTRIES.map((c, i) => (
              <ScrollReveal key={c.en} delay={i * 15}>
                <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full border-luxe text-sm text-foreground/75 hover:border-luxe-strong hover:text-gold-hi transition-all duration-500">
                  <span className="text-base leading-none">{c.flag}</span> {isAr ? c.ar : c.en}
                </span>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      {/* Saved B2B Export Inquiry Form */}
      <section id="export-inquiry" className="section" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="container max-w-3xl">
          <ScrollReveal>
            <div className="text-center mb-10">
              <span className="eyebrow mb-3">{isAr ? 'طلب عرض سعر دولي' : 'B2B Export Inquiry'}</span>
              <h2 className={`text-3xl md:text-5xl mt-3 ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
                <span className="text-gold-metal">{isAr ? 'احصل على عرض سعر تصدير' : 'Request an Export Quote'}</span>
              </h2>
              <p className="mt-4 text-sm text-muted-foreground">
                {isAr
                  ? 'يُحفظ طلبك مباشرة في نظام عروض الأسعار ويجهّز رسالة واتساب فورية لفريق التصدير.'
                  : 'Your inquiry is saved directly in our quote desk with instant WhatsApp dispatch to our export team.'}
              </p>
            </div>
          </ScrollReveal>

          {submitted ? (
            <div className="rounded-3xl bg-surface border border-gold/40 p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-gold/15 text-gold-hi mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-2xl font-bold text-foreground">
                  {isAr ? 'تم تسجيل طلب التصدير بنجاح' : 'Export Inquiry Registered'}
                </h3>
                <p className="font-mono text-sm text-gold-ink" dir="ltr">
                  #{submitted.ref}
                </p>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  {submitted.savedToDb
                    ? isAr
                      ? 'تم حفظ طلبك في لوحة إدارة عروض الأسعار. أرسله الآن عبر واتساب لتسريع التسعير وجدولة الحاوية.'
                      : 'Saved in our export quote desk. Tap WhatsApp below to expedite pricing and container scheduling.'
                    : isAr
                      ? 'ملخص طلب التصدير جاهز — أرسله الآن مباشرة عبر واتساب أو البريد الإلكتروني.'
                      : 'Your export inquiry summary is ready — send it directly via WhatsApp or email below.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <a
                  href={submitted.waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold"
                >
                  <MessageCircle className="w-4 h-4" />
                  {isAr ? 'إرسال الطلب عبر واتساب' : 'Send via WhatsApp'}
                </a>
                <a href={submitted.mailtoUrl} className="btn-ghost-gold">
                  <Mail className="w-4 h-4" />
                  {isAr ? 'إرسال بالبريد الإلكتروني' : 'Send via Email'}
                </a>
                <button
                  type="button"
                  onClick={() => setSubmitted(null)}
                  className="btn-ghost-gold"
                >
                  {isAr ? 'تقديم طلب آخر' : 'New Inquiry'}
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={submit}
              className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6 md:p-8 rounded-3xl bg-surface border-luxe"
            >
              <Field label={isAr ? 'اسم الشركة *' : 'Company name *'}>
                <input
                  required
                  value={form.company}
                  onChange={onChange('company')}
                  placeholder={isAr ? 'اسم شركة الاستيراد' : 'Importer company name'}
                  className="lux-input"
                />
              </Field>
              <Field label={isAr ? 'اسم المسؤول *' : 'Contact person *'}>
                <input
                  required
                  value={form.fullName}
                  onChange={onChange('fullName')}
                  placeholder={isAr ? 'الاسم الكامل' : 'Full name'}
                  className="lux-input"
                />
              </Field>
              <Field label={isAr ? 'رقم الجوال / واتساب *' : 'Phone / WhatsApp *'}>
                <input
                  required
                  type="tel"
                  dir="ltr"
                  value={form.phone}
                  onChange={onChange('phone')}
                  placeholder="+966 / +971 / +49 ..."
                  className="lux-input font-mono"
                />
              </Field>
              <Field label={isAr ? 'البريد الإلكتروني الرسمي' : 'Business email'}>
                <input
                  type="email"
                  dir="ltr"
                  value={form.email}
                  onChange={onChange('email')}
                  placeholder="buyer@company.com"
                  className="lux-input"
                />
              </Field>
              <Field label={isAr ? 'الدولة *' : 'Destination Country *'}>
                <input
                  required
                  value={form.country}
                  onChange={onChange('country')}
                  placeholder={isAr ? 'مثال: الإمارات، ألمانيا، الكويت...' : 'e.g. UAE, Germany, UK'}
                  className="lux-input"
                />
              </Field>
              <Field label={isAr ? 'ميناء الوصول (اختياري)' : 'Destination Port (optional)'}>
                <input
                  value={form.port}
                  onChange={onChange('port')}
                  placeholder={isAr ? 'مثال: جبل علي، هامبورغ، الشويخ' : 'e.g. Jebel Ali, Hamburg'}
                  className="lux-input"
                />
              </Field>
              <Field label={isAr ? 'نوع المنتج *' : 'Product *'}>
                <select value={form.product} onChange={onChange('product')} className="lux-input">
                  <option value="فحم جوز الهند الفاخر (مكعبات معسل)">
                    {isAr ? 'فحم جوز الهند الفاخر (مكعبات معسل)' : 'Hookah Charcoal — Coconut Cubes'}
                  </option>
                  <option value="فحم النخلة للبخور سريع الاشتعال">
                    {isAr ? 'فحم النخلة للبخور سريع الاشتعال' : 'Incense Charcoal — Quick-Light'}
                  </option>
                  <option value="فحم شواء طبيعي للمطاعم">
                    {isAr ? 'فحم شواء طبيعي للمطاعم' : 'Natural BBQ Charcoal'}
                  </option>
                  <option value="فحم مضغوط سداسي">
                    {isAr ? 'فحم مضغوط سداسي' : 'Hexagonal Compressed Charcoal'}
                  </option>
                  <option value="حاوية متنوعة / تغليف OEM">
                    {isAr ? 'حاوية متنوعة / تغليف OEM' : 'Mixed Container / Custom OEM'}
                  </option>
                </select>
              </Field>
              <Field label={isAr ? 'حجم الشحنة / الحاوية' : 'Shipment / Container'}>
                <select
                  value={form.containerType}
                  onChange={(e) => handleContainerPreset(e.target.value)}
                  className="lux-input"
                >
                  <option value="20ft (~14 Ton)">
                    {isAr ? 'حاوية 20 قدم (~14 طن)' : '20ft Container (~14 Ton)'}
                  </option>
                  <option value="40ft HC (~26 Ton)">
                    {isAr ? 'حاوية 40 قدم (~26 طن)' : '40ft HC Container (~26 Ton)'}
                  </option>
                  <option value="LCL / Custom KG">
                    {isAr ? 'شحن جزئي / كمية مخصصة' : 'LCL / Custom Quantity'}
                  </option>
                </select>
              </Field>
              <Field label={isAr ? 'الكمية التقديرية (كجم) *' : 'Quantity (KG) *'}>
                <input
                  required
                  type="number"
                  min={500}
                  value={form.qty}
                  onChange={onChange('qty')}
                  className="lux-input font-mono"
                />
              </Field>
              <Field label={isAr ? 'شروط الشحن (Incoterm)' : 'Incoterm'}>
                <select value={form.incoterm} onChange={onChange('incoterm')} className="lux-input">
                  <option value="FOB Jeddah">FOB Jeddah (جدة)</option>
                  <option value="CIF Destination">CIF (واصل ميناء الوجهة)</option>
                  <option value="EXW Warehouse">EXW (تسليم المستودع)</option>
                </select>
              </Field>
              <Field label={isAr ? 'ملاحظات التعبئة والمستندات' : 'Packaging & Document Notes'} className="md:col-span-2">
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={onChange('notes')}
                  placeholder={
                    isAr
                      ? 'اذكر متطلبات التغليف OEM أو المستندات الخاصة ببلدك...'
                      : 'Specify OEM branding requirements or country-specific documents...'
                  }
                  className="lux-input resize-none"
                />
              </Field>
              <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2">
                <p className="text-[11px] text-muted-foreground inline-flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  {isAr
                    ? 'يُحفظ الطلب في نظامنا مع تجهيز رابط واتساب فوري.'
                    : 'Saved directly to our export desk with instant WhatsApp link.'}
                </p>
                <button type="submit" disabled={submitting} className="btn-gold disabled:opacity-50">
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {isAr ? 'جارٍ الحفظ...' : 'Saving...'}
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      {isAr ? 'حفظ وإرسال طلب التصدير' : 'Save & Send Export Inquiry'}
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          <div className="text-center mt-10 space-y-3">
            <Link to="/export/guide" className="block text-xs uppercase tracking-[0.22em] text-gold-hi hover:text-gold transition">
              {isAr ? 'دليل التصدير الكامل (Incoterms · Packaging · HS) →' : 'Full Export Protocol (Incoterms · Packaging · HS) →'}
            </Link>
            <Link to="/contact" className="block text-xs uppercase tracking-[0.22em] text-muted-foreground hover:text-gold-hi transition">
              {isAr ? 'أو تواصل معنا مباشرة →' : 'Or contact us directly →'}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Field({
  label,
  children,
  className = '',
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[11px] uppercase tracking-[0.18em] text-muted-foreground mb-1.5">
        {label}
      </span>
      {children}
    </label>
  );
}
