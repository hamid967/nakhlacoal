import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Download, Share, PlusSquare, WifiOff, X, Smartphone } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '@/hooks/usePWAInstall';
import { tx } from '@/i18n/tx';

type PWAInstallButtonProps = {
  variant?: 'header' | 'drawer';
  onActionDone?: () => void;
};

export function PWAInstallButton({ variant = 'header', onActionDone }: PWAInstallButtonProps) {
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      onActionDone?.();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const label = isAr
    ? variant === 'drawer'
      ? 'تثبيت تطبيق فحم النخلة على جهازك'
      : 'تثبيت التطبيق'
    : variant === 'drawer'
      ? tx('Install Palm Charcoal App')
      : tx('Install App');

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={() => void handleClick()}
          title={label}
          aria-label={label}
          className="hidden md:inline-flex items-center gap-1.5 h-10 px-2.5 rounded-full border border-gold/30 text-xs text-gold-hi hover:bg-gold/15 hover:border-gold transition-colors whitespace-nowrap font-arabic"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden xl:inline">{label}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleClick()}
          className="flex items-center justify-center gap-2 w-full min-h-11 rounded-lg border border-gold/40 bg-gold/10 text-xs font-semibold text-gold-hi hover:bg-gold/20 transition font-arabic"
        >
          <Smartphone className="w-4 h-4 shrink-0" />
          <span>{label}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-obsidian/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? 'تثبيت التطبيق على iPhone و iPad' : tx('Install on iPhone & iPad')}
        >
          <div className="w-full max-w-sm rounded-2xl border border-gold/30 bg-background text-foreground p-5 shadow-2xl space-y-4 font-arabic pb-safe">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-gold/15 text-gold-ink flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold">
                    {isAr ? 'تثبيت على iPhone / iPad' : tx('Install on iPhone / iPad')}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {isAr ? 'وصول فوري من الشاشة الرئيسية' : tx('Instant access from your home screen')}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-muted transition"
                aria-label={isAr ? 'إغلاق' : tx('Close')}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span className="leading-relaxed">
                  {isAr ? (
                    <>
                      اضغط على زر <strong>المشاركة</strong>{' '}
                      <Share className="inline w-4 h-4 mx-0.5 text-gold-ink" /> في شريط متصفح Safari.
                    </>
                  ) : (
                    <>{' '}{tx("Tap the")}{' '}<strong>{tx("Share")}</strong>{' '}
                      <Share className="inline w-4 h-4 mx-0.5 text-gold-ink" />{' '}{tx("button in Safari toolbar.")}{' '}</>
                  )}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-primary/15 text-primary text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span className="leading-relaxed">
                  {isAr ? (
                    <>
                      اختر <strong>إضافة إلى الشاشة الرئيسية</strong>{' '}
                      <PlusSquare className="inline w-4 h-4 mx-0.5 text-gold-ink" /> ثم اضغط <strong>إضافة</strong>.
                    </>
                  ) : (
                    <>{' '}{tx("Scroll down and tap")}{' '}<strong>{tx("Add to Home Screen")}</strong>{' '}
                      <PlusSquare className="inline w-4 h-4 mx-0.5 text-gold-ink" />{tx(", then tap")}{' '}<strong>{tx("Add")}</strong>.
                    </>
                  )}
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm hover:opacity-90 transition"
            >
              {isAr ? 'حسناً، فهمت' : tx('Got it')}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-[calc(66px+env(safe-area-inset-bottom,0px))] lg:bottom-5 start-3.5 sm:start-5 z-50 flex items-center gap-2 rounded-xl border border-gold/40 bg-dark/95 px-3.5 py-2 text-xs font-medium text-cream shadow-xl backdrop-blur font-arabic"
    >
      <WifiOff className="w-4 h-4 text-gold-hi shrink-0" />
      <span>
        {isAr
          ? 'وضع عدم الاتصال — يتم عرض النسخة المحفوظة محلياً'
          : tx('Offline mode — showing cached content')}
      </span>
    </div>
  );
}
