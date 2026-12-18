import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Quote, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { SectionHeader } from './primitives';

type Testimonial = {
  id: string;
  author_name: string;
  author_role: string | null;
  quote_ar: string | null;
  quote_en: string | null;
  avatar_url: string | null;
  rating: number | null;
};

export function TestimonialsSection() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  // Only real, published testimonials are shown — no placeholder quotes.
  const [items, setItems] = useState<Testimonial[]>([]);

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('testimonials')
      .select('id, author_name, author_role, quote_ar, quote_en, avatar_url, rating')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .limit(6)
      .then(({ data }) => {
        if (!cancelled && data && data.length > 0) setItems(data as Testimonial[]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <section
      className="relative bg-background"
      aria-labelledby="testimonials-heading"
    >
      <div className="container">
        <div className="max-w-3xl mb-16" dir={isAr ? 'rtl' : 'ltr'}>
          <SectionHeader
            eyebrow={isAr ? 'شهادات موثوقة' : 'Trusted Voices'}
            size="md"
            dir={isAr ? 'rtl' : 'ltr'}
          >
            <span id="testimonials-heading">
              {isAr ? 'بشهادة ' : 'In our '}
              <span className={isAr ? 'text-gold-ink' : 'text-gold-ink italic'}>
                {isAr ? 'شركائنا' : "partners' words"}
              </span>
            </span>
          </SectionHeader>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" role="list">
          {items.slice(0, 3).map((t) => {
            const quote = (isAr ? t.quote_ar : t.quote_en) || t.quote_ar || t.quote_en || '';
            return (
              <li
                key={t.id}
                className="group relative bg-surface border border-border/40 rounded-sm p-8 transition-all duration-500 hover:border-gold/50 hover:shadow-luxe"
                dir={isAr ? 'rtl' : 'ltr'}
              >
                <Quote
                  aria-hidden
                  className="absolute top-6 end-6 w-8 h-8 text-gold/25 group-hover:text-gold/60 transition-colors"
                />
                {t.rating ? (
                  <div className="flex gap-0.5 mb-5" role="img" aria-label={isAr ? `التقييم ${t.rating} من 5` : `Rated ${t.rating} out of 5`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star
                        key={i}
                        aria-hidden
                        className="w-3.5 h-3.5 fill-gold text-gold-ink"
                      />
                    ))}
                  </div>
                ) : null}
                <blockquote className="text-foreground/90 leading-relaxed text-[15px] mb-8">
                  “{quote}”
                </blockquote>
                <footer className="pt-5 border-t border-border/50">
                  <div className="font-semibold text-foreground text-sm">
                    <bdi>{t.author_name}</bdi>
                  </div>
                  {t.author_role ? (
                    <div className="text-xs text-muted-foreground mt-0.5">
                      <bdi>{t.author_role}</bdi>
                    </div>
                  ) : null}
                </footer>
              </li>
            );
          })}
        </ul>

      </div>
    </section>
  );
}

export default TestimonialsSection;
