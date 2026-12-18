import { Link } from 'react-router-dom';
import { ArrowUpRight, Building2, Ship } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GoldCTA, GhostCTA, SectionHeader } from './primitives';

/**
 * Trade band — wholesale + export, with the closing CTA.
 * Replaces the generic "begin the luxury ritual" block and the repeated value strip.
 */
export function FeatureCtaSection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  const cards = [
    {
      Icon: Building2,
      to: '/wholesale',
      title: isAr ? 'الجملة' : 'Wholesale',
      body: isAr
        ? 'للمقاهي والمطاعم والموزعين: أسعار متدرجة، فاتورة ضريبية، واستلام من مستودع جدة.'
        : 'For lounges, restaurants and distributors: tiered pricing, VAT invoices, Jeddah warehouse pickup.',
      cta: isAr ? 'افتح حساب جملة' : 'Open a trade account',
    },
    {
      Icon: Ship,
      to: '/export',
      title: isAr ? 'التصدير' : 'Export',
      body: isAr
        ? 'للمستوردين في الخليج والعالم: تعبئة بعلامتك، شهادة منشأ، وشحن من ميناء جدة الإسلامي.'
        : 'For importers across the GCC and beyond: private label, certificate of origin, shipping from Jeddah Islamic Port.',
      cta: isAr ? 'اطلب عرض تصدير' : 'Request an export offer',
    },
  ];

  return (
    <section className="relative overflow-hidden bg-dark text-dark-foreground">
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ background: 'radial-gradient(60% 70% at 50% 110%, hsl(var(--ember) / 0.22), transparent 65%)' }}
      />
      <div className="relative container" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="max-w-2xl">
          <SectionHeader eyebrow={isAr ? 'الجملة والتصدير' : 'Trade & Export'} size="md">
            {isAr ? (
              <>من مستودعنا إلى رفوفك<br /><span className="text-gold-ink">وإلى موانئ العالم</span></>
            ) : (
              <>From our warehouse to your shelves<br /><span className="italic text-gold-ink">and the world&apos;s ports</span></>
            )}
          </SectionHeader>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
          {cards.map(({ Icon, to, title, body, cta }) => (
            <Link
              key={to}
              to={to}
              className="group relative flex flex-col justify-between gap-10 border border-gold/25 bg-dark-2/80 p-8 transition-colors duration-300 hover:border-gold lg:p-10"
            >
              <div className="space-y-4">
                <Icon aria-hidden className="h-8 w-8 text-gold" strokeWidth={1.25} />
                <h3 className="text-3xl text-dark-foreground">{title}</h3>
                <p className="max-w-md text-[15px] leading-relaxed text-dark-muted">{body}</p>
              </div>
              <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-gold group-hover:text-gold-hi">
                {cta} <ArrowUpRight aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
              </span>
            </Link>
          ))}
        </div>

        <div className="mt-16 flex flex-col items-center gap-6 border-t border-gold/15 pt-14 text-center">
          <p className="font-display text-3xl font-semibold text-dark-foreground lg:text-4xl">
            {isAr ? 'ابدأ بعيّنة.. واحكم بنفسك' : 'Start with a sample. Judge for yourself.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <GoldCTA to="/quote">{isAr ? 'اطلب عرض سعر' : 'Request a quote'}</GoldCTA>
            <GhostCTA to="/contact">{isAr ? 'تواصل معنا' : 'Contact us'}</GhostCTA>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FeatureCtaSection;
