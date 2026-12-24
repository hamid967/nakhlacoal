import { useTranslation } from 'react-i18next';
import { Droplets, Flame, Gem, Timer, Sprout, Microscope, Package, Ship } from 'lucide-react';
import { ZoomableImage } from '@/components/ZoomableImage';
import { HomeSection, HomeHeading } from './HomeSection';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { QUALITY_STRIP_IMAGES } from './homeImages';
import { tx } from '@/i18n/tx';

/** 3 · Specs + process + authentic visual craft strip (duplicate CharcoalFinder removed). */
export function HomeQuality() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');

  const specs = [
    { Icon: Droplets, value: BENCHMARK_SPECS.moisture.value, label: ar ? BENCHMARK_SPECS.moisture.labelAr : tx(BENCHMARK_SPECS.moisture.labelEn), ltr: true },
    { Icon: Gem, value: BENCHMARK_SPECS.carbon.value, label: ar ? BENCHMARK_SPECS.carbon.labelAr : tx(BENCHMARK_SPECS.carbon.labelEn), ltr: true },
    { Icon: Flame, value: BENCHMARK_SPECS.ash.value, label: ar ? BENCHMARK_SPECS.ash.labelAr : tx(BENCHMARK_SPECS.ash.labelEn), ltr: true },
    { Icon: Timer, value: ar ? BENCHMARK_SPECS.burn.valueAr : tx(BENCHMARK_SPECS.burn.valueEn), label: ar ? BENCHMARK_SPECS.burn.labelAr : tx(BENCHMARK_SPECS.burn.labelEn), ltr: !ar },
  ];
  const steps = [
    { Icon: Sprout, title: ar ? 'الحصاد' : tx('Harvest'), text: ar ? 'خشب ومواد خام مختارة' : tx('Selected raw material') },
    { Icon: Microscope, title: ar ? 'الفحص' : tx('Inspection'), text: ar ? 'اختبار الرطوبة والرماد لكل دفعة' : tx('Moisture & ash per batch') },
    { Icon: Package, title: ar ? 'التعبئة' : tx('Packing'), text: ar ? 'كراتين محكمة بأوزان ثابتة' : tx('Sealed cartons, fixed weights') },
    { Icon: Ship, title: ar ? 'الشحن' : tx('Shipping'), text: ar ? 'داخل المملكة وللتصدير' : tx('Domestic & export') },
  ];

  return (
    <HomeSection id="quality" labelledBy="quality-title" tone="muted">
      <HomeHeading
        id="quality-title"
        eyebrow={ar ? 'الجودة والأصل' : tx('Quality & Origin')}
        title={ar ? 'مواصفات ثابتة في كل دفعة' : tx('Consistent specs, every batch')}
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

      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4" aria-label={ar ? 'مراحل الإنتاج' : tx('Production steps')}>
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

      <ul className="mt-12 grid gap-5 md:grid-cols-3" aria-label={ar ? 'لمحات من مراحل الجودة' : tx('Quality & origin gallery')}>
        {QUALITY_STRIP_IMAGES.map((item) => {
          const title = ar ? item.titleAr : tx(item.titleEn);
          const caption = ar ? item.captionAr : tx(item.captionEn);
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
    </HomeSection>
  );
}
