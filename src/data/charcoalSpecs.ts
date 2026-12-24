/**
 * Single source of truth for Palm Charcoal technical benchmarks and per-line specs.
 * Kept consistent across HomeHero, HomeQuality, CharcoalFinder, Products, and Quality.
 */

export type ProductSpec = {
  burn: string;
  ash: string;
  carbon: string;
  moisture: string;
  heat: string;
  packaging: string;
};

/** Brand-wide guaranteed baseline across our charcoal lines. */
export const BENCHMARK_SPECS = {
  moisture: {
    value: '< 6%',
    numericMax: 6,
    labelAr: 'الرطوبة',
    labelEn: 'Moisture',
  },
  carbon: {
    value: '≥ 85%',
    numericMin: 85,
    labelAr: 'الكربون الثابت',
    labelEn: 'Fixed carbon',
  },
  ash: {
    value: '< 3%',
    numericMax: 3,
    labelAr: 'الرماد',
    labelEn: 'Ash',
  },
  burn: {
    valueAr: 'حتى 4–5 ساعات',
    valueEn: 'Up to 4–5 h',
    labelAr: 'مدة الاحتراق',
    labelEn: 'Burn time',
  },
  heat: {
    valueAr: 'حتى 750°م',
    valueEn: 'Up to 750°C',
    raw: '750°C',
    labelAr: 'ذروة الحرارة',
    labelEn: 'Peak heat',
  },
} as const;

/** Per-product specifications (every line meets or exceeds BENCHMARK_SPECS). */
export const PRODUCT_SPECS: Record<
  'coconut' | 'incense' | 'hookah' | 'bbq' | 'compressed' | 'export',
  ProductSpec
> = {
  coconut: {
    burn: '2–3 h',
    ash: '< 2%',
    carbon: '88%',
    moisture: '< 5%',
    heat: '650°C+',
    packaging: '1 / 5 / 10 kg',
  },
  incense: {
    burn: '~45 min',
    ash: '< 2%',
    carbon: '85%',
    moisture: '< 5%',
    heat: '500°C',
    packaging: '80 discs / pack (33mm / 40mm)',
  },
  hookah: {
    burn: '90+ min',
    ash: '< 1.5%',
    carbon: '90%',
    moisture: '< 4%',
    heat: '600°C',
    packaging: '1 kg (72/96/108 cubes)',
  },
  bbq: {
    burn: '3–4 h',
    ash: '< 3%',
    carbon: '85%',
    moisture: '< 6%',
    heat: '700°C+',
    packaging: '1 / 5 / 10 / 15 kg',
  },
  compressed: {
    burn: '4–5 h',
    ash: '< 3%',
    carbon: '86%',
    moisture: '< 6%',
    heat: '750°C+',
    packaging: '10 kg commercial cartons',
  },
  export: {
    burn: '3–5 h',
    ash: '< 3%',
    carbon: '≥ 85%',
    moisture: '< 6%',
    heat: '700°C+',
    packaging: '20 / 40 ft container',
  },
};
