import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, languageOf } from '@/i18n/languages';

const SITE = 'https://alnakhlacoal.com';

interface Props {
  title?: string;
  description?: string;
  noindex?: boolean;
}

/**
 * Renders canonical, hreflang (every site language + x-default) and optional noindex.
 * Use the ?lang=<code> convention for hreflang alternates.
 */
export function SeoHead({ title, description, noindex = false }: Props) {
  const { pathname, search } = useLocation();
  const { i18n } = useTranslation();
  const { dir, hreflang } = languageOf(i18n.language);

  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const canonical = `${SITE}${cleanPath}${search}`;

  return (
    <Helmet>
      <html lang={hreflang} dir={dir} />
      {title && <title>{title}</title>}
      {description && <meta name="description" content={description} />}
      <link rel="canonical" href={canonical} />
      {LANGUAGES.map((l) => (
        <link key={l.code} rel="alternate" hrefLang={l.hreflang} href={`${SITE}${cleanPath}?lang=${l.code}`} />
      ))}
      <link rel="alternate" hrefLang="x-default" href={`${SITE}${cleanPath}`} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}
      {title && <meta property="og:title" content={title} />}
      {description && <meta property="og:description" content={description} />}
      <meta property="og:url" content={canonical} />
    </Helmet>
  );
}
