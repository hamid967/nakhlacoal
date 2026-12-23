import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { bestPrice, VAT_RATE } from '@/data/pricing';
import { computeCouponDiscount, type AppliedCoupon } from '@/lib/checkoutHelpers';

export type CartUnit = 'kg' | 'carton' | 'ton';
export type CartItem = {
  slug: string;
  nameAr: string;
  nameEn: string;
  image?: string;
  qty: number;
  unit: CartUnit;
};

type CartCtx = {
  items: CartItem[];
  count: number;
  subtotal: number;
  coupon: AppliedCoupon | null;
  discount: number;
  discountedSubtotal: number;
  couponMinNotMet: boolean;
  vat: number;
  total: number;
  applyCoupon: (coupon: AppliedCoupon) => void;
  removeCoupon: () => void;
  add: (item: Omit<CartItem, 'qty'> & { qty?: number }) => void;
  remove: (slug: string, unit?: CartUnit) => void;
  setQty: (slug: string, qty: number, unit?: CartUnit) => void;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = 'palmcharcoal_cart_v1';
const COUPON_KEY = 'palmcharcoal_coupon_v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  });
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(() => {
    try {
      const raw = localStorage.getItem(COUPON_KEY);
      return raw ? (JSON.parse(raw) as AppliedCoupon) : null;
    } catch {
      return null;
    }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    if (coupon) {
      localStorage.setItem(COUPON_KEY, JSON.stringify(coupon));
    } else {
      localStorage.removeItem(COUPON_KEY);
    }
  }, [coupon]);

  const value = useMemo<CartCtx>(() => {
    const subtotal = items.reduce((s, i) => s + bestPrice(i.slug, i.qty, i.unit) * i.qty, 0);
    const couponMinNotMet = Boolean(coupon && coupon.minOrderSar > 0 && subtotal < coupon.minOrderSar);
    const discount = computeCouponDiscount(coupon, subtotal);
    const discountedSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);
    const vat = Math.round(discountedSubtotal * VAT_RATE * 100) / 100;
    const total = Math.round((discountedSubtotal + vat) * 100) / 100;

    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal,
      coupon,
      discount,
      discountedSubtotal,
      couponMinNotMet,
      vat,
      total,
      applyCoupon: (next) => setCoupon(next),
      removeCoupon: () => setCoupon(null),
      add: (it) => setItems((prev) => {
        const idx = prev.findIndex((p) => p.slug === it.slug && p.unit === it.unit);
        const qty = Math.max(1, it.qty ?? 1);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty };
          return next;
        }
        return [...prev, { ...it, qty }];
      }),
      remove: (slug, unit) =>
        setItems((p) =>
          p.filter((i) => (unit ? !(i.slug === slug && i.unit === unit) : i.slug !== slug)),
        ),
      setQty: (slug, qty, unit) =>
        setItems((p) =>
          p.map((i) =>
            i.slug === slug && (!unit || i.unit === unit)
              ? { ...i, qty: Math.max(1, qty) }
              : i,
          ),
        ),
      clear: () => {
        setItems([]);
        setCoupon(null);
      },
      open,
      setOpen,
    };
  }, [items, coupon, open]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const noopCart: CartCtx = {
  items: [],
  count: 0,
  subtotal: 0,
  coupon: null,
  discount: 0,
  discountedSubtotal: 0,
  couponMinNotMet: false,
  vat: 0,
  total: 0,
  applyCoupon: () => {},
  removeCoupon: () => {},
  add: () => {},
  remove: () => {},
  setQty: () => {},
  clear: () => {},
  open: false,
  setOpen: () => {},
};

export function useCart() {
  return useContext(Ctx) ?? noopCart;
}
