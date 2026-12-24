import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ScrollReveal } from './ScrollReveal';
import { BrandIcon } from '@/components/brand/BrandIcon';
import { tx } from '@/i18n/tx';

type Props = {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Legacy prop from the old numbered chips — accepted and ignored. */
  number?: string | number;
  align?: 'start' | 'center';
};

/**
 * Inner-page hero — "Majlis Noir" dark band so every page feels like the home page.
 * One h1 per page; breadcrumb back to home; ember glow + faint palm mark as texture.
 */
export function PageHero({ eyebrow, title, subtitle, align = 'start' }: Props) {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const center = align === 'center';

  return (
    <section className="surface-dark relative isolate overflow-hidden bg-dark text-dark-foreground !pt-14 !pb-16 md:!pt-20 md:!pb-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(55% 80% at 85% 120%, hsl(var(--ember) / 0.28), transparent 60%), radial-gradient(40% 60% at 10% -10%, hsl(var(--gold) / 0.10), transparent 60%)',
        }}
      />
      <BrandIcon
        name="palmMark"
        size={360}
        color="hsl(var(--gold) / 0.06)"
        className="pointer-events-none absolute -bottom-16 end-[-60px] -z-10 hidden md:inline-flex"
      />
      <div className={`container relative ${center ? 'text-center' : ''}`} dir={isAr ? 'rtl' : 'ltr'}>
        <nav aria-label={isAr ? 'مسار التنقل' : tx('Breadcrumb')} className={`mb-8 text-sm text-dark-muted ${center ? 'flex justify-center' : ''}`}>
          <Link to="/" className="inline-flex min-h-11 items-center hover:text-gold-hi">
            {isAr ? 'الرئيسية' : tx('Home')}
          </Link>
          {eyebrow ? (
            <>
              <span aria-hidden className="mx-2 inline-flex items-center text-gold/60">/</span>
              <span className="inline-flex min-h-11 items-center text-gold">{eyebrow}</span>
            </>
          ) : null}
        </nav>
        <ScrollReveal>
          <h1 className={`max-w-4xl text-dark-foreground ${center ? 'mx-auto' : ''}`}>{title}</h1>
        </ScrollReveal>
        {subtitle && (
          <ScrollReveal delay={120}>
            <p className={`mt-6 max-w-2xl text-lg leading-relaxed text-dark-muted md:text-xl ${center ? 'mx-auto' : ''}`}>
              {subtitle}
            </p>
          </ScrollReveal>
        )}
        <span aria-hidden className={`mt-10 block h-px w-24 bg-gold/60 ${center ? 'mx-auto' : ''}`} />
      </div>
    </section>
  );
}

export default PageHero;
