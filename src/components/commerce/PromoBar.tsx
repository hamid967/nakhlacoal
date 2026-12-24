import { useTranslation } from 'react-i18next';
import { Truck, ShieldCheck, Percent } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '@/lib/siteContent';
import { tx } from '@/i18n/tx';

const ICONS = [Truck, Percent, ShieldCheck];

/** شريط عروض تجاري أعلى الموقع — نصوصه قابلة للتعديل من «محرر الموقع». */
export function PromoBar() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const { promo } = useSiteContent();
  if (!promo.enabled) return null;
  return (
    <div className="bg-primary text-primary-foreground text-[13px] leading-5">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-1 px-4 py-2">
        {promo.items.map((it, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <span key={i} className="inline-flex items-center gap-2">
              <Icon className="h-4 w-4 text-gold-hi" aria-hidden />
              {ar ? it.ar : tx(it.en)}
            </span>
          );
        })}
        {promo.cta.href && (
          <Link to={promo.cta.href} className="font-semibold underline underline-offset-4 hover:text-gold-hi">
            {ar ? promo.cta.ar : tx(promo.cta.en)}
          </Link>
        )}
      </div>
    </div>
  );
}
