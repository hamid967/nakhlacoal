import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Clock,
  Mail,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  RotateCcw,
  ShoppingBag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useCart } from '@/contexts/CartContext';
import { bestPrice, UNIT_LABELS } from '@/data/pricing';
import { buildOrderEmailUrl, buildOrderWhatsAppUrl } from '@/lib/whatsappOrder';
import { calculateShipping } from '@/lib/checkoutHelpers';
import { CouponInputBox } from '@/components/commerce/CouponInputBox';
import {
  PrintableInvoiceModal,
  type PrintableInvoiceData,
} from '@/components/commerce/PrintableInvoiceModal';
import {
  loadRecentOrders,
  RECENT_ORDERS_EVENT,
  removeRecentOrder,
  type RecentOrder,
} from '@/lib/recentOrders';
import { toast } from 'sonner';
import { numberLocale, tx } from '@/i18n/tx';

export function CartDrawer() {
  const {
    items,
    open,
    setOpen,
    add,
    setQty,
    remove,
    subtotal,
    coupon,
    discount,
    discountedSubtotal,
    vat,
    total,
    count,
  } = useCart();
  const { i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const [tab, setTab] = useState<'cart' | 'history'>('cart');
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>(() => loadRecentOrders());
  const [invoiceOrder, setInvoiceOrder] = useState<PrintableInvoiceData | null>(null);

  useEffect(() => {
    const sync = () => setRecentOrders(loadRecentOrders());
    sync();
    window.addEventListener(RECENT_ORDERS_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(RECENT_ORDERS_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setRecentOrders(loadRecentOrders());
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !invoiceOrder) setOpen(false);
    };
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, setOpen, invoiceOrder]);

  if (!open) {
    return (
      <PrintableInvoiceModal
        open={Boolean(invoiceOrder)}
        onOpenChange={(v) => {
          if (!v) setInvoiceOrder(null);
        }}
        isAr={isAr}
        invoice={invoiceOrder}
      />
    );
  }

  const fmt = (n: number) =>
    new Intl.NumberFormat(numberLocale(), { maximumFractionDigits: 2 }).format(n);

  const fmtDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(numberLocale(), {
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  const shipping = calculateShipping(discountedSubtotal, '', items);

  const handleReorder = (order: RecentOrder) => {
    for (const item of order.items) {
      add({
        slug: item.slug,
        nameAr: item.nameAr,
        nameEn: item.nameEn,
        image: item.image,
        unit: item.unit,
        qty: item.qty,
      });
    }
    setTab('cart');
    toast.success(
      isAr
        ? `تمت استعادة منتجات الطلب ${order.ref} إلى السلة`
        : tx`Restored items from order ${order.ref} to cart`,
    );
  };

  const whatsappUrl = buildOrderWhatsAppUrl(items, subtotal, vat, total, isAr, {
    couponCode: discount > 0 ? coupon?.code : undefined,
    discount: discount > 0 ? discount : undefined,
    shippingFee: shipping.isFreeShipping ? 0 : undefined,
  });
  const emailUrl = buildOrderEmailUrl(items, subtotal, vat, total, isAr, {
    couponCode: discount > 0 ? coupon?.code : undefined,
    discount: discount > 0 ? discount : undefined,
    shippingFee: shipping.isFreeShipping ? 0 : undefined,
  });

  return (
    <>
      <div
        className="fixed inset-0 z-[100]"
        role="dialog"
        aria-modal="true"
        aria-label={isAr ? 'سلة الشراء' : tx('Shopping cart')}
      >
        <button
          type="button"
          aria-label={isAr ? 'إغلاق' : tx('Close')}
          className="absolute inset-0 bg-obsidian/60 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        />
        <aside
          className={`absolute top-0 ${isAr ? 'left-0' : 'right-0'} flex h-full w-full max-w-md flex-col border-s border-[hsl(var(--gold-hi)/0.3)] bg-[hsl(var(--background))] shadow-2xl`}
          dir={isAr ? 'rtl' : 'ltr'}
        >
          <header className="border-b border-[hsl(var(--gold-hi)/0.2)] p-4 pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-[hsl(var(--gold-hi))]" />
                <h2 className="font-display text-lg">
                  {isAr ? 'سلة طلب عرض السعر' : tx('Quote Request Cart')} ({count})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={isAr ? 'إغلاق' : tx('Close')}
                className="rounded-lg p-2 hover:bg-[hsl(var(--muted))]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Cart / Recent Orders Switcher */}
            <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--card))] p-1">
              <button
                type="button"
                onClick={() => setTab('cart')}
                aria-pressed={tab === 'cart'}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                  tab === 'cart'
                    ? 'bg-[hsl(var(--gold-hi))] text-[hsl(var(--ink))]'
                    : 'text-[hsl(var(--muted-foreground))] hover:text-foreground'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
                <span>{isAr ? `السلة (${count})` : tx`Cart (${count})`}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                aria-pressed={tab === 'history'}
                className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                  tab === 'history'
                    ? 'bg-[hsl(var(--gold-hi))] text-[hsl(var(--ink))]'
                    : 'text-[hsl(var(--muted-foreground))] hover:text-foreground'
                }`}
              >
                <Clock className="h-3.5 w-3.5" aria-hidden />
                <span>
                  {isAr
                    ? `طلباتي الأخيرة (${recentOrders.length})`
                    : tx`Recent Orders (${recentOrders.length})`}
                </span>
              </button>
            </div>

            {/* Free-shipping progress strip */}
            {tab === 'cart' && items.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-[hsl(var(--muted-foreground))]">
                    <Truck
                      className={`h-3.5 w-3.5 shrink-0 ${
                        shipping.isFreeShipping ? 'text-emerald-500' : 'text-[hsl(var(--gold-hi))]'
                      }`}
                      aria-hidden
                    />
                    {shipping.isFreeShipping ? (
                      <span className="font-semibold text-emerald-500">
                        {isAr ? 'تهانينا! تم تفعيل الشحن المجاني لطلبك' : tx('Free KSA shipping unlocked')}
                      </span>
                    ) : (
                      <span>
                        {isAr
                          ? `أضف بقيمة ${fmt(shipping.remainingForFree)} ر.س للشحن المجاني`
                          : tx`Add ${fmt(shipping.remainingForFree)} SAR for free shipping`}
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-[hsl(var(--muted-foreground))]">
                    {shipping.progressPercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[hsl(var(--muted))]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      shipping.isFreeShipping ? 'bg-emerald-500' : 'bg-[hsl(var(--gold-hi))]'
                    }`}
                    style={{ width: `${shipping.progressPercent}%` }}
                  />
                </div>
              </div>
            )}
          </header>

          {tab === 'history' ? (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {recentOrders.length === 0 ? (
                <div className="py-16 text-center text-[hsl(var(--muted-foreground))]">
                  <Clock className="mx-auto mb-3 h-10 w-10 opacity-40" />
                  <p className="text-sm font-medium">
                    {isAr ? 'لا توجد طلبات مسجلة على هذا الجهاز بعد' : tx('No recent orders on this device yet')}
                  </p>
                  <p className="mt-1 text-xs">
                    {isAr
                      ? 'أي طلب تؤكده سيُحفظ هنا تلقائياً لإعادة طلبه أو طباعة فاتورته بنقرة واحدة.'
                      : tx('Confirmed orders are saved here for one-tap reordering and invoice printing.')}
                  </p>
                </div>
              ) : (
                recentOrders.map((order) => {
                  const orderWaUrl = buildOrderWhatsAppUrl(
                    order.items,
                    order.subtotal,
                    order.vat,
                    order.total,
                    isAr,
                    {
                      ref: order.ref,
                      city: order.city,
                      contactName: order.contactName,
                      couponCode: order.couponCode,
                      discount: order.discount,
                      shippingFee: order.shippingFee,
                    },
                  );
                  return (
                    <div
                      key={order.ref}
                      className="rounded-xl border border-[hsl(var(--gold-hi)/0.2)] bg-[hsl(var(--card))] p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-bold text-[hsl(var(--gold-hi))]" dir="ltr">
                            {order.ref}
                          </span>
                          <span className="ms-2 text-[11px] text-[hsl(var(--muted-foreground))]">
                            {fmtDate(order.createdAt)}
                            {order.city ? ` · ${order.city}` : ''}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRecentOrders(removeRecentOrder(order.ref))}
                          aria-label={isAr ? 'حذف من السجل' : tx('Remove from history')}
                          className="rounded p-1 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--muted))] hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <ul className="mt-2 space-y-1 text-xs text-[hsl(var(--muted-foreground))]">
                        {order.items.map((it) => {
                          const uLabel = isAr
                            ? UNIT_LABELS[it.unit]?.ar ?? it.unit
                            : tx(UNIT_LABELS[it.unit]?.en) ?? tx(it.unit);
                          return (
                            <li key={`${order.ref}-${it.slug}-${it.unit}`} className="truncate">
                              • {isAr ? it.nameAr : tx(it.nameEn)} × {it.qty} {uLabel}
                            </li>
                          );
                        })}
                      </ul>

                      <div className="mt-2.5 flex items-center justify-between border-t border-[hsl(var(--border))] pt-2.5">
                        <span className="text-sm font-bold tabular-nums text-[hsl(var(--gold-hi))]">
                          {fmt(order.total)} {isAr ? 'ر.س' : tx('SAR')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleReorder(order)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[hsl(var(--gold-hi))] px-3 py-1.5 text-xs font-bold text-[hsl(var(--ink))] transition hover:opacity-90"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                            <span>{isAr ? 'إعادة الطلب' : tx('Reorder')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpen(false);
                              setInvoiceOrder({
                                ref: order.ref,
                                createdAt: order.createdAt,
                                items: order.items,
                                subtotal: order.subtotal,
                                discount: order.discount,
                                couponCode: order.couponCode,
                                shippingFee: order.shippingFee,
                                vat: order.vat,
                                total: order.total,
                                contactName: order.contactName,
                                companyName: order.companyName,
                                phone: order.phone,
                                city: order.city,
                                address: order.address,
                                paymentMethod: order.paymentMethod,
                              });
                            }}
                            aria-label={isAr ? 'طباعة الفاتورة' : tx('Print invoice')}
                            title={isAr ? 'طباعة الفاتورة' : tx('Print invoice')}
                            className="inline-flex items-center justify-center rounded-lg border border-[hsl(var(--border))] bg-[hsl(var(--background))] p-1.5 text-foreground transition hover:border-[hsl(var(--gold-hi)/0.5)]"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden />
                          </button>
                          <a
                            href={orderWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={isAr ? 'إعادة الإرسال عبر واتساب' : tx('Resend via WhatsApp')}
                            className="inline-flex items-center justify-center rounded-lg border border-whatsapp/50 bg-whatsapp-surface p-1.5 text-whatsapp-ink transition hover:bg-whatsapp-surface-hover"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {items.length === 0 ? (
                  <div className="py-12 text-center text-[hsl(var(--muted-foreground))]">
                    <ShoppingBag className="mx-auto mb-3 h-12 w-12 opacity-40" />
                    <p>{isAr ? 'سلتك فارغة' : tx('Your cart is empty')}</p>
                    <Link
                      to="/products"
                      onClick={() => setOpen(false)}
                      className="mt-4 inline-block text-[hsl(var(--gold-hi))] underline underline-offset-4"
                    >
                      {isAr ? 'تصفح المنتجات' : tx('Browse products')}
                    </Link>
                    {recentOrders.length > 0 && (
                      <div className="mt-6">
                        <button
                          type="button"
                          onClick={() => setTab('history')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[hsl(var(--gold-hi)/0.4)] px-4 py-2 text-xs font-semibold text-[hsl(var(--gold-hi))] hover:bg-[hsl(var(--gold-hi)/0.1)]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                          <span>
                            {isAr
                              ? `إعادة طلب سابق (${recentOrders.length})`
                              : tx`Reorder a past order (${recentOrders.length})`}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  items.map((it) => {
                    const unitPrice = bestPrice(it.slug, it.qty, it.unit);
                    const lineTotal = unitPrice * it.qty;
                    const unitLabel = isAr
                      ? UNIT_LABELS[it.unit]?.ar ?? it.unit
                      : tx(UNIT_LABELS[it.unit]?.en) ?? tx(it.unit);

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
                            <h3 className="truncate font-semibold">{isAr ? it.nameAr : tx(it.nameEn)}</h3>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-[hsl(var(--gold-hi))]">
                              {fmt(lineTotal)} {isAr ? 'ر.س' : tx('SAR')}
                            </span>
                          </div>
                          <p className="text-xs text-[hsl(var(--muted-foreground))]">
                            {fmt(unitPrice)} {isAr ? `ر.س / ${unitLabel}` : tx`SAR / ${unitLabel}`}
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setQty(it.slug, it.qty - 1, it.unit)}
                              className="rounded border p-1.5 hover:bg-[hsl(var(--muted))]"
                              aria-label={isAr ? 'إنقاص الكمية' : tx('Decrease quantity')}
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
                              aria-label={isAr ? 'زيادة الكمية' : tx('Increase quantity')}
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            <span className="text-xs text-[hsl(var(--muted-foreground))]">{unitLabel}</span>
                            <button
                              type="button"
                              onClick={() => remove(it.slug, it.unit)}
                              className="ms-auto rounded p-1.5 text-red-500 hover:bg-red-500/10"
                              aria-label={isAr ? 'حذف المنتج' : tx('Remove item')}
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
                <footer className="space-y-2.5 border-t border-[hsl(var(--gold-hi)/0.2)] bg-[hsl(var(--card))] p-4">
                  <CouponInputBox isAr={isAr} compact />

                  <div className="space-y-1.5 pt-1 text-sm">
                    <div className="flex justify-between">
                      <span>{isAr ? 'المجموع الفرعي' : tx('Subtotal')}</span>
                      <span className="tabular-nums">
                        {fmt(subtotal)} {isAr ? 'ر.س' : tx('SAR')}
                      </span>
                    </div>
                    {discount > 0 && (
                      <div className="flex justify-between text-emerald-500">
                        <span>
                          {isAr ? 'خصم الكوبون' : tx('Coupon Discount')}
                          {coupon?.code ? ` (${coupon.code})` : ''}
                        </span>
                        <span className="tabular-nums font-semibold">
                          -{fmt(discount)} {isAr ? 'ر.س' : tx('SAR')}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[hsl(var(--muted-foreground))]">
                      <span>{isAr ? 'ضريبة القيمة المضافة (15%)' : tx('VAT (15%)')}</span>
                      <span className="tabular-nums">
                        {fmt(vat)} {isAr ? 'ر.س' : tx('SAR')}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[hsl(var(--gold-hi)/0.2)] pt-2 text-lg font-bold">
                      <span>{isAr ? 'الإجمالي' : tx('Total')}</span>
                      <span className="tabular-nums text-[hsl(var(--gold-hi))]">
                        {fmt(total)} {isAr ? 'ر.س' : tx('SAR')}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-2 pt-1">
                    <Link
                      to="/checkout"
                      onClick={() => setOpen(false)}
                      className="block w-full rounded-xl bg-[hsl(var(--gold-hi))] py-3 text-center font-bold text-[hsl(var(--ink))] transition hover:opacity-90"
                    >
                      {isAr ? 'إرسال طلب عرض سعر / تنسيق الطلب' : tx('Submit Quote Request')}
                    </Link>
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-whatsapp/50 bg-whatsapp-surface py-2.5 text-sm font-bold text-whatsapp-ink transition hover:bg-whatsapp-surface-hover"
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden />
                      <span>{isAr ? 'إرسال عبر واتساب المبيعات' : tx('Send via Sales WhatsApp')}</span>
                    </a>
                    <a
                      href={emailUrl}
                      onClick={() => setOpen(false)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-[hsl(var(--gold-hi)/0.35)] bg-[hsl(var(--background))] py-2 text-xs font-semibold text-foreground transition hover:border-[hsl(var(--gold-hi)/0.7)]"
                    >
                      <Mail className="h-3.5 w-3.5 text-[hsl(var(--gold-hi))]" aria-hidden />
                      <span>{isAr ? 'إرسال عبر البريد الرسمي (sale@alnakhlacoal.com)' : tx('Email Sales (sale@alnakhlacoal.com)')}</span>
                    </a>
                  </div>
                </footer>
              )}
            </>
          )}
        </aside>
      </div>

      <PrintableInvoiceModal
        open={Boolean(invoiceOrder)}
        onOpenChange={(v) => {
          if (!v) setInvoiceOrder(null);
        }}
        isAr={isAr}
        invoice={invoiceOrder}
      />
    </>
  );
}
