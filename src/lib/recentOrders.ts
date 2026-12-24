import type { CartItem } from '@/contexts/CartContext';

export interface RecentOrder {
  ref: string;
  createdAt: string;
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shippingFee?: number;
  vat: number;
  total: number;
  city?: string;
  address?: string;
  companyName?: string;
  contactName?: string;
  phone?: string;
  paymentMethod?: 'sales_coordination' | 'moyasar' | 'bank_transfer' | 'cash_on_delivery';
  status?: string;
  items: CartItem[];
}

const STORAGE_KEY = 'palmcharcoal_recent_orders_v1';
export const RECENT_ORDERS_EVENT = 'palm:recent-orders-updated';

export function loadRecentOrders(): RecentOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (o): o is RecentOrder =>
        Boolean(o && typeof o.ref === 'string' && Array.isArray(o.items) && o.items.length > 0),
    );
  } catch {
    return [];
  }
}

export function saveRecentOrder(order: RecentOrder): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadRecentOrders().filter((o) => o.ref !== order.ref);
    const next = [order, ...existing].slice(0, 10);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function removeRecentOrder(ref: string): RecentOrder[] {
  if (typeof window === 'undefined') return [];
  const next = loadRecentOrders().filter((o) => o.ref !== ref);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(RECENT_ORDERS_EVENT));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
