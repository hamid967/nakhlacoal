import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { inquiryUrl, orderUrl } from '@/data/alNakhlaProduct';
import { trackWhatsApp } from '@/lib/track';
import { tx } from '@/i18n/tx';

/**
 * شريط طلب ثابت أسفل شاشة الجوال — يظهر بعد تجاوز الـ Hero، يراعي Safe Area،
 * والصفحة تضيف padding سفلي حتى لا يغطي المحتوى.
 */
export function StickyOrderBar({ isAr, qty }: { isAr: boolean; qty: number }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 560);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <div className="nk-sticky md:hidden" data-show={show ? '1' : '0'} role="region" aria-label={isAr ? 'طلب سريع' : tx('Quick order')}>
      <div className="surface-dark flex items-center gap-2 rounded-sm border border-gold/25 bg-dark/95 p-2 shadow-xl backdrop-blur">
        <a
          href={orderUrl(qty)}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={show ? 0 : -1}
          onClick={() => trackWhatsApp('alnakhla_sticky_order')}
          className="btn-gold min-h-12 flex-1 !px-4 !py-3 !text-sm"
        >
          {isAr ? 'اطلب الآن' : tx('Order now')}
        </a>
        <a
          href={inquiryUrl()}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={show ? 0 : -1}
          onClick={() => trackWhatsApp('alnakhla_sticky_inquiry')}
          aria-label={isAr ? 'استفسر عبر واتساب' : tx('Ask on WhatsApp')}
          className="btn-ghost-gold min-h-12 !px-4 !py-3"
        >
          <MessageCircle className="h-5 w-5" aria-hidden />
        </a>
      </div>
    </div>
  );
}
