import { waLink } from '@/lib/brand';

declare global {
  interface Window {
    dataLayer?: unknown[];
    plausible?: (event: string, opts?: { props?: Record<string, unknown> }) => void;
    google_tag_manager?: unknown;
  }
}

export type TrackEvent =
  | 'cta_click'
  | 'quote_request'
  | 'whatsapp_click'
  | 'phone_click'
  | 'product_view'
  | 'pdf_download'
  | 'assistant_open';

type TrackProps = Record<string, string | number | boolean | undefined | null>;

/** Returns true when URL has `?debug_analytics=1` OR localStorage flag is set. */
export function isAnalyticsDebug(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const qp = new URLSearchParams(window.location.search).get('debug_analytics');
    if (qp === '1' || qp === 'true') return true;
    return window.localStorage?.getItem('debug_analytics') === '1';
  } catch {
    return false;
  }
}

export function track(event: TrackEvent, props: TrackProps = {}): void {
  const debugFlag = isAnalyticsDebug();
  const payload = {
    event,
    ...props,
    ...(debugFlag ? { debug_mode: true } : {}),
    _ts: new Date().toISOString(),
  };

  if (debugFlag) {
    console.groupCollapsed(`%c[track] → ${event}`, 'color:#b8860b;font-weight:bold');
    console.info('payload:', payload);
    console.info('props:', props);
    console.info('GTM available:', typeof window.google_tag_manager !== 'undefined');
    console.info('Plausible available:', typeof window.plausible === 'function');
  }

  try {
    if (typeof window === 'undefined') return;

    // GA4 / GTM
    window.dataLayer = window.dataLayer || [];
    const beforeLen = window.dataLayer.length;
    window.dataLayer.push(payload);
    const pushedOk = window.dataLayer.length === beforeLen + 1;

    // Plausible
    let plausibleOk = false;
    try {
      window.plausible?.(event, { props });
      plausibleOk = typeof window.plausible === 'function';
    } catch { /* noop */ }

    if (debugFlag) {
      console.info(
        `%c✓ dataLayer push ${pushedOk ? 'OK' : 'FAILED'} (len ${beforeLen} → ${window.dataLayer.length})${plausibleOk ? ' | plausible OK' : ''}`,
        `color:${pushedOk ? '#0a7a3b' : '#b00020'};font-weight:bold`,
      );
      console.groupEnd();
    }

    // Dispatch DOM event for custom listeners
    window.dispatchEvent(new CustomEvent('palm:track', { detail: payload }));
  } catch (err) {
    if (debugFlag) {
      console.warn('[track] error:', err);
      console.groupEnd();
    }
  }
}

export function trackConversion(event: TrackEvent | (string & {}), props: TrackProps = {}): void {
  track(event as TrackEvent, props);
}

export function trackWhatsApp(location: string, message?: string): void {
  track('whatsapp_click', { location, message: message?.slice(0, 120) });
}

export function trackQuote(source: string): void {
  track('quote_request', { source });
}

export function buildWhatsAppLink(message?: string): string {
  return waLink(message);
}
