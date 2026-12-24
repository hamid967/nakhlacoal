import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { SEO } from '@/components/SEO';
import { Gallery } from '@/components/alnakhla/Gallery';
import { ProductHero, heroPreload } from '@/components/alnakhla/ProductHero';
import { ProductInfo } from '@/components/alnakhla/ProductInfo';
import { FaqSection, FeaturesSection, HospitalitySection, SpecsSection, TradeSection } from '@/components/alnakhla/Sections';
import { StickyOrderBar } from '@/components/alnakhla/StickyOrderBar';
import { faqJsonLd, PRODUCT_PATH, product, productJsonLd, seo, visibleImages } from '@/data/alNakhlaProduct';
import '@/components/alnakhla/alnakhla.css';
import { tx } from '@/i18n/tx';

/**
 * صفحة المنتج المستقلة: /products/al-nakhla-coal
 * Hero → المعرض والتفاصيل → المميزات → الضيافة → المواصفات → الأسئلة → الجملة.
 * كل المحتوى من src/data/alNakhlaProduct.ts.
 */
export default function AlNakhlaProduct() {
  const { i18n } = useTranslation();
  const isAr = !!i18n.language?.startsWith('ar');
  const lang = isAr ? 'ar' : 'en';
  const [qty, setQty] = useState(1);
  const images = visibleImages();

  return (
    <>
      <SEO
        title={tx(seo.title[lang])}
        description={tx(seo.description[lang])}
        path={PRODUCT_PATH}
        preloadImages={heroPreload}
        jsonLd={[productJsonLd(lang), faqJsonLd(lang)]}
        breadcrumbs={[
          { name: isAr ? 'المنتجات' : tx('Products'), path: '/products' },
          { name: tx(product.name[lang]), path: PRODUCT_PATH },
        ]}
      />

      <div className="bg-background text-foreground pb-24 md:pb-0">
        <ProductHero isAr={isAr} />

        <section id="product" className="scroll-mt-20 bg-background" aria-label={tx(product.name[lang])}>
          <div className="container">
            <nav className="nk-crumbs mb-8" aria-label={isAr ? 'مسار التنقل' : tx('Breadcrumb')} dir={isAr ? 'rtl' : 'ltr'}>
              <ol>
                <li><Link to="/">{isAr ? 'الرئيسية' : tx('Home')}</Link></li>
                <li><Link to="/products">{isAr ? 'المنتجات' : tx('Products')}</Link></li>
                <li aria-current="page" className="text-foreground">{tx(product.name[lang])}</li>
              </ol>
            </nav>
            <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
              <div className="lg:sticky lg:top-24">
                <Gallery images={images} isAr={isAr} priorityFirst={false} />
              </div>
              <ProductInfo isAr={isAr} qty={qty} setQty={setQty} />
            </div>
          </div>
        </section>

        <FeaturesSection isAr={isAr} />
        <HospitalitySection isAr={isAr} />
        <SpecsSection isAr={isAr} />
        <FaqSection isAr={isAr} />
        <TradeSection isAr={isAr} />
      </div>

      <StickyOrderBar isAr={isAr} qty={qty} />
    </>
  );
}
