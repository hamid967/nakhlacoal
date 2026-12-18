import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Eyebrow } from './primitives';
import { NkPicture } from '@/components/alnakhla/NkPicture';
import { PalmOrnament } from '@/components/alnakhla/icons';
import { inquiryUrl, PRODUCT_PATH, product, productImages } from '@/data/alNakhlaProduct';
import { trackWhatsApp } from '@/lib/track';

/**
 * قسم مختصر وفاخر لمنتج «فحم النخلة للبخور» داخل الرئيسية، مع انتقال لصفحة المنتج الكاملة.
 * النصوص والصور من src/data/alNakhlaProduct.ts.
 */
export function AlNakhlaFeatureSection() {
  const { i18n } = useTranslation();
  const isAr = !!i18n.language?.startsWith('ar');
  const L = (b: { ar: string; en: string }) => (isAr ? b.ar : b.en);
  const img = productImages[0];
  const facts = isAr ? ['80 قرصًا', 'سريع الاشتعال', 'أقراص متوسطة الحجم'] : ['80 discs', 'Quick-light', 'Medium-sized discs'];

  return (
    <section className="relative isolate overflow-hidden bg-background text-foreground" aria-labelledby="home-alnakhla-title">
      <PalmOrnament aria-hidden className="pointer-events-none absolute -top-10 end-[-2%] h-[90%] text-gold-ink/[0.07]" />
      <div className="container relative grid items-center gap-10 lg:grid-cols-2 lg:gap-20" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="space-y-6">
          <Eyebrow>{L(product.category)}</Eyebrow>
          <h2 id="home-alnakhla-title" className="font-display text-foreground" style={{ fontSize: 'clamp(32px, 4.2vw, 60px)', lineHeight: isAr ? 1.3 : 1.05 }}>
            {L(product.name)}
          </h2>
          <p className="font-display text-xl text-gold-ink">{L(product.subhead)}</p>
          <p className="max-w-xl text-base leading-8 text-muted-foreground">{L(product.heroText)}</p>
          <ul className="flex flex-wrap gap-2" role="list">
            {facts.map((f) => (
              <li key={f} className="nk-badge">{f}</li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link to={PRODUCT_PATH} className="btn-gold">{isAr ? 'اكتشف المنتج' : 'Discover the product'}</Link>
            <a href={inquiryUrl()} target="_blank" rel="noopener noreferrer" onClick={() => trackWhatsApp('home_alnakhla_inquiry')} className="btn-ghost-gold">
              {isAr ? 'استفسر عبر واتساب' : 'Ask on WhatsApp'}
            </a>
          </div>
        </div>

        <Link to={PRODUCT_PATH} className="group relative mx-auto block w-full max-w-[540px]" aria-label={`${L(product.name)} — ${isAr ? 'صفحة المنتج' : 'product page'}`}>
          <div className="aspect-square overflow-hidden rounded-sm bg-dark shadow-[0_40px_80px_-40px_hsl(var(--dark)/0.7)] ring-1 ring-gold-ink/40 transition-transform duration-700 group-hover:-translate-y-1">
            <NkPicture file={img.file} alt={L(img.alt)} sizes="(max-width: 1024px) 92vw, 540px" className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.02]" />
          </div>
        </Link>
      </div>
    </section>
  );
}
