import { Outlet, useLocation } from 'react-router-dom';
import { useEffect, lazy, Suspense } from 'react';
import { LuxNav } from './LuxNav';
import { LuxFooter } from './LuxFooter';
import { PromoBar } from './commerce/PromoBar';
import { useTranslation } from 'react-i18next';

// Lazy-load the floating AI/WhatsApp widget — heavy and not LCP-critical.
// Developer image diagnostics: dev builds or ?debug only, never for visitors.
const ImageDiagnostics = lazy(() =>
  import('./ImageDiagnostics').then((m) => ({ default: m.ImageDiagnostics })),
);
const showDiagnostics =
  import.meta.env.DEV ||
  (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug'));

const WhatsAppFab = lazy(() =>
  import('./WhatsAppFab').then((m) => ({ default: m.WhatsAppFab })),
);

export function Layout() {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-[200] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground focus:shadow-lg"
      >
        {isAr ? 'تخطَّ إلى المحتوى' : 'Skip to content'}
      </a>
      <LuxNav />
      {/* Spacer for the fixed nav */}
      <div aria-hidden className="h-[var(--nav-h)]" />
      <PromoBar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <LuxFooter />
      <Suspense fallback={null}>
        <WhatsAppFab />
      </Suspense>
      {showDiagnostics && (
        <Suspense fallback={null}>
          <ImageDiagnostics />
        </Suspense>
      )}
    </div>
  );
}

