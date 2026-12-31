import { useTranslation } from 'react-i18next';
import { Droplets, Flame, Gem, Timer, Sprout, Microscope, Package, Ship } from 'lucide-react';
import { ZoomableImage } from '@/components/ZoomableImage';
import { HomeSection, HomeHeading } from './HomeSection';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { getVerifiedFacts } from '@/data/verifiedFacts';
import { QUALITY_STRIP_IMAGES } from './homeImages';

/** 3 · Specs + process + authentic visual craft strip + counted verified facts. */
export function HomeQuality() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const verifiedFacts = getVerifiedFacts();

  const specs = [
    { Icon: Droplets, value: BENCHMARK_SPECS.moisture.value, label: ar ? BENCHMARK_SPECS.moisture.labelAr : BENCHMARK_SPECS.moisture.labelEn, ltr: true },
    { Icon: Gem, value: BENCHMARK_SPECS.carbon.value, label: ar ? BENCHMARK_SPECS.carbon.labelAr : BENCHMARK_SPECS.carbon.labelEn, ltr: true },
    { Icon: Flame, value: BENCHMARK_SPECS.ash.value, label: ar ? BENCHMARK_SPECS.ash.labelAr : BENCHMARK_SPECS.ash.labelEn, ltr: true },
    { Icon: Timer, value: ar ? BENCHMARK_SPECS.burn.valueAr : BENCHMARK_SPECS.burn.valueEn, label: ar ? BENCHMARK_SPECS.burn.labelAr : BENCHMARK_SPECS.burn.labelEn, ltr: !ar },
  ];
  const steps = [
    { Icon: Sprout, title: ar ? 'الحصاد' : 'Harvest', text: ar ? 'خشب ومواد خام مختارة' : 'Selected raw material' },
    { Icon: Microscope, title: ar ? 'الفحص' : 'Inspection', text: ar ? 'اختبار الرطوبة والرماد لكل دفعة' : 'Moisture & ash per batch' },
    { Icon: Package, title: ar ? 'التعبئة' : 'Packing', text: ar ? 'كراتين محكمة بأوزان ثابتة' : 'Sealed cartons, fixed weights' },
    { Icon: Ship, title: ar ? 'الشحن' : 'Shipping', text: ar ? 'داخل المملكة وللتصدير' : 'Domestic & export' },
  ];

  return (
    <HomeSection id="quality" labelledBy="quality-title" tone="muted">
      <HomeHeading
        id="quality-title"
        eyebrow={ar ? 'الجودة والأصل' : 'Quality & Origin'}
        title={ar ? 'مواصفات ثابتة في كل دفعة' : 'Consistent specs, every batch'}
      />

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {specs.map(({ Icon, value, label, ltr }) => (
          <div key={label} className="flex flex-col items-center rounded-brand-lg border border-border bg-surface p-5 text-center">
            <Icon className="h-6 w-6 text-gold-ink" aria-hidden />
            <dt className="order-last mt-1 text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-3 text-2xl font-bold tabular-nums lg:text-3xl" dir={ltr ? 'ltr' : 'rtl'}>{value}</dd>
          </div>
        ))}
      </dl>

      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label={ar ? 'مراحل الإنتاج' : 'Production steps'}>
        {steps.map(({ Icon, title, text }, i) => (
          <li key={title} className="relative flex items-start gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-gold/50 bg-surface text-gold-ink">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="text-xs font-semibold text-muted-foreground tabular-nums">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="!font-body text-base font-bold !leading-snug">{title}</h3>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>

      <ul className="mt-12 grid gap-5 md:grid-cols-3" aria-label={ar ? 'لمحات من مراحل الجودة' : 'Quality & origin gallery'}>
        {QUALITY_STRIP_IMAGES.map((item) => {
          const title = ar ? item.titleAr : item.titleEn;
          const caption = ar ? item.captionAr : item.captionEn;
          return (
            <li
              key={title}
              className="group overflow-hidden rounded-brand-lg border border-border bg-surface shadow-soft transition hover:border-gold/45"
            >
              <ZoomableImage
                src={item.image.src}
                alt={title}
                caption={title}
                isAr={ar}
                className="aspect-[16/10] w-full bg-surface-2"
                imgClassName="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="p-4">
                <h3 className="!font-body text-base font-bold !leading-snug text-foreground">{title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{caption}</p>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Counted, verified facts strip (editorial transparency) */}
      <div
        className="mt-14 border-t border-b border-border/80 py-8"
        aria-labelledby="verified-facts-title"
        data-testid="verified-facts-strip"
      >
        <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
          <h3
            id="verified-facts-title"
            className="!font-body text-sm font-bold text-foreground"
          >
            {ar ? 'أرقام موثّقة ومعدودة' : 'Counted, verified facts'}
          </h3>
          <p className="text-xs text-muted-foreground">
            {ar
              ? 'مستخرجة مباشرة من سجل العلامات والمواصفات المخبرية المعتمدة — وليست تقديرات.'
              : 'Pulled directly from our live SAIP registry and lab benchmark specs — not estimates.'}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
          {verifiedFacts.map((fact) => (
            <div key={fact.id} className="flex flex-col items-start text-start">
              <dd className="font-display text-3xl font-bold text-gold-ink tabular-nums leading-none">
                <bdi
                  dir={fact.ltr ? 'ltr' : undefined}
                  className="inline-block whitespace-nowrap"
                >
                  {fact.value}
                </bdi>
              </dd>
              <dt className="mt-2.5 text-xs font-semibold text-foreground leading-snug">
                {ar ? fact.labelAr : fact.labelEn}
              </dt>
              <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                {ar ? fact.noteAr : fact.noteEn}
              </p>
            </div>
          ))}
        </dl>
      </div>
    </HomeSection>
  );
}
