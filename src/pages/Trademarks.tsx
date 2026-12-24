import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ZoomIn, ZoomOut, RotateCcw, FileText, Shield, X, ChevronLeft, ChevronRight, Package, FlaskConical, Info, Globe2, MessageCircle } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Helmet } from 'react-helmet-async';
import { SEO } from '@/components/SEO';
import { PageHero } from '@/components/PageHero';
import { trademarks } from '@/data/trademarks';
import { useTranslation } from 'react-i18next';
import { tx } from '@/i18n/tx';

const RELATED = [
  { to: '/products', icon: Package, title: 'المنتجات', desc: 'تصفّح فحم المعسل وفحم البخور بكل العلامات' },
  { to: '/quality', icon: FlaskConical, title: 'الجودة والاعتمادات', desc: 'تقارير المختبر ومعايير الإنتاج' },
  { to: '/about', icon: Info, title: 'من نحن', desc: 'قصة مؤسسة محمد عبدالله باعشن منذ 1434هـ' },
  { to: '/export', icon: Globe2, title: 'التصدير B2B', desc: 'شروط دولية وطلب عرض سعر للمصدّرين' },
  { to: '/contact', icon: MessageCircle, title: 'تواصل معنا', desc: 'أرسل استفسارك مباشرة عبر نموذج التواصل' },
];

export default function Trademarks() {
  useTranslation(); // re-render when the language changes
  const [active, setActive] = useState<number | null>(null);
  const [zoom, setZoom] = useState(1);

  const current = active !== null ? trademarks[active] : null;

  const next = () => { if (active !== null) { setActive((active + 1) % trademarks.length); setZoom(1); } };
  const prev = () => { if (active !== null) { setActive((active - 1 + trademarks.length) % trademarks.length); setZoom(1); } };

  const indexItems = useMemo(() => trademarks.map((t, i) => ({ i, t })), []);

  return (
    <>
      <SEO
        title={tx("العلامات التجارية المسجلة | فحم النخلة، نخلان، المركاز، النخلتين، باعشن")}
        description={tx("خمس علامات تجارية سعودية مسجلة رسمياً لدى الهيئة السعودية للملكية الفكرية لمؤسسة محمد عبدالله باعشن التجارية — فحم النخلة، نخلان، المركاز، النخلتين، وباعشن، مع أرقام التسجيل وتواريخ الحماية.")}
        path="/trademarks"
        jsonLd={{
          '@context': 'https://schema.org',
          '@graph': [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://alnakhlacoal.com/' },
                { '@type': 'ListItem', position: 2, name: 'العلامات التجارية', item: 'https://alnakhlacoal.com/trademarks' },
              ],
            },
            {
              '@type': 'CollectionPage',
              name: 'العلامات التجارية المسجلة — فحم النخلة',
              url: 'https://alnakhlacoal.com/trademarks',
              inLanguage: 'ar',
              about: trademarks.map((t) => ({
                '@type': 'Brand',
                name: t.nameAr,
                alternateName: t.nameEn,
                identifier: t.registrationNo,
              })),
            },
          ],
        }}
      />
      <Helmet>
        <meta property="og:locale" content="ar_SA" />
        <meta property="og:locale:alternate" content="en_US" />
        <meta property="og:site_name" content="فحم النخلة | Palm Charcoal" />
        <meta property="article:section" content="Trademarks" />
        <meta name="keywords" content="فحم النخلة, Palm Charcoal, نخلان, المركاز, النخلتين, باعشن, علامات تجارية سعودية, الهيئة السعودية للملكية الفكرية, SAIP" />
      </Helmet>
      <PageHero number={5}
        eyebrow={tx("ملكية فكرية موثقة")}
        title={tx("العلامات التجارية المسجلة")}
        subtitle={tx("خمس علامات تجارية مسجلة رسمياً لدى الهيئة السعودية للملكية الفكرية — تشمل فحم النخلة، نخلان، المركاز، النخلتين، وباعشن.")}
      />

      <section className="container mx-auto px-6 section-tight">
        <div className="grid lg:grid-cols-[260px,1fr] gap-10">
          {/* Index */}
          <aside className="lg:sticky lg:top-24 self-start">
            <h3 className="font-serif text-2xl text-emerald mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-gold-ink" />{' '}{tx("الفهرس")}</h3>
            <ol className="space-y-2 text-sm">
              {indexItems.map(({ i, t }) => (
                <li key={t.id}>
                  <button
                    onClick={() => { setActive(i); setZoom(1); }}
                    className="w-full text-right px-3 py-2 rounded-lg border border-gold/20 hover:border-gold/60 hover:bg-gold/5 transition flex justify-between gap-2"
                  >
                    <span className="text-muted-foreground tabular-nums">{i + 1}.</span>
                    <span className="flex-1 text-foreground">{tx(t.nameAr)}</span>
                    <span className="text-xs text-gold-ink tabular-nums">{tx(t.registrationNo)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </aside>

          {/* Cards */}
          <div className="grid sm:grid-cols-2 gap-6">
            {trademarks.map((t, i) => (
              <motion.article
                key={t.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className="clay-card rounded-2xl overflow-hidden hover:border-gold/60 hover:shadow-gold transition"
              >
                <button
                  type="button"
                  onClick={() => { setActive(i); setZoom(1); }}
                  className="block w-full h-36 sm:h-40 bg-cream relative group overflow-hidden cursor-zoom-in"
                >
                  <img
                    decoding="async"
                    src={t.image}
                    alt={tx(t.nameAr)}
                    className="w-full h-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-125"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-emerald/0 group-hover:bg-emerald/10 transition flex items-end justify-end p-2.5">
                    <span className="opacity-85 group-hover:opacity-100 transition px-2.5 py-1 rounded-full bg-emerald text-cream text-[11px] flex items-center gap-1">
                      <ZoomIn className="w-3.5 h-3.5" />{' '}{tx("تكبير")}</span>
                  </div>
                </button>
                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-xl text-emerald">{tx(t.nameAr)}</h4>
                      <p className="text-xs text-muted-foreground">{tx(t.nameEn)}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded-full bg-gold/15 text-gold-ink whitespace-nowrap">
                      <Shield className="w-3 h-3" /> {tx(t.niceClass)}
                    </span>
                  </div>
                  <dl className="text-xs grid grid-cols-2 gap-y-1.5 gap-x-3">
                    <dt className="text-muted-foreground">{tx("رقم التسجيل")}</dt>
                    <dd className="font-mono text-gold-ink">{tx(t.registrationNo)}</dd>
                    <dt className="text-muted-foreground">{tx("تاريخ الإيداع")}</dt>
                    <dd className="tabular-nums">{tx(t.filedHijri)}</dd>
                    <dt className="text-muted-foreground">{tx("انتهاء الحماية")}</dt>
                    <dd className="tabular-nums">{tx(t.expiresHijri)}</dd>
                  </dl>
                  <div className="flex gap-1.5 pt-1">
                    {t.colors.map((c) => (
                      <span key={c} title={tx(c)} className="w-5 h-5 rounded-full border border-black/10" style={{ background: c }} />
                    ))}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Links */}
      <section className="container mx-auto px-6 pb-20">
        <div className="rounded-2xl border border-gold/20 bg-emerald/5 p-8">
          <h3 className="font-serif text-2xl text-emerald mb-2">{tx("روابط سريعة")}</h3>
          <p className="text-sm text-muted-foreground mb-6">{tx("انتقل إلى الصفحات ذات الصلة بسجل علاماتنا التجارية ومنتجاتنا.")}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {RELATED.map(({ to, icon: Icon, title, desc }) => (
              <Link
                key={to}
                to={to}
                className="clay-card group flex items-start gap-3 p-4 rounded-xl hover:border-gold/60 hover:shadow-gold transition"
              >
                <span className="shrink-0 w-10 h-10 rounded-lg bg-emerald/10 text-emerald flex items-center justify-center group-hover:bg-emerald group-hover:text-cream transition">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="text-right">
                  <p className="font-serif text-lg text-emerald">{tx(title)}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{tx(desc)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Zoom Dialog */}
      <Dialog open={active !== null} onOpenChange={(o) => { if (!o) { setActive(null); setZoom(1); } }}>
        <DialogContent className="max-w-5xl p-0 bg-rich-black border-gold/40 overflow-hidden">
          {current && (
            <div className="grid md:grid-cols-[1fr,300px]">
              {/* Viewer */}
              <div
                className="relative bg-cream min-h-[60vh] max-h-[80vh] overflow-auto flex items-center justify-center cursor-zoom-in"
                onWheel={(e) => {
                  e.preventDefault();
                  const delta = e.deltaY < 0 ? 0.25 : -0.25;
                  setZoom((z) => Math.max(0.75, Math.min(4, Math.round((z + delta) * 100) / 100)));
                }}
                onClick={(e) => {
                  if (e.target === e.currentTarget) return;
                  setZoom((z) => (z === 1 ? 2 : 1));
                }}
              >
                <img decoding="async" loading="lazy"
                  src={current.image}
                  alt={tx(current.nameAr)}
                  style={{ transform: `scale(${zoom})`, transformOrigin: 'center center', transition: 'transform 0.25s' }}
                  className="max-w-full max-h-full object-contain select-none"
                />
                <div className="absolute top-3 left-3 flex gap-2">
                  <button onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} className="p-2 rounded-full bg-rich-black/70 text-cream hover:bg-emerald"><ZoomOut className="w-4 h-4" /></button>
                  <button onClick={() => setZoom(1)} className="p-2 rounded-full bg-rich-black/70 text-cream hover:bg-emerald"><RotateCcw className="w-4 h-4" /></button>
                  <button onClick={() => setZoom((z) => Math.min(4, z + 0.25))} className="p-2 rounded-full bg-rich-black/70 text-cream hover:bg-emerald"><ZoomIn className="w-4 h-4" /></button>
                  <span className="px-3 py-1.5 rounded-full bg-rich-black/70 text-gold-ink text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
                </div>
                <button onClick={prev} className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-rich-black/70 text-cream hover:bg-emerald"><ChevronLeft className="w-5 h-5" /></button>
                <button onClick={next} className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-rich-black/70 text-cream hover:bg-emerald"><ChevronRight className="w-5 h-5" /></button>
              </div>
              {/* Meta */}
              <div className="p-6 bg-rich-black text-cream space-y-4 overflow-y-auto max-h-[80vh]">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-serif text-2xl text-gold-ink">{tx(current.nameAr)}</h3>
                    <p className="text-xs text-cream/60">{tx(current.nameEn)}</p>
                  </div>
                  <button onClick={() => { setActive(null); setZoom(1); }} className="p-1.5 rounded-full hover:bg-cream/10"><X className="w-4 h-4" /></button>
                </div>
                <div className="text-xs space-y-2 border-y border-cream/10 py-3">
                  <Row k="رقم التسجيل" v={current.registrationNo} mono />
                  <Row k="الفئة" v={current.niceClass} />
                  <Row k="تاريخ الإيداع" v={current.filedHijri} />
                  <Row k="تاريخ التسجيل" v={current.registeredHijri} />
                  <Row k="انتهاء الحماية" v={current.expiresHijri} />
                  <Row k="الدولة" v={current.countryAr} />
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-gold/80 mb-1">{tx("السلع والخدمات")}</p>
                  <p className="text-xs leading-relaxed">{tx(current.goodsAr)}</p>
                </div>
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-gold/80 mb-1">{tx("الوصف")}</p>
                  <p className="text-xs leading-relaxed">{tx(current.descriptionAr)}</p>
                </div>
                <div className="flex gap-2 pt-2">
                  {current.colors.map((c) => (
                    <span key={c} className="w-6 h-6 rounded-full border border-cream/20" style={{ background: c }} title={tx(c)} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  useTranslation(); // re-render when the language changes
  return (
    <div className="flex justify-between gap-3">
      <span className="text-cream/50">{tx(k)}</span>
      <span className={mono ? 'font-mono text-gold-ink' : 'text-cream'}>{tx(v)}</span>
    </div>
  );
}
