import { Fragment, memo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import HomeIntro from '@/features/intro/HomeIntro';
import { SEO } from '@/components/SEO';
import { StickyMobileCTA } from '@/components/StickyMobileCTA';
import { HomeHero } from '@/components/home/HomeHero';
import { HomeShop } from '@/components/home/HomeShop';
import { HomeQuality } from '@/components/home/HomeQuality';
import { HomeTrade } from '@/components/home/HomeTrade';
import { HomeJournal } from '@/components/home/HomeJournal';
import { useSiteContent, type HomeSectionId } from '@/lib/siteContent';

/**
 * Home — six sections, one 1280px content column (docs/HOME_LAYOUT.md):
 *   1 Hero + trust row   2 Shop (B2C, cart)   3 Specs + steps
 *   4 Wholesale & export (B2B, sample / quote form)   5 Articles
 *   6 Footer (global, in Layout)
 * Order and visibility of 2–5 are editable in /admin/website.
 */
const SECTIONS: Record<HomeSectionId, ReactNode> = {
  hero: <HomeHero />,
  shop: <HomeShop />,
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
