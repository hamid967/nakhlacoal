import { useTranslation } from 'react-i18next';
import palmOrigin from '@/assets/design/palm-origin.jpg';
import { ResponsiveImage } from './ResponsiveImage';
import { SectionHeader, SectionLead } from './primitives';

/**
 * القسم 2 — Origin Story (Broken Grid)
 * مرجع الخطة: docs/DESIGN_PLAN.md §3.2
 */
export function OriginStorySection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  return (
    <section className="relative bg-background overflow-hidden">
      <div className="container grid grid-cols-12 gap-6 lg:gap-10 items-center">
        <div className="col-span-12 lg:col-span-7 relative">
          <ResponsiveImage
            base="palm-origin"
            fallback={palmOrigin}
            alt={isAr ? 'مزارع النخيل السعودية' : 'Saudi palm groves'}
            className="relative z-10 w-full aspect-[16/10] object-cover shadow-luxe"
            width={1920}
            height={1088}
            sizes="(max-width: 1024px) 100vw, 58vw"
          />
        </div>
        <div
          className="col-span-12 lg:col-span-5 lg:-ms-16 xl:-ms-24 z-20 bg-surface border-t-2 border-gold p-8 lg:p-12 space-y-6 shadow-luxe"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <SectionHeader eyebrow={isAr ? 'الأصل' : 'Origin'} size="md">
            {isAr ? (
              <>من قلب سوق الفحم<br /><span className="text-gold-ink">إلى موائد العالم</span></>
            ) : (
              <>From the Charcoal Souq<br /><span className="italic text-gold-ink">to the world&apos;s tables</span></>
            )}
          </SectionHeader>
          <SectionLead>
            {isAr
              ? 'نختار جذوع النخيل المتساقطة من مزارع المدينة والقصيم — مادة عضوية فائقة الكثافة تُكربَن ببطء على درجات محكومة لتنتج جمرة نقية بلا مواد كيميائية.'
              : 'We hand-select fallen palm trunks from Madinah and Qassim — dense organic material slow-carbonized at controlled temperatures for a pure, chemical-free ember.'}
          </SectionLead>
          <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-muted-foreground">
            <span>{isAr ? '١٠٠٪ طبيعي' : '100% Natural'}</span>
            <span className="h-px w-8 bg-gold/50" />
            <span>{isAr ? 'خالٍ من المواد الكيميائية' : 'Chemical-free'}</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default OriginStorySection;
