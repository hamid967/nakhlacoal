import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { trademarks } from '@/data/trademarks';
import { HomeSection, HomeHeading } from './HomeSection';

/**
 * Official registered trademarks showcase for the Home page.
 * Displays all five SAIP-registered brand marks (فحم النخلة، نخلان، المركاز، النخلتين، باعشن).
 */
export function HomeTrademarks() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');

  return (
    <HomeSection id="trademarks" labelledBy="home-trademarks-title" tone="muted">
      <HomeHeading
        id="home-trademarks-title"
        eyebrow={ar ? 'ملكية فكرية موثقة · SAIP' : 'Registered Intellectual Property · SAIP'}
        title={ar ? 'علاماتنا التجارية المسجلة' : 'Our Registered Trademarks'}
        lead={
          ar
            ? 'خمس علامات تجارية سعودية مسجلة رسمياً لدى الهيئة السعودية للملكية الفكرية — فحم النخلة، فحم نخلان، فحم المركاز، فحم النخلتين، وباعشن.'
            : 'Five Saudi trademarks officially registered with the Saudi Authority for Intellectual Property — Palm Charcoal, Nakhlan, Al-Markaz, Al-Nakhlatain, and Baashen.'
        }
        action={
          <Link to="/trademarks" className="btn-ghost-gold self-start lg:self-auto">
            {ar ? 'تفاصيل الشهادات والتسجيل' : 'View registration details'}
            <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
          </Link>
        }
      />

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
        {trademarks.map((tm) => (
          <li key={tm.id}>
            <Link
              to="/trademarks"
              className="group flex h-full flex-col overflow-hidden rounded-brand-lg border border-border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-gold/60 hover:shadow-card"
            >
              <div className="relative aspect-square w-full overflow-hidden bg-[#faf7f0] p-4 sm:p-5">
                <img
                  src={tm.image}
                  alt={ar ? `${tm.nameAr} — علامة تجارية مسجلة` : `${tm.nameEn} — registered trademark`}
                  width={800}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col gap-1 border-t border-border/60 p-3.5 sm:p-4">
                <h3 className="!font-body text-sm font-bold !leading-snug text-foreground group-hover:text-gold-ink sm:text-base">
                  {ar ? tm.nameAr : tm.nameEn}
                </h3>
                <p className="text-xs text-muted-foreground">
                  {ar ? tm.nameEn : tm.nameAr}
                </p>
                <div className="mt-auto flex items-center gap-1.5 pt-2 text-[11px] font-mono text-gold-ink">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span dir="ltr">{tm.registrationNo}</span>
                </div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
