import { useTranslation } from 'react-i18next';
import lifestyleMajlis from '@/assets/design/lifestyle-majlis.jpg';
import packagingImg from '@/assets/design/packaging.jpg';
import productHero from '@/assets/design/product-hero.jpg';
import { ResponsiveImage } from './ResponsiveImage';
import { SectionHeader } from './primitives';

/**
 * القسم 6 — Lifestyle Masonry
 * مرجع الخطة: docs/DESIGN_PLAN.md §3.6
 */
export function LifestyleGridSection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  return (
    <section className="relative bg-surface-2 overflow-hidden">
      <div className="container">
        <div className="grid grid-cols-12 gap-6 mb-16 items-end" dir={isAr ? 'rtl' : 'ltr'}>
          <div className="col-span-12 lg:col-span-7">
            <SectionHeader eyebrow={isAr ? 'التجربة' : 'The Ritual'} size="md">
              {isAr ? (
                <>لحظات <span className="text-gold-ink">تُشعلها الجمرة</span></>
              ) : (
                <>Moments <span className="italic text-gold-ink">the ember creates</span></>
              )}
            </SectionHeader>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 md:grid-cols-12 md:grid-rows-2 md:h-[520px] lg:gap-6 lg:h-[600px]">
          <div className="relative col-span-2 aspect-[4/3] overflow-hidden group md:col-span-7 md:row-span-2 md:aspect-auto">
            <ResponsiveImage
              base="lifestyle-majlis"
              fallback={lifestyleMajlis}
              alt={isAr ? 'جلسة مجلس مسائية' : 'An evening majlis'}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 58vw"
            />
          </div>
          <div className="relative aspect-square overflow-hidden group md:col-span-5 md:aspect-auto">
            <ResponsiveImage
              base="packaging"
              fallback={packagingImg}
              alt={isAr ? 'علبة هدايا فحم النخلة' : 'Palm Charcoal gift box'}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 40vw"
            />
          </div>
          <div className="relative aspect-square overflow-hidden group md:col-span-5 md:aspect-auto">
            <ResponsiveImage
              base="product-hero"
              fallback={productHero}
              alt={isAr ? 'مكعبات فحم المعسل' : 'Hookah charcoal cubes'}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-1000 group-hover:scale-105"
              sizes="(max-width: 768px) 50vw, 40vw"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default LifestyleGridSection;
