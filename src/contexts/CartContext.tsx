import { createContext, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { bestPrice, VAT_RATE } from '@/data/pricing';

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
  vat: number;
  total: number;
  add: (item: Omit<CartItem, 'qty'> & { qty?: number }) => void;
  remove: (slug: string, unit?: CartUnit) => void;
  setQty: (slug: string, qty: number, unit?: CartUnit) => void;
  clear: () => void;
  open: boolean;
  setOpen: (v: boolean) => void;
};

const Ctx = createContext<CartCtx | null>(null);
const KEY = 'palmcharcoal_cart_v1';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const value = useMemo<CartCtx>(() => {
    const subtotal = items.reduce((s, i) => s + bestPrice(i.slug, i.qty, i.unit) * i.qty, 0);
    const vat = subtotal * VAT_RATE;
    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      subtotal,
      vat,
      total: subtotal + vat,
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
      clear: () => setItems([]),
      open,
      setOpen,
    };
  }, [items, open]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const noopCart: CartCtx = {
  items: [],
  count: 0,
  subtotal: 0,
  vat: 0,
  total: 0,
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
