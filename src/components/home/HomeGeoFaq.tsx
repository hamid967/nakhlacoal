import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Plus } from 'lucide-react';
import { HOME_GEO_FAQS } from '@/data/geoFaq';
import { HomeSection, HomeHeading } from './HomeSection';

/**
 * Calm, editorial, answer-first FAQ block engineered for both shoppers
 * and search / AI answer engines (SEO, GEO, AEO) using native <details>.
 */
export function HomeGeoFaq() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');

  return (
    <HomeSection id="home-faq" labelledBy="home-faq-title" tone="base">
      <HomeHeading
        id="home-faq-title"
        eyebrow={ar ? 'إجابات مباشرة' : 'Direct Answers'}
        title={ar ? 'أسئلة شائعة عن فحم النخلة' : 'Quick answers about Palm Charcoal'}
        lead={
          ar
            ? 'ملخص واضح للمواصفات المخبرية، العلامات المسجّلة، وطريقة الطلب بالجملة أو التصدير من جدة.'
            : 'Clear, verified facts covering lab specs, registered trademarks, wholesale ordering, and export from Jeddah.'
        }
        action={
          <Link to="/faq" className="btn-ghost-gold self-start lg:self-auto">
            {ar ? 'كل الأسئلة الشائعة' : 'View full FAQ'}
            <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
          </Link>
        }
      />

      <div className="divide-y divide-border border-t border-b border-border">
        {HOME_GEO_FAQS.map((item, idx) => (
          <details
            key={item.id}
            open={idx === 0}
            className="group py-5"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-start font-body text-base font-bold text-foreground transition-colors hover:text-gold-ink sm:text-lg [&::-webkit-details-marker]:hidden">
              <span>{ar ? item.qAr : item.qEn}</span>
              <span
                aria-hidden
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-gold-ink transition-transform duration-200 group-open:rotate-45 group-open:border-gold"
              >
                <Plus className="h-4 w-4" />
              </span>
            </summary>
            <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
              {ar ? item.aAr : item.aEn}
            </p>
          </details>
        ))}
      </div>
    </HomeSection>
  );
}
