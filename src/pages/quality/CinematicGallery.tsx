import { motion } from 'framer-motion';
import { NkPicture } from '@/components/alnakhla/NkPicture';
import { SectionHeader } from '@/components/ui-lux';
import { useTranslation } from 'react-i18next';
import { tx } from '@/i18n/tx';

export default function CinematicGallery() {
  useTranslation(); // re-render when the language changes
  const shots = [
    {
      file: 'al-nakhla-01-main',
      title: tx('العبوة الأصلية المسجلة'),
      sub: tx('فحم النخلة للبخور · 80 قرصاً'),
      tag: 'ORIGINAL',
    },
    {
      file: 'al-nakhla-02-details',
      title: tx('تفاصيل الأقراص والتغليف'),
      sub: tx('لفائف محكمة الإغلاق تحمي من الرطوبة'),
      tag: 'DETAILS',
    },
    {
      file: 'al-nakhla-03-lifestyle',
      title: tx('أداء الاحتراق في المجلس'),
      sub: tx('اشتعال سريع وثبات حرارة لنقاء العود'),
      tag: 'MAJLIS',
    },
  ];
  return (
    <section className="section bg-dark">
      <div className="container">
        <SectionHeader eyebrow={tx("صور المنتج الحقيقية")} title={tx("لقطات أصلية لفحم النخلة للبخور")} />
        <div className="grid md:grid-cols-3 gap-6">
          {shots.map((s, i) => (
            <motion.figure
              key={s.tag}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.9, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -8 }}
              className="glass-card glass-dark group relative overflow-hidden rounded-2xl"
            >
              <div className="relative aspect-square overflow-hidden">
                <NkPicture
                  file={s.file}
                  alt={tx(s.title)}
                  sizes="(min-width: 1280px) 420px, (min-width: 768px) 33vw, 100vw"
                  className="absolute inset-0 w-full h-full object-cover transition-transform [transition-duration:1400ms] ease-out group-hover:scale-[1.06]"
                />
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(0,0,0,0.6)_100%)]" />
                <span className="glass-strip glass-dark absolute top-4 left-4 text-[10px] tracking-[0.3em] px-2.5 py-1 rounded-full text-gold-hi">
                  {tx(s.tag)} · 0{i + 1}
                </span>
              </div>
              <figcaption className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black via-black/75 to-transparent">
                <div className="font-arabic text-xl text-background font-bold">{tx(s.title)}</div>
                <div className="font-arabic text-sm text-gold-hi/90 mt-1">{tx(s.sub)}</div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
