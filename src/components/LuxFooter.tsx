import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Mail, MapPin, Phone, Send, Check, Loader2, MessageCircle } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { brand } from '@/lib/brand';
import { supabase } from '@/integrations/supabase/client';
import { tx } from '@/i18n/tx';

/**
 * LuxFooter — Palm Charcoal identity (Coal ground · Palm-Gold accents).
 * Four link columns (no link repeated), newsletter, contact block and legal strip.
 * Gold text uses `text-gold-ink`: plain gold fails contrast on the light ground.
 */
export function LuxFooter() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const year = new Date().getFullYear();

  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'err'>('idle');

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
      setState('err');
      return;
    }
    setState('loading');
    const { error } = await supabase.from('newsletter_subscribers').insert({
      email: clean,
      locale: isAr ? 'ar' : 'en',
      source: 'footer',
    });
    if (error && !/duplicate|unique/i.test(error.message)) {
      setState('err');
      return;
    }
    setState('ok');
    setEmail('');
  }

  return (
    <footer
      className="relative bg-dark text-dark-foreground pt-20 pb-24 md:pb-10 overflow-hidden"
      role="contentinfo"
    >
      <div
        aria-hidden
        className="absolute inset-x-0 -top-24 h-56 pointer-events-none"
        style={{ background: 'var(--gradient-ember)', opacity: 0.35 }}
      />

      <div className="container relative grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-10">
        {/* Brand + Newsletter */}
        <div className="lg:col-span-5" dir={isAr ? 'rtl' : 'ltr'}>
          <Link to="/" className="inline-flex items-center gap-3.5 mb-6" aria-label="Palm Charcoal">
            <BrandLogo variant="badge" width={56} height={56} alt="" className="h-14 w-14" />
            <span className="font-display font-bold text-dark-foreground text-3xl leading-none">
              {isAr ? 'فحم النخلة' : tx('Palm Charcoal')}
            </span>
          </Link>
          <p className="text-dark-foreground/75 max-w-md leading-relaxed text-[15px]">
            {isAr
              ? 'فحم معسل وبخور وشواء فاخر من سوق الفحم في جدة البلد — للبيوت والمقاهي والجملة والتصدير.'
              : tx("Premium hookah, incense and BBQ charcoal from Jeddah's historic Charcoal Souq — for homes, lounges, wholesale and export.")}
          </p>

          <form onSubmit={subscribe} className="mt-8 max-w-md" noValidate>
            <label htmlFor="footer-email" className="block text-[13px] font-semibold uppercase tracking-[0.2em] text-gold-ink mb-3">
              {isAr ? 'النشرة البريدية' : tx('Newsletter')}
            </label>
            <div className="flex gap-2">
              <input
                id="footer-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (state === 'err') setState('idle');
                }}
                placeholder="name@example.com"
                className="flex-1 min-w-0 h-12 px-4 bg-transparent border border-gold/40 text-dark-foreground text-sm placeholder:text-dark-muted focus:outline-none focus:border-gold focus:ring-2 focus:ring-gold/30"
                dir="ltr"
                aria-invalid={state === 'err'}
              />
              <button
                type="submit"
                disabled={state === 'loading'}
                className="btn-gold !min-h-12 !px-5 !py-0 h-12 disabled:opacity-60"
                aria-label={isAr ? 'اشترك' : tx('Subscribe')}
              >
                {state === 'loading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : state === 'ok' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {state === 'ok' ? (isAr ? 'تم' : tx('Done')) : t('footer.subscribe')}
                </span>
              </button>
            </div>
            {state === 'err' ? (
              <p role="alert" className="mt-2 text-xs text-ember-hi">
                {isAr ? 'أدخل بريداً صحيحاً' : tx('Please enter a valid email')}
              </p>
            ) : null}
          </form>
        </div>

        {/* Link columns */}
        <div className="lg:col-span-7 grid grid-cols-2 md:grid-cols-4 gap-10" dir={isAr ? 'rtl' : 'ltr'}>
          <FooterCol title={isAr ? 'الشركة' : tx('Company')}>
            <FooterLink to="/about">{isAr ? 'عن فحم النخلة' : tx('About')}</FooterLink>
            <FooterLink to="/quality">{isAr ? 'الجودة' : tx('Quality Lab')}</FooterLink>
            <FooterLink to="/trademarks">{isAr ? 'علاماتنا' : tx('Trademarks')}</FooterLink>
          </FooterCol>

          <FooterCol title={isAr ? 'المنتجات' : tx('Products')}>
            <FooterLink to="/products">{isAr ? 'كل المنتجات' : tx('All Products')}</FooterLink>
            <FooterLink to="/wholesale">{isAr ? 'الجملة' : tx('Wholesale')}</FooterLink>
            <FooterLink to="/export">{isAr ? 'التصدير' : tx('Export')}</FooterLink>
            <FooterLink to="/catalog">{isAr ? 'الكتالوج PDF' : tx('Catalog PDF')}</FooterLink>
            <FooterLink to="/quote">{isAr ? 'طلب عرض سعر' : tx('Request a Quote')}</FooterLink>
          </FooterCol>

          <FooterCol title={isAr ? 'المعرفة' : tx('Knowledge')}>
            <FooterLink to="/articles">{isAr ? 'المدوّنة' : tx('The Journal')}</FooterLink>
            <FooterLink to="/uses">{isAr ? 'الاستخدامات' : tx('Uses')}</FooterLink>
            <FooterLink to="/faq">{isAr ? 'الأسئلة الشائعة' : tx('FAQ')}</FooterLink>
          </FooterCol>

          <FooterCol title={isAr ? 'الدعم' : tx('Support')}>
            <FooterLink to="/contact">{isAr ? 'تواصل معنا' : tx('Contact')}</FooterLink>
            <FooterLink to="/quote/track">{isAr ? 'تتبع عرض السعر' : tx('Track a Quote')}</FooterLink>
            <FooterLink to="/portal/login">{isAr ? 'دخول العملاء' : tx('Customer Login')}</FooterLink>
          </FooterCol>
        </div>
      </div>

      {/* Contact strip */}
      <div className="container relative mt-14 pt-8 border-t border-gold/15">
        <div
          className={`grid grid-cols-1 ${brand.footer.phone || brand.footer.email ? 'md:grid-cols-3' : 'md:grid-cols-1'} gap-6 text-sm`}
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <ContactBit icon={MapPin} label={isAr ? 'العنوان' : tx('Address')}>
            {isAr
              ? 'سوق الفحم، البلد، جدة — المملكة العربية السعودية'
              : tx('Charcoal Souq, Al-Balad, Jeddah — Saudi Arabia')}
          </ContactBit>
          {brand.footer.phone ? (
            <ContactBit icon={Phone} label={isAr ? 'الهاتف' : tx('Phone')}>
              <a
                href={`tel:${brand.footer.phone.replace(/\s/g, '')}`}
                className="hover:text-gold-ink transition-colors"
              >
                <bdi dir="ltr">{brand.footer.phone}</bdi>
              </a>
            </ContactBit>
          ) : null}
          {brand.footer.email ? (
            <ContactBit icon={Mail} label={isAr ? 'البريد' : tx('Email')}>
              <a
                href={`mailto:${brand.footer.email}`}
                className="hover:text-gold-ink transition-colors"
              >
                <bdi dir="ltr">{brand.footer.email}</bdi>
              </a>
            </ContactBit>
          ) : null}
        </div>
      </div>

      {/* Legal / bottom bar — seller identity per the Saudi e-commerce law */}
      <div className="container relative mt-10 pt-6 border-t border-gold/10 flex flex-col lg:flex-row items-center justify-between gap-5" dir={isAr ? 'rtl' : 'ltr'}>
        <p className="text-[13px] leading-relaxed text-dark-muted text-center lg:text-start">
          © {year} {isAr ? brand.legal.nameAr : `${brand.legal.nameEn} (${brand.legal.nameAr})`} — {t('footer.rights')}
          <span className="mx-2 text-gold/40" aria-hidden>·</span>
          {isAr ? 'السجل التجاري' : tx('CR')} <bdi dir="ltr" className="tabular-nums">{brand.legal.cr}</bdi>
          <span className="mx-2 text-gold/40" aria-hidden>·</span>
          {isAr ? 'الرقم الضريبي' : tx('VAT')} <bdi dir="ltr" className="tabular-nums">{brand.legal.vat}</bdi>
        </p>

        {(brand.footer.whatsapp || brand.footer.email) ? (
          <div className="flex items-center gap-1 text-dark-muted">
            {brand.footer.whatsapp ? (
              <a
                href={brand.footer.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isAr ? 'واتساب' : tx('WhatsApp')}
                className="grid h-11 w-11 place-items-center hover:text-gold-ink transition-colors"
              >
                <MessageCircle className="w-[18px] h-[18px]" />
              </a>
            ) : null}
            {brand.footer.email ? (
              <a
                href={`mailto:${brand.footer.email}`}
                aria-label={isAr ? 'البريد الإلكتروني' : tx('Email')}
                className="grid h-11 w-11 place-items-center hover:text-gold-ink transition-colors"
              >
                <Mail className="w-[18px] h-[18px]" />
              </a>
            ) : null}
          </div>
        ) : null}

        <nav aria-label={isAr ? 'السياسات' : tx('Policies')} className="flex flex-wrap items-center justify-center text-[13px] text-dark-muted">
          {[
            ['/privacy', isAr ? 'الخصوصية' : tx('Privacy')],
            ['/terms', isAr ? 'الشروط' : tx('Terms')],
            ['/refund-policy', isAr ? 'الاسترجاع' : tx('Refunds')],
            ['/shipping-policy', isAr ? 'الشحن' : tx('Shipping')],
          ].map(([to, label]) => (
            <Link key={to} to={to} className="inline-flex min-h-11 items-center px-3 hover:text-gold-ink transition-colors">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}

function FooterCol({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h2 className="!font-body !text-[13px] !leading-normal font-semibold uppercase tracking-[0.2em] text-gold-ink mb-3">
        {title}
      </h2>
      <ul>{children}</ul>
    </div>
  );
}

function FooterLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <li>
      <Link
        to={to}
        className="inline-flex min-h-11 items-center text-[15px] text-dark-foreground/80 hover:text-gold-ink transition-colors"
      >
        {children}
      </Link>
    </li>
  );
}

function ContactBit({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 grid place-items-center w-9 h-9 rounded-full border border-gold/30 text-gold-ink shrink-0">
        <Icon className="w-3.5 h-3.5" />
      </span>
      <div>
        <div className="text-[13px] font-semibold uppercase tracking-[0.2em] text-gold-ink mb-1">
          {label}
        </div>
        <div className="text-sm text-dark-foreground/85 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}
