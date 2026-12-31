import { lazy, Suspense, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronDown, MessageCircle } from 'lucide-react';
import { WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import guideAvatar from '@/assets/images/palm_guide_icon_v2_1798728112361.webp';

const OfflineGuideWidget = lazy(() =>
  import('./OfflineGuideWidget').then((m) => ({ default: m.OfflineGuideWidget })),
);

const COLLAPSE_KEY = 'palm-concierge-collapsed';

/**
 * Floating emerald-and-gold concierge dock combining the Offline Guide
 * character icon (lazy-loaded on demand) and direct WhatsApp ordering.
 */
export function WhatsAppFab() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideMounted, setGuideMounted] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onOpen = () => {
      setCollapsed(false);
      setGuideMounted(true);
      setGuideOpen(true);
    };
    window.addEventListener('palm:open-guide', onOpen);
    return () => window.removeEventListener('palm:open-guide', onOpen);
  }, []);

  const toggleCollapse = (next: boolean) => {
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? '1' : '0');
    } catch {
      /* ignore */
    }
  };

  const openGuide = () => {
    setGuideMounted(true);
    setGuideOpen(true);
  };

  return (
    <>
      {!guideOpen && (
      <div
        className="print:hidden fixed bottom-[calc(70px+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-3.5 sm:end-5 lg:end-6 z-50 flex flex-col items-end gap-2"
        dir={isAr ? 'rtl' : 'ltr'}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={() => toggleCollapse(false)}
            aria-label={isAr ? 'إظهار المرشد والواتساب' : 'Show guide and WhatsApp'}
            className="group relative grid h-12 w-12 place-items-center rounded-full border-2 border-gold/70 bg-jade shadow-lg transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold"
          >
            <img
              src={guideAvatar}
              alt=""
              width={44}
              height={44}
              className="h-full w-full rounded-full object-cover object-top"
            />
            <span
              aria-hidden
              className="absolute -bottom-0.5 -end-0.5 h-3 w-3 rounded-full border-2 border-jade bg-gold-hi"
            />
          </button>
        ) : (
          <div className="flex flex-col items-center gap-1.5 rounded-full border border-gold/45 bg-jade/95 p-1.5 shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={openGuide}
              aria-label={isAr ? 'افتح مرشد فحم النخلة (يعمل دون إنترنت)' : 'Open Palm Charcoal Offline Guide'}
              title={isAr ? 'مرشد فحم النخلة' : 'Offline Guide'}
              className="group relative h-12 w-12 overflow-hidden rounded-full border-2 border-gold/80 bg-jade shadow-sm transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-hi"
            >
              <img
                src={guideAvatar}
                alt={isAr ? 'مرشد فحم النخلة' : 'Palm Charcoal Guide'}
                width={48}
                height={48}
                className="h-full w-full object-cover object-top"
              />
            </button>

            {WHATSAPP_NUMBER && (
              <a
                href={waLink('order')}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={isAr ? 'اطلب عبر واتساب' : 'Order on WhatsApp'}
                title={isAr ? 'واتساب المبيعات' : 'WhatsApp Sales'}
                className="grid h-10 w-10 place-items-center rounded-full bg-whatsapp text-primary-foreground shadow-sm transition hover:scale-105 hover:bg-whatsapp-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-hi"
              >
                <MessageCircle className="h-5 w-5" aria-hidden />
              </a>
            )}

            <button
              type="button"
              onClick={() => toggleCollapse(true)}
              aria-label={isAr ? 'تصغير الشريط' : 'Minimize bar'}
              title={isAr ? 'تصغير' : 'Minimize'}
              className="grid h-6 w-6 place-items-center rounded-full text-ivory/75 transition hover:bg-white/10 hover:text-ivory"
            >
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        )}
      </div>
      )}

      {guideMounted && (
        <Suspense fallback={null}>
          <OfflineGuideWidget open={guideOpen} onClose={() => setGuideOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
