import { Fragment, lazy, memo, Suspense, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import HomeIntro from '@/features/intro/HomeIntro';
import { SEO } from '@/components/SEO';
import { StickyMobileCTA } from '@/components/StickyMobileCTA';
import "@/components/alnakhla/alnakhla.css";
import { SectionSkeleton } from '@/components/SectionSkeleton';
// EditorialHero is above-the-fold → keep eager for fastest LCP.
import { EditorialHero } from '@/components/editorial';
import { TrustStrip } from '@/components/commerce/TrustStrip';
import { FeaturedShop } from '@/components/commerce/FeaturedShop';
import { useSiteContent, type HomeSectionId } from '@/lib/siteContent';

// Below-the-fold sections are code-split so the initial Home bundle stays
// small and the hero paints as early as possible.
const OriginStorySection = lazy(() =>
  import('@/components/editorial/OriginStorySection').then((m) => ({ default: m.OriginStorySection })),
);
const ProductShowcaseSection = lazy(() =>
  import('@/components/editorial/ProductShowcaseSection').then((m) => ({ default: m.ProductShowcaseSection })),
);
const CraftProcessSection = lazy(() =>
  import('@/components/editorial/CraftProcessSection').then((m) => ({ default: m.CraftProcessSection })),
);
const QualityLabSection = lazy(() =>
  import('@/components/editorial/QualityLabSection').then((m) => ({ default: m.QualityLabSection })),
);
const LifestyleGridSection = lazy(() =>
  import('@/components/editorial/LifestyleGridSection').then((m) => ({ default: m.LifestyleGridSection })),
);
const TestimonialsSection = lazy(() =>
  import('@/components/editorial/TestimonialsSection').then((m) => ({ default: m.TestimonialsSection })),
);
const JournalPreviewSection = lazy(() =>
  import('@/components/editorial/JournalPreviewSection').then((m) => ({ default: m.JournalPreviewSection })),
);
const AlNakhlaFeatureSection = lazy(() =>
  import('@/components/editorial/AlNakhlaFeatureSection').then((m) => ({ default: m.AlNakhlaFeatureSection })),
);
const FeatureCtaSection = lazy(() =>
  import('@/components/editorial/FeatureCtaSection').then((m) => ({ default: m.FeatureCtaSection })),
);

/**
 * الصفحة الرئيسية — "Majlis Noir"
 *  1. Hero (dark)            — one h1, CTAs above the fold
 *  1b. Al Nakhla incense charcoal (ivory) — AlNakhlaFeatureSection → /products/al-nakhla-coal
 *  2. Collections (dark)     — ProductShowcaseSection
 *  3. Origin (ivory)         — OriginStorySection
 *  4. Craft (dark)           — CraftProcessSection
 *  5. Specs / quality (ivory)— QualityLabSection (single specs source)
 *  6. Moments (sand)         — LifestyleGridSection
 *  7. Testimonials (ivory)   — rendered only when real testimonials exist
 *  8. Trade band (dark)      — FeatureCtaSection (wholesale + export)
 *  9. Journal (sand)         — JournalPreviewSection
 * The cinematic intro is mounted here only (never on other routes).
 */
/** Each home section, keyed by the id the admin orders/hides in «محرر الموقع». */
const SECTIONS: Record<HomeSectionId, ReactNode> = {
  hero: <EditorialHero />,
  trust: <TrustStrip />,
  shop: <FeaturedShop />,
  alnakhla: <Suspense fallback={<SectionSkeleton variant="band" />}><AlNakhlaFeatureSection /></Suspense>,
  collections: <Suspense fallback={<SectionSkeleton variant="grid" />}><ProductShowcaseSection /></Suspense>,
  origin: <Suspense fallback={<SectionSkeleton variant="band" />}><OriginStorySection /></Suspense>,
  craft: <Suspense fallback={<SectionSkeleton variant="timeline" />}><CraftProcessSection /></Suspense>,
  quality: <Suspense fallback={<SectionSkeleton variant="grid" />}><QualityLabSection /></Suspense>,
  lifestyle: <Suspense fallback={<SectionSkeleton variant="grid" />}><LifestyleGridSection /></Suspense>,
  testimonials: <Suspense fallback={null}><TestimonialsSection /></Suspense>,
  trade: <Suspense fallback={<SectionSkeleton variant="band" />}><FeatureCtaSection /></Suspense>,
  journal: <Suspense fallback={<SectionSkeleton variant="grid" />}><JournalPreviewSection /></Suspense>,
};

function HomeInner() {
  const content = useSiteContent();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  return (
    <>
      <SEO
        title={isAr ? 'فحم النخلة | فحم معسل وبخور وشواء فاخر من جدة' : 'Palm Charcoal | Premium Hookah, Incense & BBQ Charcoal'}
        description={
          isAr
            ? 'فحم النخلة من سوق الفحم بجدة البلد: فحم معسل، فحم بخور سريع الاشتعال، وفحم شواء، للأفراد والمقاهي والجملة والتصدير.'
            : "Palm Charcoal, from Jeddah's historic Charcoal Souq: hookah cubes, quick-light incense discs and BBQ charcoal, for retail, wholesale and export."
        }
        path="/"
      />
      <HomeIntro />
      <div className="bg-background text-foreground">
        {content.home.order
          .filter((id) => !content.home.hidden.includes(id))
          .map((id) => <Fragment key={id}>{SECTIONS[id]}</Fragment>)}
      </div>
      <StickyMobileCTA />
    </>
  );
}

const Home = memo(HomeInner);
export default Home;
