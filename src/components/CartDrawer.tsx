import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { MessageCircle, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';

export function CartDrawer() {
  const { items, open, setOpen, setQty, remove, subtotal, vat, total, count } = useCart();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  if (!open) return null;

  const fmt = (n: number) =>
    new Intl.NumberFormat(isAr ? 'ar-SA' : 'en-US', { maximumFractionDigits: 2 }).format(n);

  const whatsappUrl = buildOrderWhatsAppUrl(items, subtotal, vat, total, isAr);

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true" aria-label={isAr ? 'سلة الشراء' : 'Shopping cart'}>
      <button
        type="button"
        aria-label={isAr ? 'إغلاق' : 'Close'}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <aside
        className={`absolute top-0 ${isAr ? 'left-0' : 'right-0'} flex h-full w-full max-w-md flex-col border-s border-[hsl(var(--gold-hi)/0.3)] bg-[hsl(var(--background))] shadow-2xl`}
        dir={isAr ? 'rtl' : 'ltr'}
      >
        <header className="flex items-center justify-between border-b border-[hsl(var(--gold-hi)/0.2)] p-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[hsl(var(--gold-hi))]" />
            <h2 className="font-display text-lg">
              {isAr ? 'سلة الشراء' : 'Your Cart'} ({count})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="rounded-lg p-2 hover:bg-[hsl(var(--muted))]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="py-16 text-center text-[hsl(var(--muted-foreground))]">
              <ShoppingBag className="mx-auto mb-3 h-12 w-12 opacity-40" />
              <p>{isAr ? 'سلتك فارغة' : 'Your cart is empty'}</p>
              <Link
                to="/products"
                onClick={() => setOpen(false)}
                className="mt-4 inline-block text-[hsl(var(--gold-hi))] underline underline-offset-4"
              >
                {isAr ? 'تصفح المنتجات' : 'Browse products'}
              </Link>
            </div>
          ) : (
            items.map((it) => {
              const unitPrice = bestPrice(it.slug, it.qty, it.unit);
              const lineTotal = unitPrice * it.qty;
              const unitLabel = isAr ? UNIT_LABELS[it.unit]?.ar ?? it.unit : UNIT_LABELS[it.unit]?.en ?? it.unit;

              return (
                <div
                  key={`${it.slug}-${it.unit}`}
                  className="flex gap-3 rounded-xl border border-[hsl(var(--gold-hi)/0.18)] bg-[hsl(var(--card))] p-3"
                >
                  {it.image && (
                    <img
                      src={it.image}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-semibold">{isAr ? it.nameAr : it.nameEn}</h3>
                      <span className="shrink-0 text-sm font-bold tabular-nums text-[hsl(var(--gold-hi))]">
                        {fmt(lineTotal)} {isAr ? 'ر.س' : 'SAR'}
                      </span>
                    </div>
                    <p className="text-xs text-[hsl(var(--muted-foreground))]">
                      {fmt(unitPrice)} {isAr ? `ر.س / ${unitLabel}` : `SAR / ${unitLabel}`}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQty(it.slug, it.qty - 1, it.unit)}
                        className="rounded border p-1.5 hover:bg-[hsl(var(--muted))]"
                        aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="min-w-8 text-center text-sm font-bold tabular-nums">
                        {it.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => setQty(it.slug, it.qty + 1, it.unit)}
                        className="rounded border p-1.5 hover:bg-[hsl(var(--muted))]"
                        aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <span className="text-xs text-[hsl(var(--muted-foreground))]">{unitLabel}</span>
                      <button
                        type="button"
                        onClick={() => remove(it.slug, it.unit)}
                        className="ms-auto rounded p-1.5 text-red-500 hover:bg-red-500/10"
                        aria-label={isAr ? 'حذف المنتج' : 'Remove item'}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {items.length > 0 && (
          <footer className="space-y-2 border-t border-[hsl(var(--gold-hi)/0.2)] bg-[hsl(var(--card))] p-4">
            <div className="flex justify-between text-sm">
              <span>{isAr ? 'المجموع الفرعي' : 'Subtotal'}</span>
              <span className="tabular-nums">{fmt(subtotal)} {isAr ? 'ر.س' : 'SAR'}</span>
            </div>
            <div className="flex justify-between text-sm text-[hsl(var(--muted-foreground))]">
              <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : 'VAT (15%)'}</span>
              <span className="tabular-nums">{fmt(vat)} {isAr ? 'ر.س' : 'SAR'}</span>
            </div>
            <div className="flex justify-between border-t border-[hsl(var(--gold-hi)/0.2)] pt-2 text-lg font-bold">
              <span>{isAr ? 'الإجمالي' : 'Total'}</span>
              <span className="tabular-nums text-[hsl(var(--gold-hi))]">
                {fmt(total)} {isAr ? 'ر.س' : 'SAR'}
              </span>
            </div>

            <div className="grid gap-2 pt-2">
              <Link
                to="/checkout"
                onClick={() => setOpen(false)}
                className="block w-full rounded-xl bg-[hsl(var(--gold-hi))] py-3 text-center font-bold text-[hsl(var(--ink))] transition hover:opacity-90"
              >
                {isAr ? 'إتمام الطلب السريع' : 'Quick Checkout'}
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/50 bg-[#123020] py-2.5 text-sm font-bold text-[#7CF4A8] transition hover:bg-[#173D29]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden />
                <span>{isAr ? 'إرسال السلة مباشرة عبر واتساب' : 'Send Cart Directly via WhatsApp'}</span>
              </a>
            </div>
          </footer>
        )}
      </aside>
    </div>
  );
}
