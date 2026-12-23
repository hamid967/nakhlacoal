import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Box,
  Compass,
  HelpCircle,
  MessageCircle,
  Search,
  Ship,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from 'lucide-react';
import { products as STATIC_PRODUCTS } from '@/data/products';
import { trademarks } from '@/data/trademarks';
import { PRICING, availableUnits } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { toast } from 'sonner';

interface QuickDestination {
  to: string;
  ar: string;
  en: string;
  descAr: string;
  descEn: string;
  keywords: string;
  icon: typeof Truck;
}

const QUICK_DESTINATIONS: QuickDestination[] = [
  {
    to: '/track',
    ar: 'تتبع الطلب والشحن',
    en: 'Track Your Order',
    descAr: 'ابحث برقم الطلب أو الجوال أو استعرض طلباتك الأخيرة',
    descEn: 'Search by order number, phone, or recent saved orders',
    keywords: 'track order shipping تتبع شحنة طلب بوليصة',
    icon: Truck,
  },
  {
    to: '/showroom',
    ar: 'المعرض ثلاثي الأبعاد 3D',
    en: '3D Interactive Showroom',
    descAr: 'جولة تفاعلية للمبخرة الملكية ومكعبات المعسل والعبوات',
    descEn: 'Explore Royal Mabkhara, hookah cubes & packs in 3D',
    keywords: 'showroom 3d معرض ثلاثي ابعاد مبخرة',
    icon: Compass,
  },
  {
    to: '/wholesale',
    ar: 'الجملة وطلب عينة تجريبية',
    en: 'Wholesale & Free Trial Sample',
    descAr: 'باقات المطاعم والمقاهي، عينة مجانية، وعرض سعر للطباعة',
    descEn: 'Restaurant/cafe packs, sample request & printable quote',
    keywords: 'wholesale sample quote جملة مطاعم مقاهي عينة مجانية طباعة',
    icon: Box,
  },
  {
    to: '/export',
    ar: 'التصدير الدولي B2B',
    en: 'Global B2B Export',
    descAr: 'حاويات 20 و40 قدم وقائمة مستندات التصدير المعتمدة',
    descEn: '20ft/40ft containers & certified export documentation',
    keywords: 'export container fob cif saso iso msds تصدير حاوية مستندات',
    icon: Ship,
  },
  {
    to: '/quality',
    ar: 'الجودة وأداة اختيار الفحم',
    en: 'Quality & Charcoal Finder',
    descAr: 'مقارنة مدة الاشتعال ونسبة الرماد واختيار النوع الأنسب',
    descEn: 'Compare burn time, ash % & find your ideal charcoal',
    keywords: 'quality lab ash comparison جودة مختبر رماد مقارنة',
    icon: Sparkles,
  },
  {
    to: '/faq',
    ar: 'الأسئلة الشائعة',
    en: 'Frequently Asked Questions',
    descAr: 'إجابات سريعة حول الشحن، الاشتعال، الجملة والضمان',
    descEn: 'Answers on shipping, lighting, wholesale & warranty',
    keywords: 'faq questions help اسئلة شائعة استفسار',
    icon: HelpCircle,
  },
  {
    to: '/contact',
    ar: 'تواصل معنا',
    en: 'Contact Us',
    descAr: 'واتساب المبيعات المباشر وفروعنا في المملكة',
    descEn: 'Direct sales WhatsApp & KSA contact channels',
    keywords: 'contact whatsapp phone تواصل واتساب هاتف جدة',
    icon: MessageCircle,
  },
];

interface GlobalSearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function GlobalSearchModal({ open, onOpenChange }: GlobalSearchModalProps) {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const Arrow = isAr ? ArrowLeft : ArrowRight;
  const navigate = useNavigate();
  const { add, setOpen: setCartOpen } = useCart();

  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onOpenChange]);

  const q = query.trim().toLowerCase();

  const matchedProducts = useMemo(() => {
    if (!q) return STATIC_PRODUCTS.slice(0, 4);
    return STATIC_PRODUCTS.filter((p) =>
      [p.nameAr, p.nameEn, p.taglineAr, p.taglineEn, p.category, p.slug]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [q]);

  const matchedTrademarks = useMemo(() => {
    if (!q) return [];
    return trademarks.filter((tm) =>
      [tm.nameAr, tm.nameEn, tm.registrationNo, tm.goodsAr]
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [q]);

  const matchedPages = useMemo(() => {
    if (!q) return QUICK_DESTINATIONS.slice(0, 5);
    return QUICK_DESTINATIONS.filter((d) =>
      `${d.ar} ${d.en} ${d.descAr} ${d.descEn} ${d.keywords}`.toLowerCase().includes(q),
    );
  }, [q]);

  if (!open) return null;

  const go = (path: string) => {
    onOpenChange(false);
    navigate(path);
  };

  const quickAdd = (slug: string, nameAr: string, nameEn: string, image?: string) => {
    const unit = availableUnits(slug)[0] ?? 'carton';
    add({ slug, nameAr, nameEn, unit, qty: 1, image });
    toast.success(isAr ? `أُضيف ${nameAr} إلى السلة` : `Added ${nameEn} to cart`, {
      action: {
        label: isAr ? 'فتح السلة' : 'View Cart',
        onClick: () => {
          onOpenChange(false);
          setCartOpen(true);
        },
      },
    });
  };

  const noResults =
    matchedProducts.length === 0 &&
    matchedTrademarks.length === 0 &&
    matchedPages.length === 0;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center pt-16 sm:pt-24 px-4"
      dir={isAr ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'البحث الفوري في الموقع' : 'Instant site search'}
    >
      <button
        type="button"
        aria-label={isAr ? 'إغلاق البحث' : 'Close search'}
        onClick={() => onOpenChange(false)}
        className="fixed inset-0 bg-black/65 backdrop-blur-sm"
      />

      <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-gold/35 bg-[#0D1612] text-[#FBF8F1] shadow-2xl">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-gold/20 px-4 py-3.5">
          <Search className="w-5 h-5 text-gold shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isAr
                ? 'ابحث عن فحم جوز الهند، فحم البخور، تتبع الطلب، الجملة، العلامات...'
                : 'Search coconut charcoal, incense, track order, wholesale, trademarks...'
            }
            className="flex-1 bg-transparent text-sm sm:text-base text-[#FBF8F1] placeholder:text-[#9AA8A1] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="grid w-8 h-8 place-items-center rounded-lg text-[#9AA8A1] hover:bg-white/10 hover:text-white"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-4 space-y-5">
          {noResults ? (
            <div className="py-10 text-center text-sm text-[#9AA8A1]">
              {isAr ? `لا توجد نتائج مطابقة لـ "${query}"` : `No results found for "${query}"`}
            </div>
          ) : (
            <>
              {matchedProducts.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold px-2">
                    {isAr ? 'المنتجات' : 'Products'}
                  </div>
                  <ul className="space-y-1.5">
                    {matchedProducts.map((p) => {
                      const target = p.slug === 'incense' ? '/products/al-nakhla-coal' : `/products/${p.slug}`;
                      const startPrice = PRICING[p.slug]?.[0]?.sar;
                      return (
                        <li
                          key={p.slug}
                          className="flex items-center justify-between gap-3 rounded-xl border border-gold/15 bg-[#121F19] px-3 py-2.5 hover:border-gold/45 transition"
                        >
                          <button
                            type="button"
                            onClick={() => go(target)}
                            className="flex items-center gap-3 text-start flex-1 min-w-0"
                          >
                            <img
                              src={p.image}
                              alt={isAr ? p.nameAr : p.nameEn}
                              className="w-11 h-11 rounded-lg object-cover bg-black/30 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-[#FBF8F1] truncate">
                                {isAr ? p.nameAr : p.nameEn}
                              </div>
                              <div className="text-xs text-[#9AA8A1] truncate">
                                {isAr ? p.taglineAr : p.taglineEn}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            {startPrice && (
                              <span className="hidden sm:inline font-mono text-xs text-gold-hi" dir="ltr">
                                {startPrice} SAR
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => quickAdd(p.slug, p.nameAr, p.nameEn, p.image)}
                              className="inline-flex items-center gap-1 rounded-lg bg-gold px-2.5 py-1.5 text-[11px] font-semibold text-[#0B120F] hover:bg-gold-hi transition"
                            >
                              <ShoppingBag className="w-3 h-3" />
                              {isAr ? 'أضف' : 'Add'}
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {matchedTrademarks.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold px-2">
                    {isAr ? 'العلامات التجارية المسجلة' : 'Registered Trademarks'}
                  </div>
                  <ul className="space-y-1.5">
                    {matchedTrademarks.map((tm) => (
                      <li key={tm.id}>
                        <button
                          type="button"
                          onClick={() => go('/trademarks')}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-gold/15 bg-[#121F19] px-3 py-2.5 text-start hover:border-gold/45 transition"
                        >
                          <div className="flex items-center gap-3">
                            <Award className="w-4 h-4 text-gold shrink-0" />
                            <div>
                              <div className="text-sm font-semibold text-[#FBF8F1]">
                                {isAr ? tm.nameAr : tm.nameEn}
                              </div>
                              <div className="text-[11px] font-mono text-[#9AA8A1]" dir="ltr">
                                SAIP #{tm.registrationNo}
                              </div>
                            </div>
                          </div>
                          <Arrow className="w-4 h-4 text-gold/70" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {matchedPages.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold px-2">
                    {isAr ? 'صفحات وأدوات سريعة' : 'Quick Links & Tools'}
                  </div>
                  <ul className="grid sm:grid-cols-2 gap-2">
                    {matchedPages.map((d) => {
                      const Icon = d.icon;
                      return (
                        <li key={d.to}>
                          <button
                            type="button"
                            onClick={() => go(d.to)}
                            className="w-full flex items-start gap-2.5 rounded-xl border border-gold/15 bg-[#121F19] p-3 text-start hover:border-gold/45 transition"
                          >
                            <Icon className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#FBF8F1]">
                                {isAr ? d.ar : d.en}
                              </div>
                              <div className="text-[11px] text-[#9AA8A1] line-clamp-1 mt-0.5">
                                {isAr ? d.descAr : d.descEn}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-gold/15 bg-[#0A110E] px-4 py-2 text-[11px] text-[#9AA8A1]">
          <span>{isAr ? 'اضغط ESC للإغلاق' : 'Press ESC to close'}</span>
          <span dir="ltr">Ctrl / ⌘ + K</span>
        </div>
      </div>
    </div>
  );
}
