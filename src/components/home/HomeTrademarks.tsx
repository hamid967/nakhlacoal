import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { trademarks } from '@/data/trademarks';
import { ZoomableImage } from '@/components/ZoomableImage';
import { HomeSection, HomeHeading } from './HomeSection';
import { tx } from '@/i18n/tx';

/**
 * Official registered trademarks showcase for the Home page.
 * Compact logo thumbnails with mouse hover zoom and click-to-enlarge Lightbox.
 */
export function HomeTrademarks() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const [lbIdx, setLbIdx] = useState(0);

  const gallery = trademarks.map((t) => ({
    src: t.image,
    alt: ar ? `${t.nameAr} — علامة تجارية مسجلة` : tx`${t.nameEn} — registered trademark`,
    caption: `${ar ? t.nameAr : tx(t.nameEn)} · ${t.registrationNo}`,
  }));

  return (
    <HomeSection id="trademarks" labelledBy="home-trademarks-title" tone="muted">
      <HomeHeading
        id="home-trademarks-title"
        eyebrow={ar ? 'ملكية فكرية موثقة · SAIP' : tx('Registered Intellectual Property · SAIP')}
        title={ar ? 'علاماتنا التجارية المسجلة' : tx('Our Registered Trademarks')}
        lead={
          ar
            ? 'خمس علامات تجارية سعودية مسجلة رسمياً لدى الهيئة السعودية للملكية الفكرية — مرّر الماوس أو اضغط على أي علامة للتكبير.'
            : tx('Five Saudi trademarks officially registered with SAIP — hover or click any trademark to zoom.')
        }
        action={
          <Link to="/trademarks" className="btn-ghost-gold self-start lg:self-auto">
            {ar ? 'تفاصيل الشهادات والتسجيل' : tx('View registration details')}
            <ArrowLeft className="h-4 w-4 ltr:rotate-180" aria-hidden />
          </Link>
        }
      />

      <ul className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {trademarks.map((tm, idx) => (
          <li key={tm.id}>
            <article className="group flex h-full flex-col overflow-hidden rounded-brand-lg border border-border bg-card transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/60 hover:shadow-card">
              <ZoomableImage
                src={tm.image}
                alt={ar ? `${tm.nameAr} — علامة تجارية مسجلة` : tx`${tm.nameEn} — registered trademark`}
                caption={`${ar ? tm.nameAr : tx(tm.nameEn)} · ${tm.registrationNo}`}
                gallery={gallery}
                galleryIndex={idx}
                onGalleryIndexChange={setLbIdx}
                isAr={ar}
                className="h-28 sm:h-32 w-full bg-ivory p-3"
                imgClassName="object-contain"
                hoverScale={1.7}
                showBadge={false}
              />
              <Link
                to="/trademarks"
                aria-label={`${ar ? tm.nameAr : tx(tm.nameEn)} (${lbIdx + 1})`}
                className="flex flex-1 flex-col gap-1 border-t border-border/60 p-3 sm:p-3.5"
              >
                <h3 className="!font-body text-sm font-bold !leading-snug text-foreground group-hover:text-gold-ink">
                  {ar ? tm.nameAr : tx(tm.nameEn)}
                </h3>
                <p className="text-[11px] text-muted-foreground">
                  {ar ? tm.nameEn : tx(tm.nameAr)}
                </p>
                <div className="mt-auto flex items-center gap-1.5 pt-1.5 text-[11px] font-mono text-gold-ink">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span dir="ltr">{tm.registrationNo}</span>
                </div>
              </Link>
            </article>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
