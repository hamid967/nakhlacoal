import { useState } from 'react';
import { Loader2, Tag, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { validateCouponCode } from '@/lib/checkoutHelpers';
import { toast } from 'sonner';
import { numberLocale, tx } from '@/i18n/tx';

interface CouponInputBoxProps {
  isAr: boolean;
  compact?: boolean;
}

export function CouponInputBox({ isAr, compact = false }: CouponInputBoxProps) {
  const { subtotal, coupon, discount, couponMinNotMet, applyCoupon, removeCoupon } = useCart();
  const [codeInput, setCodeInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);

  const handleApply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!codeInput.trim() || checking) return;
    setChecking(true);
    setErrorMsg(null);
    const res = await validateCouponCode(codeInput, subtotal, isAr);
    setChecking(false);

    if (!res.ok || !res.coupon) {
      setErrorMsg(res.error ?? (isAr ? 'كود الخصم غير صالح' : tx('Invalid promo code')));
      return;
    }

    applyCoupon(res.coupon);
    setCodeInput('');
    setErrorMsg(null);
    toast.success(
      isAr ? `تم تفعيل كود الخصم ${res.coupon.code}` : tx`Promo code ${res.coupon.code} applied`,
    );
  };

  if (coupon) {
    return (
      <div className="rounded-xl border border-[hsl(var(--gold-hi)/0.35)] bg-[hsl(var(--gold-hi)/0.08)] px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Tag className="h-3.5 w-3.5 shrink-0 text-[hsl(var(--gold-hi))]" aria-hidden />
            <span className="font-mono text-xs font-bold tracking-wider text-foreground truncate" dir="ltr">
              {coupon.code}
            </span>
            <span className="text-xs text-emerald-500 font-semibold tabular-nums whitespace-nowrap">
              {coupon.discountType === 'percent'
                ? `-${coupon.discountValue}%`
                : `-${fmt(coupon.discountValue)} ${isAr ? 'ر.س' : tx('SAR')}`}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              removeCoupon();
              setErrorMsg(null);
            }}
            aria-label={isAr ? 'إزالة كود الخصم' : tx('Remove promo code')}
            className="rounded p-1 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
        {couponMinNotMet ? (
          <p className="mt-1 text-[11px] text-amber-500">
            {isAr
              ? `أضف بقيمة ${fmt(Math.max(0, coupon.minOrderSar - subtotal))} ر.س لتفعيل الخصم (الحد الأدنى ${fmt(coupon.minOrderSar)} ر.س).`
              : tx`Add ${fmt(Math.max(0, coupon.minOrderSar - subtotal))} SAR more to activate (min ${fmt(coupon.minOrderSar)} SAR).`}
          </p>
        ) : (
          discount > 0 && (
            <p className="mt-0.5 text-[11px] text-emerald-500 tabular-nums">
              {isAr
                ? `وفّرت ${fmt(discount)} ر.س على هذا الطلب`
                : tx`You saved ${fmt(discount)} SAR on this order`}
            </p>
          )
        )}
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={codeInput}
            onChange={(e) => {
              setCodeInput(e.target.value.toUpperCase());
              if (errorMsg) setErrorMsg(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleApply();
              }
            }}
            placeholder={isAr ? 'كود الخصم' : tx('Promo code')}
            dir="ltr"
            aria-label={isAr ? 'كود الخصم' : tx('Promo code')}
            className={`w-full rounded-lg border border-[hsl(var(--input))] bg-[hsl(var(--background))] px-3 font-mono text-xs uppercase outline-none focus:border-[hsl(var(--gold-hi))] ${
              compact ? 'h-9' : 'h-10'
            }`}
          />
        </div>
        <button
          type="button"
          onClick={() => void handleApply()}
          disabled={checking || !codeInput.trim()}
          className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[hsl(var(--gold-hi)/0.45)] bg-[hsl(var(--gold-hi)/0.12)] px-3.5 text-xs font-semibold text-[hsl(var(--gold-hi))] transition hover:bg-[hsl(var(--gold-hi)/0.2)] disabled:opacity-50 whitespace-nowrap ${
            compact ? 'h-9' : 'h-10'
          }`}
        >
          {checking && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>{isAr ? 'تطبيق' : tx('Apply')}</span>
        </button>
      </div>
      {errorMsg && (
        <p className="text-[11px] text-red-400" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
