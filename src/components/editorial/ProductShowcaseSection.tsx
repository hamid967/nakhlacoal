import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import productHero from '@/assets/design/product-hero.jpg';
import packagingImg from '@/assets/design/packaging.jpg';
import textureMacro from '@/assets/design/texture-macro.jpg';
import { SectionHeader, SectionLead } from './primitives';
import { ProductCard } from './ProductCard';

/**
 * القسم 3 — Product Showcase (Bento مكسور)
 * مرجع الخطة: docs/DESIGN_PLAN.md §3.3
 */
export function ProductShowcaseSection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  return (
    <section className="relative bg-dark text-dark-foreground py-24 lg:py-32 overflow-hidden">
      <div className="container">
        <div
          className="grid grid-cols-12 gap-6 lg:gap-8 mb-16 items-end"
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <div className="col-span-12 lg:col-span-6">
            <SectionHeader eyebrow={isAr ? 'مجموعتنا' : 'The Collection'} size="lg">
              {isAr ? (
                <>لكل جمرةٍ <span className="text-gold-ink">مقامها</span></>
              ) : (
                <>An ember for <span className="italic text-gold-ink">every occasion</span></>
              )}
            </SectionHeader>
          </div>
          <div className="col-span-12 lg:col-span-4 lg:col-start-9 space-y-4">
            <SectionLead tone="dark">
              {isAr
                ? 'فحم المعسل والبخور والشواء، وهدايا المناسبات، وتوريد الجملة — مختارة ومعبأة بعناية في جدة.'
                : 'Hookah, incense and BBQ charcoal, gift editions and wholesale supply — selected and packed with care in Jeddah.'}
            </SectionLead>
            <Link
              to="/products"
              className="inline-flex min-h-11 items-center gap-2 text-gold hover:text-gold-hi text-[15px] font-semibold"
            >
              {isAr ? 'كل المنتجات' : 'View all products'} <ArrowUpRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          </div>
        </div>

        <div
          className="grid grid-cols-12 gap-4 lg:grid-rows-2 lg:gap-6 lg:min-h-[640px]"
        >
          <ProductCard
            to="/products"
            size="hero"
            eyebrow={isAr ? 'الأكثر طلبًا' : 'Signature'}
            title={isAr ? 'الفاخر' : 'The Signature'}
            description={
              isAr
                ? 'جمرة ثابتة طوال الجلسة، ورماد أبيض ناعم.'
                : 'A steady ember for the whole session, fine white ash.'
            }
            imgBase="product-hero"
            imgFallback={productHero}
            imgSizes="(max-width: 1024px) 100vw, 55vw"
            className="col-span-12 lg:col-span-7 row-span-2 min-h-[420px]"
          />
          <ProductCard
            to="/products"
            eyebrow={isAr ? 'للمناسبات' : 'Gift Edition'}
            title={isAr ? 'الهدية' : 'The Gift'}
            imgBase="packaging"
            imgFallback={packagingImg}
            imgSizes="(max-width: 1024px) 50vw, 25vw"
            className="col-span-6 lg:col-span-3 row-span-1 min-h-[220px]"
          />
          <ProductCard
            variant="solid"
            to="/wholesale"
            eyebrow={isAr ? 'للمقاهي والموزعين' : 'Trade'}
            title={isAr ? 'الجملة' : 'Wholesale'}
            className="col-span-6 lg:col-span-2 row-span-1 min-h-[220px]"
          />
          <ProductCard
            to="/products"
            eyebrow={isAr ? 'للمعسل' : 'Hookah'}
            title={isAr ? 'فحم المعسل' : 'Hookah'}
            description={isAr ? 'كتل ثلاثية عالية الكثافة' : 'High-density triple cubes'}
            imgBase="texture-macro"
            imgFallback={textureMacro}
            imgSizes="(max-width: 1024px) 100vw, 40vw"
            imgOpacity={0.7}
            overlay="right"
            className="col-span-12 lg:col-span-5 row-span-1 min-h-[260px]"
          />
        </div>
      </div>
    </section>
  );
}

export default ProductShowcaseSection;
