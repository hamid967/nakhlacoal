import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { AssistantWidget } from './AssistantWidget';
import { BrandIcon } from '@/components/brand/BrandIcon';

export function WhatsAppFab() {
  const { pathname } = useLocation();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  // Click-outside to close
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  // Allow other pages (e.g. /quote) to open the assistant via custom event
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('palm:open-assistant', onOpen);
    return () => window.removeEventListener('palm:open-assistant', onOpen);
  }, []);

  if (pathname.startsWith('/assistant')) return null;

  return (
    <div ref={wrapRef}>
      <AssistantWidget open={open} onClose={() => setOpen(false)} />

      {/* Branded AI FAB — positioned cleanly above MobileBottomNav on mobile & iPad portrait */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={isAr ? 'مساعد فحم النخلة — اضغط هنا للطلب' : 'Palm Charcoal AI — tap to order'}
        aria-expanded={open}
        className={`fixed bottom-[calc(70px+env(safe-area-inset-bottom,0px))] lg:bottom-6 end-3.5 sm:end-5 lg:end-6 z-50 w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full flex items-center justify-center group transition-all duration-500 ease-out ${
          open ? 'scale-90 rotate-45' : 'scale-100 rotate-0 hover:scale-[1.08]'
        }`}
        style={{
          background: 'conic-gradient(from 220deg at 50% 50%, hsl(var(--gold-hi)), hsl(var(--gold)) 35%, hsl(var(--dark)) 60%, hsl(var(--gold)) 90%, hsl(var(--gold-hi)))',
          boxShadow: '0 0 0 1px hsl(var(--gold) / 0.55), 0 12px 40px -6px hsl(var(--gold) / 0.55), inset 0 1px 0 hsl(var(--gold-hi) / 0.6)',
        }}
      >
        <span className="relative w-[46px] h-[46px] sm:w-[50px] sm:h-[50px] rounded-full bg-gradient-to-b from-[hsl(var(--dark))] to-[hsl(0_0%_5%)] flex items-center justify-center overflow-hidden ring-1 ring-gold/40">
          {/* inner subtle glow */}
          <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_50%_30%,hsl(var(--gold-hi)/0.28),transparent_65%)]" />
          <span className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${open ? 'opacity-0 scale-50 rotate-45' : 'opacity-100 scale-100 rotate-0'}`}>
            <BrandIcon name="palmMark" size={26} color="hsl(var(--gold-hi))" />
          </span>
          <span className={`absolute inset-0 flex items-center justify-center transition-all duration-300 ${open ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-50 -rotate-90'}`}>
            <X className="w-6 h-6 text-gold-hi" />
          </span>
        </span>
      </button>
    </div>
  );
}
