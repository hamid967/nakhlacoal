import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Box, Truck, ShieldCheck, BadgePercent, Headset } from 'lucide-react';
import { HomeImg } from './HomeImg';
import { HERO_IMAGE } from './homeImages';

/**
 * 1 · Hero — text first, image second. The image is a bounded 4:5 panel
 * (16:10 on phones), never full-bleed, so it can't overpower the headline.
 * Two separate paths: B2C → #shop, B2B → #trade.
 */
export function HomeHero() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const trust = ar
    ? [[Truck, 'توصيل لجميع مدن المملكة'], [ShieldCheck, 'فحص مخبري لكل دفعة'], [BadgePercent, 'أسعار جملة وتصدير'], [Headset, 'دعم عبر واتساب']] as const
    : [[Truck, 'Delivery across KSA'], [ShieldCheck, 'Lab-tested batches'], [BadgePercent, 'Wholesale & export pricing'], [Headset, 'WhatsApp support']] as const;

  return (
    <section aria-labelledby="home-hero-title" className="bg-background !pb-12 !pt-10 lg:!pb-16 lg:!pt-14">
      <div className="mx-auto grid w-full max-w-content items-start gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        {/* Top-aligned on purpose: centring against the fixed-height image made
            the whole block jump when the web font swapped in (CLS). */}
        <div className="lg:col-span-6 lg:pt-12">
          <p className="eyebrow">{ar ? 'من سوق الفحم في جدة' : "From Jeddah's Charcoal Souq"}</p>
          <h1 id="home-hero-title" className="mt-3">
            {ar ? 'فحم النخلة — جمرة تليق بمجلسك' : 'Palm Charcoal — an ember worthy of your majlis'}
          </h1>
          <p className="lead mt-5">
            {ar
              ? 'فحم المعسل والبخور والشواء وجوز الهند بمواصفات ثابتة: رطوبة أقل من 8%، ورماد أقل من 3%، واحتراق يدوم 4–5 ساعات.'
              : 'Hookah, incense, BBQ and coconut charcoal with consistent specs: under 8% moisture, under 3% ash, and a 4–5 hour burn.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/products/al-nakhla-coal" className="btn-gold">
              {ar ? 'فحم النخلة للبخور' : 'Al Nakhla Incense Coal'}
            </Link>
            <a href="#trademarks" className="btn-ghost-gold">
              {ar ? 'العلامات المسجلة' : 'Registered Trademarks'}
              <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
            </a>
            <Link to="/showroom" className="btn-ghost-gold">
              <Box className="h-4 w-4" aria-hidden />
              {ar ? 'المعرض ثلاثي الأبعاد' : '3D Showroom'}
            </Link>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">
            {ar ? 'للأفراد: اطلب مباشرة من المتجر. للمطاعم والموزعين والمستوردين: ' : 'Retail buyers order from the shop. Restaurants, distributors and importers: '}
            <Link to="/quote" className="font-semibold text-gold-ink underline underline-offset-4">
              {ar ? 'اطلب عينة أو عرض سعر' : 'request a sample or quote'}
            </Link>
          </p>
        </div>

        <div className="lg:col-span-6">
          <HomeImg
            image={HERO_IMAGE}
            alt={ar ? 'عبوة فحم النخلة للبخور سريع الاشتعال بجانب مبخرة نحاسية وأقراص الفحم' : 'Al Nakhla quick-light incense charcoal pack beside brass burner and charcoal discs'}
            sizes="(min-width: 1280px) 600px, (min-width: 1024px) 48vw, 100vw"
            className="aspect-square rounded-brand-lg border border-border/60 shadow-luxe lg:max-h-[540px] lg:w-full"
            imgClassName="object-center"
            priority
          />
        </div>
      </div>

      <ul className="mx-auto mt-12 grid w-full max-w-content grid-cols-2 gap-4 px-4 sm:px-6 lg:grid-cols-4 lg:px-8" aria-label={ar ? 'مزايا الشراء' : 'Why buy from us'}>
        {trust.map(([Icon, text]) => (
          <li key={text} className="flex items-center gap-3 rounded-brand-md border border-border bg-surface p-3 text-sm font-medium">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-gold-hi">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
