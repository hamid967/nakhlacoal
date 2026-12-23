// Indicative prices in SAR across retail, carton, and wholesale/export tonnage tiers.
// Final commercial pricing for large export contracts is confirmed by the sales team.
export type PriceUnit = 'kg' | 'carton' | 'ton';
export type PriceTier = { unit: PriceUnit; sar: number; minQty: number };

export const PRICING: Record<string, PriceTier[]> = {
  bbq: [
    { unit: 'kg', sar: 18, minQty: 1 },
    { unit: 'kg', sar: 16, minQty: 50 },
    { unit: 'carton', sar: 165, minQty: 1 },
    { unit: 'carton', sar: 150, minQty: 25 },
    { unit: 'ton', sar: 13000, minQty: 1 },
  ],
  coconut: [
    { unit: 'kg', sar: 28, minQty: 1 },
    { unit: 'kg', sar: 25, minQty: 50 },
    { unit: 'carton', sar: 255, minQty: 1 },
    { unit: 'carton', sar: 235, minQty: 25 },
    { unit: 'ton', sar: 21000, minQty: 1 },
  ],
  hookah: [
    { unit: 'carton', sar: 95, minQty: 1 },
    { unit: 'carton', sar: 85, minQty: 20 },
    { unit: 'ton', sar: 15500, minQty: 1 },
  ],
  incense: [
    { unit: 'carton', sar: 45, minQty: 1 },
    { unit: 'carton', sar: 38, minQty: 30 },
    { unit: 'ton', sar: 14500, minQty: 1 },
  ],
  compressed: [
    { unit: 'kg', sar: 14, minQty: 1 },
    { unit: 'carton', sar: 130, minQty: 1 },
    { unit: 'ton', sar: 11000, minQty: 1 },
  ],
  export: [{ unit: 'ton', sar: 12500, minQty: 1 }],
};

export const VAT_RATE = 0.15;

export const UNIT_LABELS: Record<PriceUnit, { ar: string; en: string; packHintAr: string; packHintEn: string }> = {
  kg: { ar: 'كجم', en: 'kg', packHintAr: 'عبوة 1 كجم', packHintEn: '1 kg pack' },
  carton: { ar: 'كرتون', en: 'carton', packHintAr: 'كرتون جملة', packHintEn: 'Wholesale carton' },
  ton: { ar: 'طن', en: 'ton', packHintAr: 'طن متري', packHintEn: 'Metric ton' },
};

export function bestPrice(slug: string, qty: number, unit: PriceUnit): number {
  const unitTiers = (PRICING[slug] || []).filter((t) => t.unit === unit);
  if (!unitTiers.length) return 0;
  const matched = unitTiers.filter((t) => qty >= t.minQty);
  if (!matched.length) return Math.max(...unitTiers.map((t) => t.sar));
  return Math.min(...matched.map((t) => t.sar));
}

export function availableUnits(slug: string): PriceUnit[] {
  return Array.from(new Set((PRICING[slug] || []).map((t) => t.unit)));
}

export interface VolumeDiscountInfo {
  rate: number;
  labelAr: string;
  labelEn: string;
  nextThreshold: number | null;
  nextRate: number | null;
}

/** Transparent wholesale & export volume discount ladder for carton and ton calculations. */
export function getVolumeDiscount(unit: 'carton' | 'ton', qty: number): VolumeDiscountInfo {
  if (unit === 'ton') {
    if (qty >= 20) {
      return { rate: 0.15, labelAr: 'خصم حاوية 40 قدم (15%)', labelEn: '40ft Container Tier (15%)', nextThreshold: null, nextRate: null };
    }
    if (qty >= 10) {
      return { rate: 0.1, labelAr: 'خصم حاوية 20 قدم (10%)', labelEn: '20ft Container Tier (10%)', nextThreshold: 20, nextRate: 0.15 };
    }
    if (qty >= 3) {
      return { rate: 0.05, labelAr: 'خصم جملة (5%)', labelEn: 'Wholesale Tier (5%)', nextThreshold: 10, nextRate: 0.1 };
    }
    return { rate: 0, labelAr: 'السعر القياسي', labelEn: 'Standard Rate', nextThreshold: 3, nextRate: 0.05 };
  }

  // Cartons
  if (qty >= 100) {
    return { rate: 0.15, labelAr: 'خصم موزعين (15%)', labelEn: 'Distributor Tier (15%)', nextThreshold: null, nextRate: null };
  }
  if (qty >= 50) {
    return { rate: 0.1, labelAr: 'خصم مطاعم ومقاهي (10%)', labelEn: 'HoReCa Tier (10%)', nextThreshold: 100, nextRate: 0.15 };
  }
  if (qty >= 25) {
    return { rate: 0.05, labelAr: 'خصم جملة (5%)', labelEn: 'Bulk Tier (5%)', nextThreshold: 50, nextRate: 0.1 };
  }
  return { rate: 0, labelAr: 'السعر القياسي', labelEn: 'Standard Rate', nextThreshold: 25, nextRate: 0.05 };
}
