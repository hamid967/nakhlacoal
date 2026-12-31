import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpLeft,
  BadgePercent,
  Building2,
  Compass,
  ExternalLink,
  FlaskConical,
  Maximize2,
  Package,
  RotateCcw,
  Send,
  ShieldCheck,
  Truck,
  WifiOff,
  X,
} from 'lucide-react';
import guideAvatar from '@/assets/images/palm_guide_icon_v2_1798728112361.webp';
import {
  GUIDE_DISCOUNT_LADDER,
  QUICK_GUIDE_TOPICS,
  SITE_DIRECTORY,
  SITE_GUIDE_GROUPS,
  answerGuideQuery,
  getAllGuideProducts,
  getPageContextTip,
  getWelcomeReply,
  type GuideProductCard,
  type GuideReply,
  type SitePageEntry,
} from '@/lib/offlineGuide';
import { trademarks } from '@/data/trademarks';
import { brand, waLink } from '@/lib/brand';

type GuideTab = 'guide' | 'products' | 'site';

interface GuideTurn {
  id: string;
  role: 'user' | 'guide';
  text?: string;
  reply?: GuideReply;
}

interface OfflineGuideWidgetProps {
  open: boolean;
  onClose: () => void;
  initialQuery?: string | null;
  onClearInitialQuery?: () => void;
}

/** Safe inline bold formatter (`**text**`) with zero raw HTML injection. */
function renderFormattedParagraph(text: string) {
  return text.split('\n').map((line, lineIdx) => {
    if (!line.trim()) return <div key={lineIdx} className="h-1.5" />;
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return (
      <p key={lineIdx} className="leading-relaxed">
        {parts.map((part, i) =>
          part.startsWith('**') && part.endsWith('**') ? (
            <strong key={i} className="font-semibold text-foreground">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <span key={i}>{part}</span>
          )
        )}
      </p>
    );
  });
}

function ProductMiniCard({
  product,
  isAr,
  onNavigate,
}: {
  product: GuideProductCard;
  isAr: boolean;
  onNavigate: () => void;
}) {
  return (
    <div className="group rounded-2xl border border-gold/25 bg-card p-3 transition hover:border-gold/65 hover:shadow-md">
      <div className="flex gap-3">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-gold/25 bg-muted">
          <img
            src={product.image}
            alt={isAr ? product.nameAr : product.nameEn}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        </div>
        <div className="min-w-0 flex-1 flex flex-col justify-between">
          <div>
            <h4 className="text-[13px] font-bold text-foreground leading-snug line-clamp-2">
              {isAr ? product.nameAr : product.nameEn}
            </h4>
            <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
              {isAr ? product.taglineAr : product.taglineEn}
            </p>
          </div>
          <div className="text-[11px] font-bold text-gold-ink mt-1 truncate">
            {isAr ? product.priceSummaryAr : product.priceSummaryEn}
          </div>
        </div>
      </div>

      <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl bg-muted/65 px-2.5 py-1.5 text-[10px] text-center">
        <div>
          <div className="text-muted-foreground">{isAr ? 'الاحتراق' : 'Burn'}</div>
          <div dir="ltr" className="font-bold text-foreground">{product.burn}</div>
        </div>
        <div className="border-x border-border/70">
          <div className="text-muted-foreground">{isAr ? 'الرماد' : 'Ash'}</div>
          <div dir="ltr" className="font-bold text-foreground">{product.ash}</div>
        </div>
        <div>
          <div className="text-muted-foreground">{isAr ? 'الكربون' : 'Carbon'}</div>
          <div dir="ltr" className="font-bold text-foreground">{product.carbon}</div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <Link
          to={product.to}
          onClick={onNavigate}
          className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl border border-gold/40 bg-gold/10 px-2.5 py-1.5 text-[11px] font-semibold text-gold-ink hover:bg-gold/20 transition"
        >
          {isAr ? 'التفاصيل' : 'Details'}
          <ArrowUpLeft className="h-3 w-3" />
        </Link>
        <Link
          to={`/quote?product=${product.slug}`}
          onClick={onNavigate}
          className="flex-1 inline-flex items-center justify-center rounded-xl bg-jade px-2.5 py-1.5 text-[11px] font-semibold text-ivory hover:opacity-90 transition"
        >
          {isAr ? 'عرض سعر' : 'Quote'}
        </Link>
      </div>
    </div>
  );
}

export function OfflineGuideWidget({
  open,
  onClose,
  initialQuery,
  onClearInitialQuery,
}: OfflineGuideWidgetProps) {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const [tab, setTab] = useState<GuideTab>('guide');
  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<GuideTurn[]>(() => [
    { id: 'welcome-init', role: 'guide', reply: getWelcomeReply() },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  const allProducts = useMemo(() => getAllGuideProducts(), []);
  const contextTip = useMemo(() => getPageContextTip(pathname), [pathname]);

  const ask = (raw: string) => {
    const clean = raw.trim();
    if (!clean) return;
    const reply = answerGuideQuery(clean);
    const stamp = Date.now().toString(36);
    setTab('guide');
    setTurns((prev) => [
      ...prev,
      { id: `u-${stamp}`, role: 'user', text: clean },
      { id: `g-${stamp}`, role: 'guide', reply },
    ]);
    setInput('');
  };

  useEffect(() => {
    if (open && initialQuery?.trim()) {
      ask(initialQuery);
      onClearInitialQuery?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialQuery]);

  useEffect(() => {
    if (!open || tab !== 'guide' || turns.length <= 1) return;
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns, open, tab]);

  const reset = () => {
    setTurns([{ id: `welcome-${Date.now()}`, role: 'guide', reply: getWelcomeReply() }]);
    setTab('guide');
  };

  if (!open) return null;

  const groupedDirectory = (Object.keys(SITE_GUIDE_GROUPS) as SitePageEntry['group'][]).map(
    (group) => ({
      group,
      meta: SITE_GUIDE_GROUPS[group],
      entries: SITE_DIRECTORY.filter((entry) => entry.group === group),
    })
  );

  const hasConversation = turns.length > 1;

  const welcomeShortcuts = [
    {
      id: 'products',
      labelAr: 'تصفح المنتجات (6)',
      labelEn: 'Products (6)',
      subAr: 'المواصفات والأسعار',
      subEn: 'Specs & prices',
      Icon: Package,
      onClick: () => setTab('products'),
    },
    {
      id: 'prices',
      labelAr: 'الأسعار والخصومات',
      labelEn: 'Prices & Discounts',
      subAr: 'حتى 15% للجملة',
      subEn: 'Up to 15% bulk off',
      Icon: BadgePercent,
      onClick: () => ask(isAr ? 'ما هي الأسعار وخصومات الجملة؟' : 'What are the prices and wholesale discounts?'),
    },
    {
      id: 'specs',
      labelAr: 'المواصفات الفنية',
      labelEn: 'Lab Benchmarks',
      subAr: 'الرطوبة والرماد والكربون',
      subEn: 'Moisture, ash & carbon',
      Icon: FlaskConical,
      onClick: () => ask(isAr ? 'ما هي المواصفات الفنية ونسبة الرماد؟' : 'What are the technical specs?'),
    },
    {
      id: 'ordering',
      labelAr: 'الطلب والشحن',
      labelEn: 'Order & Shipping',
      subAr: 'عرض سعر ودفع خارجي',
      subEn: 'Quote & offline payment',
      Icon: Truck,
      onClick: () => ask(isAr ? 'كيف أطلب وما هي خيارات الدفع والشحن؟' : 'How do I order and what are payment & shipping options?'),
    },
  ];

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      role="dialog"
      aria-label={isAr ? 'مرشد فحم النخلة — دليل أوفلاين' : 'Palm Charcoal Offline Guide'}
      className="fixed bottom-24 end-6 z-50 w-[420px] max-w-[calc(100vw-2rem)] h-[640px] max-h-[calc(100dvh-7rem)] flex flex-col rounded-3xl border border-gold/45 bg-background shadow-[0_28px_80px_-14px_rgba(10,24,18,0.62)] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200"
    >
      {/* Header with subtle gold radial halo */}
      <div className="relative bg-jade text-ivory px-4 py-3.5 border-b border-gold/30 flex items-center gap-3 shrink-0 overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-10 -start-10 h-32 w-32 rounded-full bg-gold/20 blur-2xl"
        />
        <div className="relative h-14 w-14 shrink-0 rounded-full p-[2px] bg-gradient-to-br from-gold-hi via-gold to-gold/45 shadow-lg">
          <img
            src={guideAvatar}
            alt={isAr ? 'مرشد فحم النخلة' : 'Palm Charcoal Guide'}
            className="h-full w-full rounded-full object-cover object-top bg-jade"
          />
          <span
            aria-hidden
            className="absolute bottom-0 end-0 h-3.5 w-3.5 rounded-full bg-emerald-400 ring-2 ring-jade"
          />
        </div>
        <div className="relative min-w-0 flex-1">
          <h2 className="text-[15px] font-bold leading-tight truncate">
            {isAr ? 'مرشد فحم النخلة' : 'Palm Charcoal Guide'}
          </h2>
          <p className="text-[11px] text-ivory/80 flex items-center gap-1.5 mt-1 truncate">
            <WifiOff className="h-3 w-3 text-gold-hi shrink-0" />
            <span>
              {isAr ? 'دليل تفاعلي أوفلاين · إجابة فورية' : 'Offline interactive guide · Instant'}
            </span>
          </p>
        </div>
        <div className="relative flex items-center gap-1">
          {hasConversation && (
            <button
              type="button"
              onClick={reset}
              title={isAr ? 'محادثة جديدة' : 'Reset guide'}
              aria-label={isAr ? 'محادثة جديدة' : 'Reset guide'}
              className="h-8 w-8 rounded-xl grid place-items-center text-ivory/80 hover:text-gold-hi hover:bg-white/10 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <Link
            to="/assistant"
            onClick={onClose}
            title={isAr ? 'فتح الصفحة الكاملة' : 'Open full guide page'}
            aria-label={isAr ? 'فتح الصفحة الكاملة' : 'Open full guide page'}
            className="h-8 w-8 rounded-xl grid place-items-center text-ivory/80 hover:text-gold-hi hover:bg-white/10 transition"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق المرشد' : 'Close guide'}
            className="h-8 w-8 rounded-xl grid place-items-center text-ivory/80 hover:text-gold-hi hover:bg-white/10 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-3 border-b border-border bg-card px-2.5 py-2 gap-1.5 shrink-0">
        {(
          [
            { id: 'guide', labelAr: 'التوجيه', labelEn: 'Guide', Icon: Compass },
            { id: 'products', labelAr: `المنتجات (${allProducts.length})`, labelEn: `Products (${allProducts.length})`, Icon: Package },
            { id: 'site', labelAr: 'دليل الموقع', labelEn: 'Site Guide', Icon: Building2 },
          ] as const
        ).map(({ id, labelAr, labelEn, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-[11px] font-semibold transition-all ${
                active
                  ? 'bg-jade text-ivory shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{isAr ? labelAr : labelEn}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {tab === 'guide' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {contextTip && (
              <div className="rounded-2xl border border-gold/40 bg-gold/10 px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-gold-ink truncate">
                    {isAr ? contextTip.titleAr : contextTip.titleEn}
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug truncate">
                    {isAr ? contextTip.bodyAr : contextTip.bodyEn}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => ask(isAr ? contextTip.queryAr : contextTip.queryEn)}
                  className="shrink-0 rounded-xl bg-jade px-2.5 py-1.5 text-[11px] font-semibold text-ivory hover:opacity-90 transition"
                >
                  {isAr ? 'التفاصيل' : 'Details'}
                </button>
              </div>
            )}

            {/* Showcase Welcome Card when conversation just started */}
            {!hasConversation ? (
              <div className="space-y-3">
                <div className="rounded-2xl border border-gold/30 bg-card p-4 text-center space-y-2.5 shadow-sm">
                  <div className="mx-auto h-20 w-20 rounded-full p-[2.5px] bg-gradient-to-br from-gold-hi via-gold to-gold/45 shadow-md">
                    <img
                      src={guideAvatar}
                      alt={isAr ? 'مرشد فحم النخلة' : 'Palm Charcoal Guide'}
                      className="h-full w-full rounded-full object-cover object-top bg-jade"
                    />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-foreground">
                      {isAr ? 'حياك الله في فحم النخلة!' : 'Welcome to Palm Charcoal!'}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {isAr
                        ? 'أساعدك فورياً ودون إنترنت في معرفة كل المنتجات، المواصفات المعتمدة، أسعار الجملة، وطريقة الطلب.'
                        : 'I run offline inside the site to share official products, lab specs, bulk prices, and ordering details.'}
                    </p>
                  </div>
                </div>

                {/* 2x2 Visual Shortcut Cards */}
                <div className="grid grid-cols-2 gap-2">
                  {welcomeShortcuts.map(({ id, labelAr, labelEn, subAr, subEn, Icon, onClick }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={onClick}
                      className="group rounded-2xl border border-border bg-card p-3 text-start transition hover:border-gold/65 hover:bg-gold/5 hover:shadow-sm"
                    >
                      <span className="h-8 w-8 rounded-xl bg-jade text-gold-hi grid place-items-center mb-2 transition-transform group-hover:scale-105">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="text-xs font-bold text-foreground leading-tight">
                        {isAr ? labelAr : labelEn}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {isAr ? subAr : subEn}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Quick product & topic chips */}
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold text-muted-foreground px-0.5">
                    {isAr ? 'أسئلة ومنتجات سريعة' : 'Quick topics'}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_GUIDE_TOPICS.map((topic) => (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => ask(isAr ? topic.queryAr : topic.queryEn)}
                        className="rounded-full border border-gold/30 bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-gold hover:bg-gold/10 transition"
                      >
                        {isAr ? topic.labelAr : topic.labelEn}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Compact quick chips strip during active conversation */}
                <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                  {QUICK_GUIDE_TOPICS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => ask(isAr ? topic.queryAr : topic.queryEn)}
                      className="shrink-0 rounded-full border border-gold/30 bg-card px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-gold hover:bg-gold/10 transition"
                    >
                      {isAr ? topic.labelAr : topic.labelEn}
                    </button>
                  ))}
                </div>

                {/* Turns */}
                <div className="space-y-3">
                  {turns.map((turn) =>
                    turn.role === 'user' ? (
                      <div key={turn.id} className="flex justify-end">
                        <div className="max-w-[85%] rounded-2xl rounded-ee-sm bg-jade px-3.5 py-2 text-xs text-ivory leading-relaxed shadow-sm">
                          {turn.text}
                        </div>
                      </div>
                    ) : (
                      turn.reply && (
                        <div key={turn.id} className="flex items-start gap-2.5">
                          <img
                            src={guideAvatar}
                            alt=""
                            className="h-8 w-8 shrink-0 rounded-full object-cover object-top ring-1 ring-gold/60 mt-0.5 bg-jade"
                          />
                          <div className="min-w-0 flex-1 rounded-2xl rounded-ss-sm border border-border bg-card p-3 space-y-2.5 shadow-sm">
                            <div className="text-[13px] font-bold text-gold-ink">
                              {isAr ? turn.reply.titleAr : turn.reply.titleEn}
                            </div>
                            <div className="text-xs text-muted-foreground space-y-1">
                              {renderFormattedParagraph(isAr ? turn.reply.bodyAr : turn.reply.bodyEn)}
                            </div>

                            {turn.reply.facts && turn.reply.facts.length > 0 && (
                              <dl className="grid grid-cols-1 gap-1 rounded-xl border border-gold/20 bg-background/70 p-2.5">
                                {turn.reply.facts.map((fact, idx) => (
                                  <div
                                    key={idx}
                                    className="flex items-start justify-between gap-2 text-[11px] border-b border-border/50 last:border-b-0 pb-1 last:pb-0"
                                  >
                                    <dt className="text-muted-foreground shrink-0">
                                      {isAr ? fact.labelAr : fact.labelEn}
                                    </dt>
                                    <dd
                                      dir={fact.ltr ? 'ltr' : undefined}
                                      className="font-semibold text-foreground text-end break-words"
                                    >
                                      {isAr ? fact.valueAr : fact.valueEn}
                                    </dd>
                                  </div>
                                ))}
                              </dl>
                            )}

                            {turn.reply.products && turn.reply.products.length > 0 && (
                              <div className="space-y-2">
                                {turn.reply.products.map((product) => (
                                  <ProductMiniCard
                                    key={product.slug}
                                    product={product}
                                    isAr={isAr}
                                    onNavigate={onClose}
                                  />
                                ))}
                              </div>
                            )}

                            {turn.reply.links && turn.reply.links.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {turn.reply.links.map((link) =>
                                  link.external ? (
                                    <a
                                      key={link.to}
                                      href={link.to}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1 rounded-xl border border-gold/35 bg-gold/10 px-2.5 py-1 text-[11px] font-semibold text-gold-ink hover:bg-gold/20 transition"
                                    >
                                      <span>{isAr ? link.labelAr : link.labelEn}</span>
                                      <ExternalLink className="h-3 w-3" />
                                    </a>
                                  ) : (
                                    <Link
                                      key={link.to}
                                      to={link.to}
                                      onClick={onClose}
                                      className="inline-flex items-center gap-1 rounded-xl border border-gold/35 bg-gold/10 px-2.5 py-1 text-[11px] font-semibold text-gold-ink hover:bg-gold/20 transition"
                                    >
                                      <span>{isAr ? link.labelAr : link.labelEn}</span>
                                      <ArrowUpLeft className="h-3 w-3" />
                                    </Link>
                                  )
                                )}
                              </div>
                            )}

                            {(isAr ? turn.reply.suggestionsAr : turn.reply.suggestionsEn)?.length ? (
                              <div className="flex flex-wrap gap-1 pt-1.5 border-t border-border/60">
                                {(isAr ? turn.reply.suggestionsAr : turn.reply.suggestionsEn)!.map(
                                  (s) => (
                                    <button
                                      key={s}
                                      type="button"
                                      onClick={() => ask(s)}
                                      className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-medium text-foreground hover:bg-gold/15 transition"
                                    >
                                      {s}
                                    </button>
                                  )
                                )}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      )
                    )
                  )}
                </div>
              </>
            )}
            <div ref={endRef} />
          </div>
        )}

        {tab === 'products' && (
          <div className="space-y-2.5 animate-in fade-in duration-150">
            <p className="text-[11px] text-muted-foreground px-0.5">
              {isAr
                ? 'جميع منتجات فحم النخلة الرسمية مع المواصفات المعتمدة والأسعار الاسترشادية:'
                : 'All official Palm Charcoal lines with verified specs and indicative prices:'}
            </p>
            {allProducts.map((product) => (
              <ProductMiniCard
                key={product.slug}
                product={product}
                isAr={isAr}
                onNavigate={onClose}
              />
            ))}
            <Link
              to="/compare"
              onClick={onClose}
              className="btn-gold w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
            >
              {isAr ? 'مقارنة جميع المنتجات' : 'Compare All Products'}
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {tab === 'site' && (
          <div className="space-y-3 animate-in fade-in duration-150">
            {/* Legal & Contact Card */}
            <div className="rounded-2xl border border-gold/35 bg-card p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-gold-ink">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>{isAr ? brand.legal.nameAr : brand.legal.nameEn}</span>
              </div>
              <dl className="space-y-1.5 text-[11px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{isAr ? 'السجل التجاري' : 'CR Number'}</dt>
                  <dd className="font-mono font-semibold" dir="ltr">{brand.legal.cr}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{isAr ? 'الرقم الضريبي' : 'VAT Number'}</dt>
                  <dd className="font-mono font-semibold" dir="ltr">{brand.legal.vat}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{isAr ? 'واتساب المبيعات' : 'Sales WhatsApp'}</dt>
                  <dd>
                    <a
                      href={waLink('general')}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono font-semibold text-gold-ink hover:underline"
                      dir="ltr"
                    >
                      {brand.footer.phone}
                    </a>
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{isAr ? 'البريد الرسمي' : 'Official Email'}</dt>
                  <dd>
                    <a
                      href={`mailto:${brand.footer.email}`}
                      className="font-mono text-[10px] font-semibold text-gold-ink hover:underline"
                      dir="ltr"
                    >
                      {brand.footer.email}
                    </a>
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">{isAr ? 'المقر' : 'Location'}</dt>
                  <dd className="text-end font-medium">
                    {isAr ? 'سوق الفحم، البلد، جدة' : 'Charcoal Souq, Al-Balad, Jeddah'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Discount ladder */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
              <div className="text-xs font-bold text-foreground">
                {isAr ? 'سلم خصومات الجملة والتصدير' : 'Wholesale & Export Discounts'}
              </div>
              <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                {GUIDE_DISCOUNT_LADDER.carton.map((d) => (
                  <div key={`c-${d.minQty}`} className="rounded-xl bg-muted/75 px-2.5 py-2">
                    <div className="font-bold text-gold-ink text-xs">{d.rate}% {isAr ? 'خصم' : 'off'}</div>
                    <div className="text-muted-foreground">{d.minQty}+ {isAr ? 'كرتون' : 'cartons'}</div>
                  </div>
                ))}
                {GUIDE_DISCOUNT_LADDER.ton.map((d) => (
                  <div key={`t-${d.minQty}`} className="rounded-xl bg-muted/75 px-2.5 py-2">
                    <div className="font-bold text-gold-ink text-xs">{d.rate}% {isAr ? 'خصم' : 'off'}</div>
                    <div className="text-muted-foreground">{d.minQty}+ {isAr ? 'طن' : 'tons'}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Trademarks */}
            <div className="rounded-2xl border border-border bg-card p-3.5 space-y-1.5">
              <div className="text-xs font-bold text-foreground">
                {isAr
                  ? `العلامات التجارية المسجلة (${trademarks.length})`
                  : `Registered Trademarks (${trademarks.length})`}
              </div>
              <ul className="space-y-1.5">
                {trademarks.map((tm) => (
                  <li key={tm.registrationNo} className="flex items-center justify-between text-[11px] gap-2">
                    <span className="truncate font-medium">{isAr ? tm.nameAr : tm.nameEn}</span>
                    <span className="font-mono text-[10px] text-gold-ink shrink-0" dir="ltr">
                      #{tm.registrationNo}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Directory */}
            {groupedDirectory.map(({ group, meta, entries }) => (
              <div key={group} className="space-y-1.5">
                <div className="text-[11px] font-bold text-gold-ink px-1">
                  {isAr ? meta.labelAr : meta.labelEn}
                </div>
                <div className="space-y-1">
                  {entries.map((entry) => (
                    <Link
                      key={entry.to}
                      to={entry.to}
                      onClick={onClose}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 hover:border-gold/55 transition"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-foreground truncate">
                          {isAr ? entry.labelAr : entry.labelEn}
                        </div>
                        <div className="text-[10px] text-muted-foreground truncate">
                          {isAr ? entry.descAr : entry.descEn}
                        </div>
                      </div>
                      <ArrowUpLeft className="h-3.5 w-3.5 shrink-0 text-gold-ink" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
        className="border-t border-border bg-card px-3 py-2.5 flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            isAr
              ? 'اسأل عن منتج، سعر، مواصفة، أو قسم...'
              : 'Ask about a product, price, spec, or page...'
          }
          className="flex-1 min-w-0 rounded-xl border border-border bg-background px-3.5 py-2 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-gold"
        />
        <button
          type="submit"
          aria-label={isAr ? 'إرسال السؤال' : 'Send question'}
          className="btn-gold h-9 w-9 shrink-0 rounded-xl grid place-items-center"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
