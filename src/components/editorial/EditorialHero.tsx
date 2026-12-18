import { useTranslation } from 'react-i18next';
import heroEditorial from '@/assets/design/hero-editorial.jpg';
import { ResponsiveImage } from './ResponsiveImage';
import { Eyebrow, GoldCTA, GhostCTA } from './primitives';
import { brand } from '@/lib/brand';

/**
 * Hero — "Majlis Noir"
 * Full-bleed coal photograph, content in the start column, one h1 per page.
 * Height = one viewport minus the fixed nav so the CTAs sit above the fold.
 */
export function EditorialHero() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  const proof = isAr
    ? ['خمس علامات تجارية مسجّلة', 'سوق الفحم · جدة البلد', 'فاتورة ضريبية']
    : ['Five registered trademarks', 'Charcoal Souq · Jeddah', 'VAT invoicing'];

  return (
    <section
      className="relative isolate overflow-hidden bg-dark text-dark-foreground !py-0"
      aria-labelledby="home-hero-title"
    >
      {/* Photograph bleeds from the end side; gradient keeps the text side dark in both directions */}
      <div className="absolute inset-y-0 end-0 w-full lg:w-[64%]">
        <ResponsiveImage
          base="hero-editorial"
          fallback={heroEditorial}
          alt=""
          className="h-full w-full object-cover object-[78%_50%]"
          fetchPriority="high"
          loading="eager"
          width={1920}
          height={1088}
          sizes="(max-width: 1024px) 100vw, 64vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-dark via-dark/70 to-dark/30 lg:bg-gradient-to-r lg:rtl:bg-gradient-to-l lg:from-dark lg:via-dark/55 lg:to-transparent" />
      </div>
      {/* Ember glow under the headline */}
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-40 start-[-10%] h-[520px] w-[720px] rounded-full opacity-60 blur-3xl"
        style={{ background: 'radial-gradient(closest-side, hsl(var(--ember) / 0.35), transparent)' }}
      />

      <div className="relative container flex min-h-[calc(100svh-var(--nav-h))] items-end pb-16 pt-28 lg:items-center lg:pb-24 lg:pt-24">
        <div className="max-w-2xl space-y-7" dir={isAr ? 'rtl' : 'ltr'}>
          <Eyebrow>{isAr ? 'فحم النخلة' : 'Palm Charcoal'}</Eyebrow>
          <h1
            id="home-hero-title"
            className="t-display text-dark-foreground"
          >
            {isAr ? (
              <>
                جمرةٌ تليق{' '}
                <br />
                <span className="text-gold">بمجلسك</span>
              </>
            ) : (
              <>
                An ember worthy{' '}
                <br />
                <span className="text-gold italic">of your majlis</span>
              </>
            )}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-dark-muted lg:text-xl">
            {isAr
              ? 'من سوق الفحم في جدة البلد — فحم معسل وبخور وشواء بمواصفات ثابتة، للبيوت والمقاهي والموزعين.'
              : "From Jeddah's historic Charcoal Souq — hookah, incense and BBQ charcoal with consistent specs, for homes, lounges and distributors."}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1 sm:gap-4">
            <GoldCTA to="/products">{isAr ? 'تسوّق المجموعة' : 'Shop the collection'}</GoldCTA>
            <GhostCTA to="/quote">{isAr ? 'اطلب عرض سعر' : 'Request a quote'}</GhostCTA>
          </div>

          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-6 text-sm text-dark-muted" role="list">
            {proof.map((p, i) => (
              <li key={p} className="flex items-center gap-6">
                {i > 0 && <span aria-hidden className="h-px w-6 bg-gold/40" />}
                {p}
              </li>
            ))}
            <li className="flex items-center gap-6">
              <span aria-hidden className="h-px w-6 bg-gold/40" />
              <span>
                {isAr ? 'س.ت ' : 'CR '}
                <bdi dir="ltr" className="tabular-nums">{brand.legal.cr}</bdi>
              </span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

export default EditorialHero;
