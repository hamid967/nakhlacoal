import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { articles } from '@/data/articles';
import { HomeSection, HomeHeading } from './HomeSection';
import { HomeImg } from './HomeImg';
import { ARTICLE_IMAGES } from './homeImages';

/** 5 · Three latest guides, 16:9 thumbnails, title + 2-line excerpt. */
export function HomeJournal() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const latest = [...articles].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);

  return (
    <HomeSection id="journal" labelledBy="journal-title" tone="muted">
      <HomeHeading
        id="journal-title"
        eyebrow={ar ? 'المعرفة' : 'Guides'}
        title={ar ? 'أدلة الشراء والاستخدام' : 'Buying & usage guides'}
        action={<Link to="/articles" className="btn-ghost-gold self-start lg:self-auto">{ar ? 'كل المقالات' : 'All articles'}</Link>}
      />
      <ul className="grid gap-6 md:grid-cols-3">
        {latest.map((a, i) => (
          <li key={a.id}>
            <Link to={`/articles/${a.id}`} className="group flex h-full flex-col overflow-hidden rounded-brand-lg border border-border bg-card transition-shadow hover:shadow-card">
              <HomeImg
                image={a.image ? { src: a.image, w: 1200, h: 675, fit: 'cover' } : ARTICLE_IMAGES[i % ARTICLE_IMAGES.length]}
                alt={ar ? a.titleAr : a.titleEn}
                sizes="(min-width: 1280px) 400px, (min-width: 768px) 32vw, 100vw"
                className="aspect-video"
                imgClassName="transition-transform duration-500 group-hover:scale-105"
              />
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-muted-foreground">
                  {ar ? `${a.readMin} دقائق قراءة` : `${a.readMin} min read`}
                </p>
                <h3 className="mt-2 line-clamp-2 !font-body text-lg font-bold !leading-snug group-hover:text-gold-ink">
                  {ar ? a.titleAr : a.titleEn}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{ar ? a.excerptAr : a.excerptEn}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </HomeSection>
  );
}
