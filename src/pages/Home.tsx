import { Fragment, lazy, memo, Suspense, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import HomeIntro from '@/features/intro/HomeIntro';
import { SEO } from '@/components/SEO';
import { HomeHero } from '@/components/home/HomeHero';
import { buildHomeGeoJsonLd } from '@/data/geoFaq';
import { useSiteContent, type HomeSectionId } from '@/lib/siteContent';

// Below-the-fold sections are lazy-loaded to keep the initial Home JS minimal.
const HomeTrademarks = lazy(() =>
  import('@/components/home/HomeTrademarks').then((m) => ({ default: m.HomeTrademarks })),
);
const HomeShop = lazy(() =>
  import('@/components/home/HomeShop').then((m) => ({ default: m.HomeShop })),
);
const HomeQuality = lazy(() =>
  import('@/components/home/HomeQuality').then((m) => ({ default: m.HomeQuality })),
);
const HomeTrade = lazy(() =>
  import('@/components/home/HomeTrade').then((m) => ({ default: m.HomeTrade })),
);
const HomeJournal = lazy(() =>
  import('@/components/home/HomeJournal').then((m) => ({ default: m.HomeJournal })),
);
const CharcoalFinderAndBundles = lazy(() => import('@/components/commerce/CharcoalFinderAndBundles'));
const HomeGeoFaq = lazy(() =>
  import('@/components/home/HomeGeoFaq').then((m) => ({ default: m.HomeGeoFaq })),
);

function SectionSlot({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-[200px]" aria-hidden />}>
      {children}
    </Suspense>
  );
}

/**
 * Home — seven sections, one 1280px content column (docs/HOME_LAYOUT.md):
 *   1 Hero + trust row   2 Registered trademarks   3 Incense gallery & Shop (B2C, cart)
 *   4 Specs + steps   5 Wholesale & export (B2B, sample / quote form)   6 Articles
 *   7 Footer (global, in Layout)
 * Order and visibility of 2–6 are editable in /admin/website.
 */
const SECTIONS: Record<HomeSectionId, ReactNode> = {
  hero: <HomeHero />,
  trademarks: (
    <SectionSlot>
      <HomeTrademarks />
    </SectionSlot>
  ),
  shop: (
    <SectionSlot>
      <HomeShop />
      <CharcoalFinderAndBundles />
    </SectionSlot>
  ),
  quality: (
    <SectionSlot>
      <HomeQuality />
    </SectionSlot>
  ),
  trade: (
    <SectionSlot>
      <HomeTrade />
    </SectionSlot>
  ),
  journal: (
    <SectionSlot>
      <HomeJournal />
    </SectionSlot>
  ),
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
        jsonLd={buildHomeGeoJsonLd(isAr ? 'ar' : 'en')}
      />
      <HomeIntro />
      <div className="bg-background text-foreground">
        {content.home.order
          .filter((id) => !content.home.hidden.includes(id))
          .map((id) => <Fragment key={id}>{SECTIONS[id]}</Fragment>)}
        <SectionSlot>
          <HomeGeoFaq />
        </SectionSlot>
      </div>
    </>
  );
}

const Home = memo(HomeInner);
export default Home;
