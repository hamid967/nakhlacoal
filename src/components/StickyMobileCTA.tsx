import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle, ShoppingBag } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { waLink } from '@/lib/brand';
import { buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';
import { trackWhatsApp, trackConversion } from '@/lib/track';

const DEFAULT_WHATSAPP = waLink('order');

/**
 * Sticky bottom CTA bar — mobile only.
 * Displays live cart item count & total (opening the unified CartDrawer in 1 tap)
 * and dynamically syncs the WhatsApp button with the live cart summary.
 */
export function StickyMobileCTA() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const { items, count, subtotal, vat, total, setOpen } = useCart();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 360 || count > 0);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [count]);

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', { maximumFractionDigits: 0 }).format(Math.round(n));

  const whatsappHref =
    count > 0 ? buildOrderWhatsAppUrl(items, subtotal, vat, total, isAr) : DEFAULT_WHATSAPP;

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.5rem)] transition-all duration-300 md:hidden ${
        visible ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0'
      }`}
    >
      <div className="surface-dark flex items-center gap-2 rounded-brand-md border border-gold/30 bg-obsidian/95 p-2 shadow-xl">
        <button
          type="button"
          onClick={() => {
            trackConversion('order_open', { source: 'sticky_mobile', cart_count: count });
            if (count > 0) {
              setOpen(true);
            } else {
              const shopEl = document.getElementById('shop');
              if (shopEl) {
                shopEl.scrollIntoView({ behavior: 'smooth' });
              } else {
                setOpen(true);
              }
            }
          }}
          className="btn-gold inline-flex min-h-12 flex-1 items-center justify-center gap-2 !py-2.5 !text-sm"
        >
          <span className="relative inline-flex items-center">
            <ShoppingBag className="h-4 w-4" aria-hidden />
            {count > 0 && (
              <span className="ms-1.5 inline-flex min-w-5 items-center justify-center rounded bg-obsidian px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-gold-hi">
                {count}
              </span>
            )}
          </span>
          <span>
            {count > 0
              ? isAr
                ? `عرض السلة · ${fmt(total)} ر.س`
                : `View Cart · ${fmt(total)} SAR`
              : isAr
                ? 'اطلب الآن'
                : 'Order now'}
          </span>
        </button>

        <a
          href={whatsappHref}
          onClick={() => trackWhatsApp('sticky_mobile')}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={isAr ? 'إرسال الطلب عبر واتساب' : 'Order via WhatsApp'}
          className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-brand-sm border border-whatsapp/55 bg-whatsapp-surface text-whatsapp-ink transition hover:bg-whatsapp-surface-hover"
        >
          <MessageCircle className="h-5 w-5" aria-hidden />
        </a>
      </div>
    </div>
  );
}
