import { Fragment, memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import HomeIntro from '@/features/intro/HomeIntro';
import { SEO } from '@/components/SEO';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeTrademarks } from '@/components/home/HomeTrademarks';
import { HomeShop } from '@/components/home/HomeShop';
import { HomeQuality } from '@/components/home/HomeQuality';
import { HomeTrade } from '@/components/home/HomeTrade';
import { HomeJournal } from '@/components/home/HomeJournal';
import CharcoalFinderAndBundles from '@/components/commerce/CharcoalFinderAndBundles';
import { useSiteContent, type HomeSectionId } from '@/lib/siteContent';
import { tx } from '@/i18n/tx';

/**
 * Home — seven sections, one 1280px content column (docs/HOME_LAYOUT.md):
 *   1 Hero + trust row   2 Registered trademarks   3 Incense gallery & Shop (B2C, cart)
 *   4 Specs + steps   5 Wholesale & export (B2B, sample / quote form)   6 Articles
 *   7 Footer (global, in Layout)
 * Order and visibility of 2–6 are editable in /admin/website.
 */
const SECTIONS: Record<HomeSectionId, ReactNode> = {
  hero: <HomeHero />,
  trademarks: <HomeTrademarks />,
  shop: (
    <>
      <HomeShop />
      <CharcoalFinderAndBundles />
    </>
  ),
  quality: <HomeQuality />,
  trade: <HomeTrade />,
  journal: <HomeJournal />,
};

function HomeInner() {
  const content = useSiteContent();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  return (
    <>
      <SEO
        title={isAr ? 'فحم النخلة | فحم معسل وبخور وشواء فاخر من جدة' : tx('Palm Charcoal | Premium Hookah, Incense & BBQ Charcoal')}
        description={
          isAr
            ? 'فحم النخلة من سوق الفحم بجدة البلد: فحم معسل، فحم بخور سريع الاشتعال، وفحم شواء، للأفراد والمقاهي والجملة والتصدير.'
            : tx("Palm Charcoal, from Jeddah's historic Charcoal Souq: hookah cubes, quick-light incense discs and BBQ charcoal, for retail, wholesale and export.")
        }
        path="/"
      />
      <HomeIntro />
      <div className="bg-background text-foreground">
        {content.home.order
          .filter((id) => !content.home.hidden.includes(id))
          .map((id) => <Fragment key={id}>{SECTIONS[id]}</Fragment>)}
      </div>
    </>
  );
}

const Home = memo(HomeInner);
export default Home;
