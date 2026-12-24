import { useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Loader2,
  MessageCircle,
  PackageCheck,
  Send,
} from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { waLink } from '@/lib/brand';
import { tx } from '@/i18n/tx';

const FACILITY_TYPES = [
  { id: 'restaurant', ar: 'مطعم / مشويات', en: 'Restaurant / Grill' },
  { id: 'lounge', ar: 'مقهى / لاونج', en: 'Café / Lounge' },
  { id: 'hotel', ar: 'فندق / ضيافة', en: 'Hotel / Hospitality' },
  { id: 'distributor', ar: 'موزّع / تاجر جملة', en: 'Distributor / Wholesaler' },
] as const;

const SAMPLE_PRODUCTS = [
  { id: 'coconut', ar: 'فحم جوز الهند الفاخر (مكعبات معسل)', en: 'Premium Coconut Charcoal Cubes' },
  { id: 'bbq', ar: 'فحم شواء طبيعي طويل الاشتعال', en: 'Long-Burn Natural BBQ Charcoal' },
  { id: 'incense', ar: 'فحم النخلة للبخور والضيافة', en: 'Al-Nakhla Incense Charcoal' },
  { id: 'mixed', ar: 'باقة عينات شاملة (جميع الأصناف)', en: 'Assorted Sample Kit (All Grades)' },
] as const;

export default function WholesaleSampleSection({ isAr }: { isAr: boolean }) {
  const [facilityName, setFacilityName] = useState('');
  const [contactName, setContactName] = useState('');
  const [facilityType, setFacilityType] = useState<string>('restaurant');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [productChoice, setProductChoice] = useState<string>('coconut');
  const [monthlyVolume, setMonthlyVolume] = useState('500 كجم');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const selectedFacility =
    FACILITY_TYPES.find((f) => f.id === facilityType) ?? FACILITY_TYPES[0];
  const selectedSample =
    SAMPLE_PRODUCTS.find((p) => p.id === productChoice) ?? SAMPLE_PRODUCTS[0];

  const buildWhatsAppSampleUrl = (ref?: string) => {
    const text = isAr
      ? [
          `مرحباً فحم النخلة، أرغب بطلب عينة تجريبية مجانية للمنشآت:`,
          ref ? `• المرجع: ${ref}` : '',
          `• اسم المنشأة: ${facilityName.trim()}`,
          `• النشاط: ${selectedFacility.ar}`,
          `• المسؤول: ${contactName.trim()}`,
          `• الجوال: ${phone.trim()}`,
          `• المدينة: ${city.trim()}`,
          `• نوع العينة: ${selectedSample.ar}`,
          `• الاستهلاك الشهري المتوقع: ${monthlyVolume}`,
          notes.trim() ? `• ملاحظات: ${notes.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      : [
          `Hello Palm Charcoal, I would like to request a B2B trial sample kit:`,
          ref ? `• Ref: ${ref}` : '',
          `• Business: ${facilityName.trim()} (${selectedFacility.en})`,
          `• Contact: ${contactName.trim()} · ${phone.trim()}`,
          `• City: ${city.trim()}`,
          `• Sample: ${selectedSample.en}`,
          `• Est. Monthly Volume: ${monthlyVolume}`,
          notes.trim() ? `• Notes: ${notes.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n');

    return waLink(text);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!facilityName.trim() || !contactName.trim() || !phone.trim() || !city.trim()) {
      toast.error(isAr ? 'يرجى تعبئة جميع الحقول المطلوبة' : tx('Please complete all required fields'));
      return;
    }

    setSubmitting(true);
    const localRef = `SMP-${Date.now().toString(36).toUpperCase().slice(-6)}`;

    let saved = false;
    if (isSupabaseConfigured) {
      try {
        const { error } = await supabase.from('quote_requests').insert({
          full_name: contactName.trim(),
          company_name: facilityName.trim(),
          phone: phone.trim(),
          destination: city.trim(),
          product: `عينة تجريبية: ${selectedSample.ar}`,
          quantity: 1,
          unit: 'sample_kit',
          notes: `النشاط: ${selectedFacility.ar} | الاستهلاك الشهري: ${monthlyVolume}${notes.trim() ? ` | ${notes.trim()}` : ''}`,
          status: 'new',
        });
        saved = !error;
      } catch {
        // Proceed smoothly with WhatsApp confirmation even if backend table has stricter schema
      }
    }

    setSubmittedRef(localRef);
    setSubmitting(false);
    if (saved) {
      toast.success(isAr ? 'تم تسجيل طلب العينة' : tx('Sample request saved'));
    } else {
      toast.warning(
        isAr ? 'لم يُحفظ الطلب. أرسله عبر واتساب ليصلنا.' : tx('The request was not saved. Send it on WhatsApp so it reaches us.'),
      );
    }
  };

  return (
    <section
      id="sample-request"
      className="section bg-surface border-y border-gold/15"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Pitch Column */}
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.28em] text-gold-ink">
              <Flame className="w-4 h-4" />
              {isAr ? 'اختبر الجودة قبل التعاقد' : tx('TRY BEFORE YOU COMMIT')}
            </span>
            <h2 className={`text-3xl md:text-4xl text-foreground ${isAr ? 'font-arabic font-bold' : 'font-display'}`}>
              {isAr ? 'اطلب عينة تجريبية لمطعمك أو مقهاك' : tx('Request a Trial Sample Kit for Your Venue')}
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              {isAr
                ? 'نوفّر للمطاعم والمقاهي ولاونجات الضيافة في السعودية عينة اختبار عملية لتقييم سرعة الاشتعال، ثبات الحرارة، وانخفاض نسبة الرماد قبل اعتماد عقود التوريد.'
                : tx('We supply restaurants, cafés, and lounges across Saudi Arabia with practical trial kits to test ignition speed, heat stability, and low ash content before contract commitment.')}
            </p>
            <ul className="space-y-2.5 text-sm text-foreground/85 pt-2">
              <li className="flex items-center gap-2.5">
                <PackageCheck className="w-4 h-4 text-gold-ink shrink-0" />
                {isAr ? 'تجهيز وإرسال خلال 24–48 ساعة داخل المملكة' : tx('Prepared & dispatched within 24–48 hours across KSA')}
              </li>
              <li className="flex items-center gap-2.5">
                <PackageCheck className="w-4 h-4 text-gold-ink shrink-0" />
                {isAr ? 'مرفقة ببطاقة المواصفات الفنية ونتائج المختبر' : tx('Includes technical spec sheet & lab ash/moisture report')}
              </li>
              <li className="flex items-center gap-2.5">
                <PackageCheck className="w-4 h-4 text-gold-ink shrink-0" />
                {isAr ? 'تسعيرة جملة مخصصة حسب استهلاكك الشهري' : tx('Custom wholesale pricing tailored to your monthly volume')}
              </li>
            </ul>
          </div>

          {/* Interactive Sample Form */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl border border-gold/25 bg-background/90 p-6 sm:p-8 shadow-sm">
              {submittedRef ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-12 h-12 rounded-full bg-gold/15 text-gold-hi mx-auto flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-xl font-bold text-foreground">
                      {isAr ? 'تم استلام طلب العينة التجريبية' : tx('Sample Kit Request Received')}
                    </h3>
                    <p className="text-xs font-mono text-gold-ink" dir="ltr">
                      #{submittedRef}
                    </p>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto pt-1">
                      {isAr
                        ? 'اضغط الزر أدناه لإرسال تفاصيل العينة لفريق المبيعات على واتساب لتأكيد عنوان التوصيل فوراً.'
                        : tx('Tap below to send your sample details to our wholesale sales team on WhatsApp for immediate dispatch.')}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <a
                      href={buildWhatsAppSampleUrl(submittedRef)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-gold"
                    >
                      <MessageCircle className="w-4 h-4" />
                      {isAr ? 'تأكيد شحن العينة عبر واتساب' : tx('Confirm Sample on WhatsApp')}
                    </a>
                    <button
                      type="button"
                      onClick={() => setSubmittedRef(null)}
                      className="btn-ghost-gold"
                    >
                      {isAr ? 'طلب عينة أخرى' : tx('Submit Another Request')}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'اسم المطعم / المقهى / المنشأة *' : tx('Business / Venue Name *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={facilityName}
                        onChange={(e) => setFacilityName(e.target.value)}
                        placeholder={isAr ? 'مثال: لاونج النخيل أو مطاعم الديرة' : tx('e.g. Oasis Lounge')}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'نوع النشاط' : tx('Business Type')}
                      </label>
                      <select
                        value={facilityType}
                        onChange={(e) => setFacilityType(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      >
                        {FACILITY_TYPES.map((ft) => (
                          <option key={ft.id} value={ft.id}>
                            {isAr ? ft.ar : tx(ft.en)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'اسم المسؤول *' : tx('Contact Name *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder={isAr ? 'الاسم الكامل' : tx('Full name')}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'رقم الجوال (واتساب) *' : tx('WhatsApp Phone *')}
                      </label>
                      <input
                        type="tel"
                        dir="ltr"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="05xxxxxxxx"
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm font-mono text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'المدينة *' : tx('City *')}
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder={isAr ? 'الرياض، جدة، الدمام...' : tx('Riyadh, Jeddah...')}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'نوع الفحم المطلوب للتجربة' : tx('Preferred Charcoal Sample')}
                      </label>
                      <select
                        value={productChoice}
                        onChange={(e) => setProductChoice(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      >
                        {SAMPLE_PRODUCTS.map((sp) => (
                          <option key={sp.id} value={sp.id}>
                            {isAr ? sp.ar : tx(sp.en)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-foreground">
                        {isAr ? 'الاستهلاك الشهري التقديري' : tx('Estimated Monthly Consumption')}
                      </label>
                      <select
                        value={monthlyVolume}
                        onChange={(e) => setMonthlyVolume(e.target.value)}
                        className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                      >
                        <option value="250 - 500 كجم">250 – 500 {isAr ? 'كجم' : tx('kg')}</option>
                        <option value="500 - 2000 كجم">500 – 2,000 {isAr ? 'كجم' : tx('kg')}</option>
                        <option value="2 - 10 طن">2 – 10 {isAr ? 'طن' : tx('tons')}</option>
                        <option value="+10 طن / حاوية">10+ {isAr ? 'طن / حاوية تصدير' : tx('tons / Container')}</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">
                      {isAr ? 'ملاحظات إضافية (اختياري)' : tx('Additional Notes (Optional)')}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={isAr ? 'مقاس المكعبات المفضل أو مواعيد التوصيل المناسبة...' : tx('Preferred cube size or delivery hours...')}
                      className="w-full h-11 rounded-xl border border-border bg-surface px-3.5 text-sm text-foreground focus:border-gold focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-muted-foreground">
                      {isAr ? 'العينات مخصصة للمطاعم والمقاهي والمنشآت التجارية.' : tx('Samples are reserved for commercial venues & distributors.')}
                    </span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-gold justify-center disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {isAr ? 'جارٍ التسجيل...' : tx('Submitting...')}
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          {isAr ? 'إرسال طلب العينة التجريبية' : tx('Request Trial Sample')}
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
