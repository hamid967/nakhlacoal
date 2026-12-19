import { useTranslation } from 'react-i18next';
import { Truck, ShieldCheck, BadgePercent, Headset } from 'lucide-react';

export function TrustStrip() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const items = [
    { Icon: Truck, t: ar ? 'توصيل سريع' : 'Fast delivery', d: ar ? 'لجميع مدن المملكة' : 'Across the Kingdom' },
    { Icon: ShieldCheck, t: ar ? 'جودة مضمونة' : 'Quality guaranteed', d: ar ? 'فحص مخبري لكل دفعة' : 'Lab-tested batches' },
    { Icon: BadgePercent, t: ar ? 'أسعار الجملة' : 'Wholesale pricing', d: ar ? 'خصم تلقائي على الكميات' : 'Volume discounts' },
    { Icon: Headset, t: ar ? 'دعم واتساب' : 'WhatsApp support', d: ar ? 'نرد خلال دقائق' : 'Replies in minutes' },
  ];
  return (
    <section className="border-y border-border bg-surface !py-6" aria-label={ar ? 'مزايا الشراء' : 'Why buy from us'}>
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 lg:grid-cols-4">
        {items.map(({ Icon, t, d }) => (
          <li key={t} className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-gold-hi">
              <Icon className="h-5 w-5" aria-hidden />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-semibold">{t}</span>
              <span className="block text-xs text-muted-foreground">{d}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
