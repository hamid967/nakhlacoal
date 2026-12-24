import { useEffect, useRef } from 'react';
import { ArrowDown } from 'lucide-react';
import { imgSrcSet, imgUrl, product, orderUrl, productImages } from '@/data/alNakhlaProduct';
import { trackWhatsApp } from '@/lib/track';
import { NkPicture } from './NkPicture';
import { PalmOrnament } from './icons';
import { tx } from '@/i18n/tx';

/** تمرير ناعم لقسم التفاصيل مع احترام تقليل الحركة */
export function scrollToProduct(e?: { preventDefault: () => void }) {
  const el = document.getElementById('product');
  if (!el) return;
  e?.preventDefault();
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', '#product');
}

/**
 * Hero سينمائي: خلفية فحمية، توهج ذهبي حول العبوة، دخان بخور خفيف جدًا (CSS)،
 * سعف نخيل زخرفي، وحركة دخول متدرجة. Parallax خفيف للصورة (معطّل مع تقليل الحركة).
 */
export function ProductHero({ isAr }: { isAr: boolean }) {
  const L = (b: { ar: string; en: string }) => (isAr ? b.ar : tx(b.en));
  const lines = isAr ? product.headline.ar : tx(product.headline.en);
  const main = productImages[0];
  const figRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = figRef.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 700);
        el.style.setProperty('--nk-par', `${(y * -0.06).toFixed(1)}px`);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);

  return (
    <section className="nk-hero relative isolate overflow-hidden bg-dark text-dark-foreground !py-0" aria-labelledby="nk-hero-title">
      <PalmOrnament className="nk-hero-palm pointer-events-none absolute -bottom-10 start-[-3%] h-[78%] text-gold/[0.10]" />
      <div aria-hidden className="nk-hero-glow" />

      <div className="container relative grid min-h-[calc(100svh-var(--nav-h))] items-center gap-10 pb-20 pt-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:pb-24 lg:pt-12">
        <div className="space-y-7 lg:py-10" dir={isAr ? 'rtl' : 'ltr'}>
          <p className="eyebrow nk-in" style={{ ['--d' as string]: '0ms' }}>
            <span aria-hidden className="h-px w-8 bg-current opacity-60" />
            {L(product.eyebrow)}
          </p>
          <h1 id="nk-hero-title" className="font-display text-dark-foreground nk-in" style={{ fontSize: 'clamp(40px, 6.4vw, 92px)', lineHeight: isAr ? 1.25 : 1.02, ['--d' as string]: '120ms' }}>
            {lines.map((l, i) => (
              <span key={l} className={`block ${i === 1 ? 'text-gold-metal' : ''}`}>{l}</span>
            ))}
          </h1>
          <p className="nk-in text-lg text-dark-foreground/75 md:text-xl" style={{ ['--d' as string]: '260ms' }}>{L(product.subhead)}</p>
          <p className="nk-in max-w-xl text-base leading-8 text-dark-muted" style={{ ['--d' as string]: '340ms' }}>{L(product.heroText)}</p>
          <div className="nk-in flex flex-wrap gap-3 pt-2" style={{ ['--d' as string]: '440ms' }}>
            <a href="#product" onClick={scrollToProduct} className="btn-ghost-gold">{isAr ? 'اكتشف المنتج' : tx('Discover the product')}</a>
            <a
              href={orderUrl(1)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackWhatsApp('alnakhla_hero_order')}
              className="btn-gold"
            >
              {isAr ? 'اطلب الآن' : tx('Order now')}
            </a>
          </div>
        </div>

        <div ref={figRef} className="nk-hero-fig nk-in relative mx-auto w-full max-w-[560px]" style={{ ['--d' as string]: '200ms' }}>
          <div aria-hidden className="nk-smoke"><i /><i /><i /></div>
          <div className="nk-frame">
            <NkPicture
              file={main.file}
              alt={L(main.alt)}
              sizes="(max-width: 1024px) 92vw, 520px"
              priority
              className="h-full w-full object-contain"
            />
          </div>
        </div>
      </div>

      <a href="#product" onClick={scrollToProduct} className="nk-scroll" aria-label={isAr ? 'مرّر إلى تفاصيل المنتج' : tx('Scroll to product details')}>
        <span className="hidden text-xs tracking-[0.2em] text-dark-muted sm:inline">{isAr ? 'مرّر للأسفل' : tx('SCROLL')}</span>
        <span aria-hidden className="nk-scroll-line"><ArrowDown className="h-3.5 w-3.5" /></span>
      </a>
    </section>
  );
}

/** روابط preload للصورة الرئيسية (AVIF) لتحسين LCP */
export const heroPreload = [
  { href: imgUrl(productImages[0].file, 800, 'avif'), type: 'image/avif', imageSrcSet: imgSrcSet(productImages[0].file, 'avif'), imageSizes: '(max-width: 1024px) 92vw, 520px', fetchPriority: 'high' as const },
];
