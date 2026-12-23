import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Package, ShoppingCart, Truck } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { BrandLogo } from '@/components/BrandLogo';

/**
 * Unified thumb-zone bottom navigation bar for Mobile and iPad Portrait (< 1024px).
 * Compact 56px height + iOS/iPadOS safe-area padding keeps aggregate sticky UI under 15%.
 */
export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const { count, setOpen } = useCart();
  const isAr = i18n.language?.startsWith('ar');

  // Hide inside full-screen Assistant so the chat composer sits cleanly at the bottom
  if (pathname.startsWith('/assistant')) {
    return null;
  }

  const isHome = pathname === '/';
  const isProducts = pathname.startsWith('/products') || pathname.startsWith('/catalog') || pathname.startsWith('/compare');
  const isTrack = pathname.startsWith('/track') || pathname.startsWith('/quote/track');
  const isAssistant = pathname.startsWith('/assistant');

  const tabClass = (active: boolean) =>
    `relative flex flex-col items-center justify-center gap-0.5 min-h-[48px] px-1 transition-colors whitespace-nowrap ${
      active ? 'text-primary font-semibold' : 'text-muted-foreground hover:text-foreground'
    }`;

  return (
    <nav
      aria-label={isAr ? 'التنقل السريع للجوال والآيباد' : 'Mobile & tablet navigation'}
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden bg-background/95 backdrop-blur-md border-t border-gold/25 shadow-[0_-8px_24px_-16px_rgba(17,43,34,0.28)] pb-safe"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5 h-[56px] items-center">
        <Link to="/" className={tabClass(isHome)} aria-current={isHome ? 'page' : undefined}>
          {isHome && <span className="absolute top-0 inset-x-4 h-0.5 bg-primary rounded-full" aria-hidden />}
          <Home className="w-5 h-5" aria-hidden />
          <span className="text-[11px] leading-none">{isAr ? 'الرئيسية' : 'Home'}</span>
        </Link>

        <Link to="/products" className={tabClass(isProducts)} aria-current={isProducts ? 'page' : undefined}>
          {isProducts && <span className="absolute top-0 inset-x-4 h-0.5 bg-primary rounded-full" aria-hidden />}
          <Package className="w-5 h-5" aria-hidden />
          <span className="text-[11px] leading-none">{isAr ? 'المنتجات' : 'Shop'}</span>
        </Link>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className={tabClass(false)}
          aria-label={isAr ? 'فتح السلة' : 'Open cart'}
        >
          <span className="relative inline-flex items-center justify-center">
            <ShoppingCart className="w-5 h-5" aria-hidden />
            {count > 0 && (
              <span className="absolute -top-1.5 -end-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-[10px] font-bold tabular-nums text-primary-foreground grid place-items-center">
                {count > 99 ? '99+' : count}
              </span>
            )}
          </span>
          <span className="text-[11px] leading-none">{isAr ? 'السلة' : 'Cart'}</span>
        </button>

        <Link to="/track" className={tabClass(isTrack)} aria-current={isTrack ? 'page' : undefined}>
          {isTrack && <span className="absolute top-0 inset-x-4 h-0.5 bg-primary rounded-full" aria-hidden />}
          <Truck className="w-5 h-5" aria-hidden />
          <span className="text-[11px] leading-none">{isAr ? 'تتبع' : 'Track'}</span>
        </Link>

        <Link to="/assistant" className={tabClass(isAssistant)} aria-current={isAssistant ? 'page' : undefined}>
          {isAssistant && <span className="absolute top-0 inset-x-4 h-0.5 bg-primary rounded-full" aria-hidden />}
          <BrandLogo variant="badge" alt="" className="w-6 h-6" />
          <span className="text-[11px] leading-none">{isAr ? 'المساعد' : 'Assistant'}</span>
        </Link>
      </div>
    </nav>
  );
}
