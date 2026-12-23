import { useTranslation } from 'react-i18next';
import { Droplets, Flame, Gem, Timer, Sprout, Microscope, Package, Ship } from 'lucide-react';
import { HomeSection, HomeHeading } from './HomeSection';
import { CharcoalFinder } from './CharcoalFinder';

/** 3 · Specs + process + interactive charcoal finder & visual comparison. */
export function HomeQuality() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');

  const specs = [
    { Icon: Droplets, value: '< 8%', label: ar ? 'الرطوبة' : 'Moisture' },
    { Icon: Gem, value: '85%', label: ar ? 'الكربون الثابت' : 'Fixed carbon' },
    { Icon: Flame, value: '< 3%', label: ar ? 'الرماد' : 'Ash' },
    { Icon: Timer, value: ar ? '4–5 ساعات' : '4–5 h', label: ar ? 'مدة الاحتراق' : 'Burn time' },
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
        eyebrow={ar ? 'الجودة والمقارنة' : 'Quality & Comparison'}
        title={ar ? 'مواصفات ثابتة في كل دفعة' : 'Consistent specs, every batch'}
      />

      <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {specs.map(({ Icon, value, label }) => (
          <div key={label} className="flex flex-col items-center rounded-brand-lg border border-border bg-surface p-5 text-center">
            <Icon className="h-6 w-6 text-gold-ink" aria-hidden />
            <dt className="order-last mt-1 text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-3 text-2xl font-bold tabular-nums lg:text-3xl" dir="ltr">{value}</dd>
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

      <CharcoalFinder ar={ar} />
    </HomeSection>
  );
}
