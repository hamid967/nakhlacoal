import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { COCONUT_ORIGINAL_LIST } from '@/data/coconutOriginalGallery';
import { trademarks } from '@/data/trademarks';
import { useTranslation } from 'react-i18next';
import { tx } from '@/i18n/tx';

export default function Uses() {
  useTranslation(); // re-render when the language changes
  const usageCards = COCONUT_ORIGINAL_LIST.filter((p) => p.id !== 'main');

  return (
    <>
      <SEO
        title={tx("الاستخدامات | فحم النخلة الأصلي")}
        description={tx("استخدامات فحم النخلة الأصلي 100% من قشر جوز الهند: البخور والعود، الشيشة والمعسل، الشواء والرحلات، الطهي التقليدي والبطيء، التجمعات العائلية، والمطاعم والمقاهي.")}
        path="/uses"
      />
      <PageHero
        eyebrow={tx("فحم يستعمل لجميع الأغراض")}
        title={tx("استخدامات فحم النخلة الأصلي")}
        subtitle={tx("فحم طبيعي 100% من قشر جوز الهند — من جلسات الشيشة والبخور والعود إلى الشواء الخارجي والطهي التقليدي والمطاعم.")}
      />
      <section className="container mx-auto px-6 section-tight">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {usageCards.map((u, i) => (
            <motion.article
              key={u.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className="group flex flex-col overflow-hidden rounded-2xl border border-gold/25 bg-card shadow-soft transition-all hover:-translate-y-1 hover:border-gold/60 hover:shadow-card"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-obsidian">
                <img
                  src={u.src}
                  alt={tx(u.labelAr)}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain transition-transform duration-700 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="font-serif text-xl font-bold text-foreground">{tx(u.labelAr)}</h3>
                <p className="mt-0.5 text-[11px] uppercase tracking-[0.2em] text-gold-ink">{tx(u.labelEn)}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{tx(u.descAr)}</p>
              </div>
            </motion.article>
          ))}
        </div>

        {/* Official Trademarks Strip */}
        <div className="mt-16 rounded-2xl border border-gold/20 bg-surface p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <h2 className="font-serif text-2xl text-foreground">{tx("علاماتنا التجارية المسجلة")}</h2>
            <Link to="/trademarks" className="text-sm font-semibold text-gold-ink underline underline-offset-4">{tx("عرض تفاصيل التسجيل والشهادات")}</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {trademarks.map((tm) => (
              <div key={tm.id} className="rounded-xl border border-border bg-ivory p-4 flex flex-col items-center text-center">
                <img
                  src={tm.image}
                  alt={tx(tm.nameAr)}
                  loading="lazy"
                  decoding="async"
                  className="h-24 w-24 object-contain"
                />
                <span className="mt-3 text-sm font-bold text-stone-900">{tx(tm.nameAr)}</span>
                <span className="text-[11px] font-mono text-stone-500">{tx(tm.registrationNo)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
