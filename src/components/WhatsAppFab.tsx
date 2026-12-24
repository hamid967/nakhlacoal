import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { WHATSAPP_NUMBER, waLink } from '@/lib/brand';
import { tx } from '@/i18n/tx';

/** Floating "order on WhatsApp" button. Hidden while no number is configured. */
export function WhatsAppFab() {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  if (!WHATSAPP_NUMBER) return null;

  return (
    <a
      href={waLink('order')}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={isAr ? 'اطلب عبر واتساب' : tx('Order on WhatsApp')}
      className="fixed bottom-[calc(70px+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-3.5 sm:end-5 lg:end-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-whatsapp text-primary-foreground shadow-lg transition hover:bg-whatsapp-hover"
    >
      <MessageCircle className="h-7 w-7" aria-hidden />
    </a>
  );
}
