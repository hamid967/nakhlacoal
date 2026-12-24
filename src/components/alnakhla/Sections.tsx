import { Link } from 'react-router-dom';
import { TriangleAlert } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { waLinkProps } from '@/lib/brand';
import { trackQuote, trackWhatsApp } from '@/lib/track';
import {
  faq, features, hospitality, product, productImages, safetyNote, specsTable, trade,
} from '@/data/alNakhlaProduct';
import { featureIcons, PalmOrnament } from './icons';
import { NkPicture } from './NkPicture';
import { useReveal } from './useReveal';
import { tx } from '@/i18n/tx';

type Bi = { ar: string; en: string };
const pick = (isAr: boolean) => (b: Bi) => (isAr ? b.ar : tx(b.en));
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const pad = (n: number) => String(n).padStart(2, '0');

/* ─────────────── 08 — لماذا فحم النخلة؟ ─────────────── */
export function FeaturesSection({ isAr }: { isAr: boolean }) {
  const L = pick(isAr);
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="bg-background text-foreground" aria-labelledby="nk-features-title" id="features">
      <div className="container">
        <div className="mx-auto max-w-2xl space-y-4 text-center" dir={isAr ? 'rtl' : 'ltr'} data-reveal>
          <p className="eyebrow justify-center">{isAr ? 'المميزات' : tx('Features')}</p>
          <h2 id="nk-features-title" className="font-display text-foreground" style={{ fontSize: 'clamp(30px, 3.6vw, 52px)' }}>
            {isAr ? 'لماذا فحم النخلة؟' : tx('Why Al Nakhla?')}
          </h2>
          <p className="text-base leading-8 text-muted-foreground">
            {isAr ? 'تفاصيل صغيرة تصنع فرقًا في تجربة البخور' : tx('Small details that make a difference to the incense experience')}
          </p>
        </div>

        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5" role="list" dir={isAr ? 'rtl' : 'ltr'}>
          {features.map((f, i) => {
            const Icon = featureIcons[f.id];
            return (
              <li key={f.id} className="nk-feature" data-reveal style={d(i * 90)}>
                <span className="nk-feature-no" aria-hidden><bdi dir="ltr">{pad(i + 1)}</bdi></span>
                <span className="nk-feature-icon"><Icon className="h-9 w-9" /></span>
                <h3 className="font-display text-2xl text-foreground">{L(f.title)}</h3>
                <p className="text-sm leading-7 text-muted-foreground">{L(f.text)}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ─────────────── 09 — تجربة الضيافة ─────────────── */
export function HospitalitySection({ isAr }: { isAr: boolean }) {
  const L = pick(isAr);
  const ref = useReveal<HTMLElement>();
  const img = productImages.find((i) => i.id === hospitality.imageId) ?? productImages[0];
  return (
    <section ref={ref} className="nk-hosp relative isolate overflow-hidden bg-dark text-dark-foreground !py-0" aria-labelledby="nk-hosp-title">
      <div className="nk-hosp-grid">
        <div className="nk-hosp-copy space-y-5" dir={isAr ? 'rtl' : 'ltr'}>
          <p className="eyebrow" data-reveal>{isAr ? 'تجربة الضيافة' : tx('The hospitality experience')}</p>
          <h2 id="nk-hosp-title" className="font-display text-dark-foreground" data-reveal style={{ ...d(100), fontSize: 'clamp(36px, 4.8vw, 72px)', lineHeight: isAr ? 1.3 : 1.05 }}>
            {L(hospitality.title)}
          </h2>
          <p className="max-w-md text-base leading-8 text-dark-foreground/80 md:text-lg" data-reveal style={d(200)}>
            {L(hospitality.text)}
          </p>
        </div>
        {/* الصورة كاملة بنسبتها 1:1 بلا قص: المنتج والمبخرة ظاهران دائمًا؛ حافة الصورة تذوب في الخلفية الداكنة بجوار النص */}
        <div className="nk-hosp-media">
          <NkPicture file={img.file} alt={L(img.alt)} sizes="(max-width: 1024px) 100vw, 58vw" className="h-full w-full object-cover" />
          <div aria-hidden className="nk-hosp-shade" />
        </div>
      </div>
    </section>
  );
}

/* ─────────────── 10 — المواصفات ─────────────── */
export function SpecsSection({ isAr }: { isAr: boolean }) {
  const L = pick(isAr);
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="bg-secondary/40 text-foreground" aria-labelledby="nk-specs-title" id="specs">
      <div className="container grid gap-12 lg:grid-cols-[0.8fr_1.2fr]" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="space-y-5" data-reveal>
          <p className="eyebrow">{isAr ? 'التفاصيل' : tx('Details')}</p>
          <h2 id="nk-specs-title" className="font-display text-foreground" style={{ fontSize: 'clamp(30px, 3.6vw, 52px)' }}>
            {isAr ? 'مواصفات المنتج' : tx('Product specifications')}
          </h2>
          <p className="max-w-md text-base leading-8 text-muted-foreground">{L(product.seoParagraph)}</p>
        </div>

        <dl className="nk-specs-table" data-reveal style={d(120)}>
          {specsTable.map((r) => (
            <div key={r.label.en} className="nk-specs-row">
              <dt>{L(r.label)}</dt>
              <dd>{L(r.value)}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ─────────────── 11 — الأسئلة الشائعة + تنبيه الاستخدام الآمن ─────────────── */
export function FaqSection({ isAr }: { isAr: boolean }) {
  const L = pick(isAr);
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="bg-background text-foreground" aria-labelledby="nk-faq-title" id="faq">
      <div className="container max-w-3xl" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="space-y-4 text-center" data-reveal>
          <p className="eyebrow justify-center">{isAr ? 'الأسئلة الشائعة' : tx('FAQ')}</p>
          <h2 id="nk-faq-title" className="font-display text-foreground" style={{ fontSize: 'clamp(30px, 3.6vw, 52px)' }}>
            {isAr ? 'أسئلة عن فحم النخلة' : tx('Questions about Al Nakhla')}
          </h2>
        </div>

        <Accordion type="single" collapsible className="mt-10 border-t border-border" data-reveal>
          {faq.map((f, i) => (
            <AccordionItem key={f.q.en} value={`q${i}`} className="border-border">
              <AccordionTrigger className="min-h-14 gap-4 text-start text-base font-semibold text-foreground hover:no-underline md:text-lg">
                {L(f.q)}
              </AccordionTrigger>
              <AccordionContent className="text-base leading-8 text-muted-foreground">{L(f.a)}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <aside className="nk-safety mt-10" role="note" data-reveal>
          <TriangleAlert className="mt-1 h-6 w-6 shrink-0 text-gold-ink" aria-hidden />
          <div className="space-y-1">
            <h3 className="font-semibold text-foreground">{L(safetyNote.title)}</h3>
            <p className="text-sm leading-7 text-muted-foreground">{L(safetyNote.text)}</p>
          </div>
        </aside>
      </div>
    </section>
  );
}

/* ─────────────── 12 — الجملة والتوزيع ─────────────── */
export function TradeSection({ isAr }: { isAr: boolean }) {
  const L = pick(isAr);
  const ref = useReveal<HTMLElement>();
  return (
    <section ref={ref} className="nk-trade section-dark relative isolate overflow-hidden text-dark-foreground" aria-labelledby="nk-trade-title">
      <PalmOrnament aria-hidden className="pointer-events-none absolute -bottom-16 end-[2%] h-[120%] text-gold/[0.10]" />
      <div className="container relative" dir={isAr ? 'rtl' : 'ltr'}>
        <div className="max-w-2xl space-y-5" data-reveal>
          <p className="eyebrow">{isAr ? 'للتجار والموزعين' : tx('For trade partners')}</p>
          <h2 id="nk-trade-title" className="font-display text-dark-foreground" style={{ fontSize: 'clamp(32px, 4.2vw, 60px)', lineHeight: isAr ? 1.3 : 1.05 }}>
            {L(trade.title)}
          </h2>
          <p className="text-base leading-8 text-dark-foreground/80 md:text-lg">{L(trade.text)}</p>
          <div className="flex flex-wrap gap-3 pt-3">
            <Link to="/quote" onClick={() => trackQuote('wholesale')} className="btn-gold">
              {isAr ? 'طلب عرض سعر' : tx('Request a quote')}
            </Link>
            <a {...waLinkProps('wholesale')} onClick={() => trackWhatsApp('alnakhla_trade')} className="btn-ghost-gold">
              {isAr ? 'تواصل مع المبيعات' : tx('Contact sales')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
