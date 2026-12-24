// Lightweight analytics wrapper: GA4 + Facebook Pixel
// Configure IDs via .env: VITE_GA4_ID, VITE_FB_PIXEL_ID

type AnalyticsArg = unknown;
type FbqFunction = ((...args: AnalyticsArg[]) => void) & {
  callMethod?: (...args: AnalyticsArg[]) => void;
  queue: AnalyticsArg[][];
  push: FbqFunction;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: AnalyticsArg[]) => void;
    fbq?: FbqFunction;
    _fbq?: FbqFunction;
  }
}

const GA4_ID = import.meta.env.VITE_GA4_ID as string | undefined;
const FB_PIXEL_ID = import.meta.env.VITE_FB_PIXEL_ID as string | undefined;

let initialized = false;

export function initAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // ---- GA4 ----
  if (GA4_ID) {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = (...args: AnalyticsArg[]) => {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, { anonymize_ip: true });
  }

  // ---- Facebook Pixel ----
  if (FB_PIXEL_ID) {
    if (!window.fbq) {
      const fbq = ((...args: AnalyticsArg[]) => {
        if (fbq.callMethod) {
          fbq.callMethod(...args);
        } else {
          fbq.queue.push(args);
        }
      }) as FbqFunction;
      fbq.queue = [];
      fbq.loaded = true;
      fbq.version = '2.0';
      fbq.push = fbq;
      window.fbq = fbq;
      if (!window._fbq) window._fbq = fbq;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      const firstScript = document.getElementsByTagName('script')[0];
      firstScript?.parentNode?.insertBefore(script, firstScript);
    }
    window.fbq('init', FB_PIXEL_ID);
    window.fbq('track', 'PageView');
  }
}

export function trackPageView(path: string) {
  if (GA4_ID && window.gtag) window.gtag('config', GA4_ID, { page_path: path });
  if (FB_PIXEL_ID && window.fbq) window.fbq('track', 'PageView');
}

export function trackEvent(name: string, params: Record<string, unknown> = {}) {
  if (window.gtag) window.gtag('event', name, params);
  if (window.fbq) window.fbq('trackCustom', name, params);
}
