import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import type { CartItem } from '@/contexts/CartContext';

export const FREE_SHIPPING_THRESHOLD = 300;

export interface AppliedCoupon {
  id: string | null;
  code: string;
  discountType: 'percent' | 'amount';
  discountValue: number;
  minOrderSar: number;
  source: 'supabase' | 'fallback';
}

export interface CouponValidationResult {
  ok: boolean;
  coupon?: AppliedCoupon;
  error?: string;
}

export interface ShippingEstimate {
  shippingFee: number;
  isFreeShipping: boolean;
  remainingForFree: number;
  progressPercent: number;
  threshold: number;
  etaAr: string;
  etaEn: string;
  zoneAr: string;
  zoneEn: string;
}

export interface SavedBuyerProfile {
  buyer_type: 'individual' | 'business';
  contact_name: string;
  phone: string;
  email: string;
  company_name: string;
  city: string;
  address: string;
}

const BUYER_PROFILE_KEY = 'palmcharcoal_buyer_profile_v1';

const FALLBACK_COUPONS: Record<string, Omit<AppliedCoupon, 'id' | 'source'>> = {
  NAKHLA10: {
    code: 'NAKHLA10',
    discountType: 'percent',
    discountValue: 10,
    minOrderSar: 100,
  },
  PALM25: {
    code: 'PALM25',
    discountType: 'amount',
    discountValue: 25,
    minOrderSar: 200,
  },
};

const FAST_HUB_RE = /(جدة|جده|مكة|مكه|jeddah|makkah|mecca)/i;
const MAJOR_CITY_RE = /(الرياض|رياض|الدمام|دمام|الخبر|خبر|المدينة|مدينه|الطائف|طائف|riyadh|dammam|khobar|madinah|medina|taif)/i;

/** Calculates transparent Saudi delivery fee, free-shipping progress, and ETA. */
export function calculateShipping(
  subtotalAfterDiscount: number,
  city = '',
  items: CartItem[] = [],
): ShippingEstimate {
  const safeSubtotal = Math.max(0, subtotalAfterDiscount);
  const hasTonOrder = items.some((i) => i.unit === 'ton');
  const remainingForFree = hasTonOrder
    ? 0
    : Math.max(0, Math.round((FREE_SHIPPING_THRESHOLD - safeSubtotal) * 100) / 100);
  const isFreeShipping = safeSubtotal > 0 && (hasTonOrder || safeSubtotal >= FREE_SHIPPING_THRESHOLD);
  const progressPercent = hasTonOrder
    ? 100
    : Math.min(100, Math.round((safeSubtotal / FREE_SHIPPING_THRESHOLD) * 100));

  const trimmedCity = city.trim();
  let baseFee = 35;
  let etaAr = '2–3 أيام عمل';
  let etaEn = '2–3 business days';
  let zoneAr = 'شحن قياسي داخل المملكة';
  let zoneEn = 'Standard KSA shipping';

  if (trimmedCity) {
    if (FAST_HUB_RE.test(trimmedCity)) {
      baseFee = 25;
      etaAr = 'خلال 24 ساعة';
      etaEn = 'Within 24 hours';
      zoneAr = 'توصيل سريع — المنطقة الغربية';
      zoneEn = 'Express — Western Region';
    } else if (MAJOR_CITY_RE.test(trimmedCity)) {
      baseFee = 35;
      etaAr = '2–3 أيام عمل';
      etaEn = '2–3 business days';
      zoneAr = 'المدن الرئيسية بالمملكة';
      zoneEn = 'Major Saudi Cities';
    } else {
      baseFee = 45;
      etaAr = '3–5 أيام عمل';
      etaEn = '3–5 business days';
      zoneAr = 'شحن لكافة مدن المملكة';
      zoneEn = 'Nationwide KSA Delivery';
    }
  }

  return {
    shippingFee: safeSubtotal === 0 || isFreeShipping ? 0 : baseFee,
    isFreeShipping,
    remainingForFree,
    progressPercent,
    threshold: FREE_SHIPPING_THRESHOLD,
    etaAr,
    etaEn,
    zoneAr,
    zoneEn,
  };
}

/** Computes SAR discount amount safely clamped to subtotal. */
export function computeCouponDiscount(coupon: AppliedCoupon | null, subtotal: number): number {
  if (!coupon || subtotal <= 0) return 0;
  if (coupon.minOrderSar > 0 && subtotal < coupon.minOrderSar) return 0;
  const raw =
    coupon.discountType === 'percent'
      ? subtotal * (Math.min(100, Math.max(0, coupon.discountValue)) / 100)
      : Math.max(0, coupon.discountValue);
  return Math.min(subtotal, Math.round(raw * 100) / 100);
}

/** Validates a promo code against live Admin coupons in Supabase with safe fallback. */
export async function validateCouponCode(
  rawCode: string,
  subtotal: number,
  isAr: boolean,
): Promise<CouponValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code || code.length < 3 || !/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return {
      ok: false,
      error: isAr ? 'يرجى إدخال كود خصم صحيح (أحرف وأرقام فقط)' : 'Please enter a valid promo code',
    };
  }

  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('coupons')
        .select('id, code, discount_type, discount_value, min_order_sar, max_uses, uses_count, starts_at, ends_at, is_active')
        .eq('code', code)
        .maybeSingle();

      if (!error && data) {
        const row = data as {
          id: string;
          code: string;
          discount_type: 'percent' | 'amount';
          discount_value: number;
          min_order_sar: number | null;
          max_uses: number | null;
          uses_count: number | null;
          starts_at: string | null;
          ends_at: string | null;
          is_active: boolean;
        };

        const now = Date.now();
        if (!row.is_active) {
          return { ok: false, error: isAr ? 'هذا الكوبون غير مفعّل حالياً' : 'This coupon is currently inactive' };
        }
        if (row.starts_at && new Date(row.starts_at).getTime() > now) {
          return { ok: false, error: isAr ? 'هذا الكوبون لم يبدأ تفعيله بعد' : 'This coupon is not active yet' };
        }
        if (row.ends_at && new Date(row.ends_at).getTime() < now) {
          return { ok: false, error: isAr ? 'انتهت صلاحية هذا الكوبون' : 'This coupon has expired' };
        }
        if (row.max_uses != null && (row.uses_count ?? 0) >= row.max_uses) {
          return { ok: false, error: isAr ? 'تم استنفاد الحد الأقصى لاستخدام الكوبون' : 'Coupon usage limit reached' };
        }
        const minOrder = Number(row.min_order_sar) || 0;
        if (minOrder > 0 && subtotal < minOrder) {
          return {
            ok: false,
            error: isAr
              ? `الحد الأدنى لتفعيل هذا الكوبون هو ${minOrder} ر.س`
              : `Minimum order for this coupon is ${minOrder} SAR`,
          };
        }

        return {
          ok: true,
          coupon: {
            id: row.id,
            code: row.code,
            discountType: row.discount_type === 'amount' ? 'amount' : 'percent',
            discountValue: Number(row.discount_value) || 0,
            minOrderSar: minOrder,
            source: 'supabase',
          },
        };
      }

      // If Supabase succeeded with no matching row, still allow built-in welcome codes only if table didn't define them
      if (!error && !data && !FALLBACK_COUPONS[code]) {
        return { ok: false, error: isAr ? 'كود الخصم غير موجود' : 'Promo code not found' };
      }
    } catch {
      // Fall through to local fallback coupons if network/RLS blocks read
    }
  }

  const fb = FALLBACK_COUPONS[code];
  if (!fb) {
    return { ok: false, error: isAr ? 'كود الخصم غير صحيح أو منتهي الصلاحية' : 'Invalid or expired promo code' };
  }
  if (fb.minOrderSar > 0 && subtotal < fb.minOrderSar) {
    return {
      ok: false,
      error: isAr
        ? `الحد الأدنى لتفعيل ${fb.code} هو ${fb.minOrderSar} ر.س`
        : `Minimum order for ${fb.code} is ${fb.minOrderSar} SAR`,
    };
  }

  return {
    ok: true,
    coupon: {
      id: null,
      ...fb,
      source: 'fallback',
    },
  };
}

/** Best-effort increment of coupon uses_count after order confirmation. */
export async function recordCouponUsage(coupon: AppliedCoupon | null): Promise<void> {
  if (!coupon || coupon.source !== 'supabase' || !coupon.id || !isSupabaseConfigured) return;
  try {
    const { data } = await supabase
      .from('coupons')
      .select('uses_count')
      .eq('id', coupon.id)
      .maybeSingle();
    const current = Number((data as { uses_count?: number } | null)?.uses_count) || 0;
    await supabase
      .from('coupons')
      .update({ uses_count: current + 1 } as never)
      .eq('id', coupon.id);
  } catch {
    // Non-blocking: RLS may restrict anonymous updates
  }
}

export function loadSavedBuyerProfile(): Partial<SavedBuyerProfile> | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(BUYER_PROFILE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedBuyerProfile>;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveBuyerProfile(profile: SavedBuyerProfile): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BUYER_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearBuyerProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(BUYER_PROFILE_KEY);
  } catch {
    // Ignore
  }
}
