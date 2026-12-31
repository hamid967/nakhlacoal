import { describe, expect, it } from 'vitest';
import {
  GUIDE_DISCOUNT_LADDER,
  SITE_DIRECTORY,
  answerGuideQuery,
  formatPriceTiers,
  getAllGuideProducts,
  getPageContextTip,
  getWelcomeReply,
  normalizeGuideQuery,
} from '@/lib/offlineGuide';
import { products } from '@/data/products';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { trademarks } from '@/data/trademarks';
import { brand } from '@/lib/brand';

describe('offlineGuide', () => {
  it('normalizes Arabic diacritics, alef variants, taa marbuta, and alef maqsura', () => {
    expect(normalizeGuideQuery('أُسْعَارُ الْجُمْلَةِ الشِّيشَةُ')).toBe('اسعار الجمله الشيشه');
    expect(normalizeGuideQuery('إصدار آمن — مقهى')).toBe('اصدار امن مقهي');
    expect(normalizeGuideQuery('  Coconut   BBQ! ')).toBe('coconut bbq');
  });

  it('returns welcome reply for empty queries', () => {
    const reply = answerGuideQuery('   ');
    expect(reply.id).toBe(getWelcomeReply().id);
    expect(reply.titleAr).toContain('مرشد فحم النخلة');
  });

  it('returns all 6 official products with non-empty specs and prices', () => {
    const cards = getAllGuideProducts();
    expect(cards).toHaveLength(products.length);
    for (const card of cards) {
      expect(card.nameAr.length).toBeGreaterThan(0);
      expect(card.nameEn.length).toBeGreaterThan(0);
      expect(card.burn.length).toBeGreaterThan(0);
      expect(card.ash.length).toBeGreaterThan(0);
      expect(card.carbon.length).toBeGreaterThan(0);
      expect(card.moisture.length).toBeGreaterThan(0);
      expect(card.priceSummaryAr.length).toBeGreaterThan(0);
      expect(card.priceSummaryEn.length).toBeGreaterThan(0);
      expect(card.to).toBe(`/products/${card.slug}`);
    }
  });

  it('formats price tiers for every product slug in both languages', () => {
    for (const p of products) {
      expect(formatPriceTiers(p.slug, 'ar')).toMatch(/ر\.س|عرض السعر/);
      expect(formatPriceTiers(p.slug, 'en')).toMatch(/SAR|quotation/i);
    }
  });

  it.each([
    ['فحم جوز الهند الأصلي', 'product-coconut'],
    ['original coconut charcoal', 'product-coconut'],
    ['فحم البخور 80 قرصاً', 'product-incense'],
    ['quick-light incense discs', 'product-incense'],
    ['فحم المعسل والشيشة', 'product-hookah'],
    ['shisha hookah charcoal', 'product-hookah'],
    ['فحم الشواء والرحلات', 'product-bbq'],
    ['bbq grill charcoal', 'product-bbq'],
    ['فحم المطاعم المضغوط', 'product-compressed'],
    ['horeca restaurant charcoal', 'product-compressed'],
    ['التصدير الدولي وحاويات', 'product-export'],
    ['export private label', 'product-export'],
  ])('matches query "%s" to %s', (query, expectedId) => {
    const reply = answerGuideQuery(query);
    expect(reply.id).toBe(expectedId);
    expect(reply.products?.length).toBe(1);
    expect(reply.facts?.length).toBeGreaterThan(4);
  });

  it('routes pricing & per-kg cost questions to the prices reply including discount ladder', () => {
    const reply = answerGuideQuery('بكم الكيلو وما هي خصومات الجملة؟');
    expect(reply.id).toBe('prices');
    expect(reply.bodyAr).toContain('15%');
    expect(reply.bodyEn).toContain('15%');
    for (const tier of [...GUIDE_DISCOUNT_LADDER.carton, ...GUIDE_DISCOUNT_LADDER.ton]) {
      expect(reply.facts?.some((f) => f.valueAr.includes(`${tier.rate}%`))).toBe(true);
    }
  });

  it('returns certified range-wide benchmark specs', () => {
    const reply = answerGuideQuery('ما هي المواصفات الفنية ونسبة الرماد؟');
    expect(reply.id).toBe('specs');
    expect(reply.products).toHaveLength(products.length);
    const values = reply.facts?.map((f) => f.valueEn) ?? [];
    expect(values).toContain(BENCHMARK_SPECS.moisture.value);
    expect(values).toContain(BENCHMARK_SPECS.carbon.value);
    expect(values).toContain(BENCHMARK_SPECS.ash.value);
  });

  it('explains quote-based ordering without online card checkout', () => {
    const reply = answerGuideQuery('كيف أطلب وما هي طريقة الدفع والشحن؟');
    expect(reply.id).toBe('ordering');
    expect(reply.bodyAr).toContain('دون دفع إلكتروني');
    expect(reply.bodyEn.toLowerCase()).toContain('no online card checkout');
  });

  it('includes legal CR, VAT, contact channels, and all registered SAIP trademarks', () => {
    const reply = answerGuideQuery('معلومات الشركة والسجل التجاري والعلامات التجارية');
    expect(reply.id).toBe('company');
    const serialized = JSON.stringify(reply);
    expect(serialized).toContain(brand.legal.cr);
    expect(serialized).toContain(brand.legal.vat);
    expect(serialized).toContain(brand.footer.email);
    expect(serialized).toContain(brand.footer.phone);
    for (const tm of trademarks) {
      expect(serialized).toContain(tm.registrationNo);
    }
  });

  it('returns honest offline fallback with site shortcuts for unknown queries', () => {
    const reply = answerGuideQuery('zzzz-unknown-topic-xyz');
    expect(reply.id).toBe('fallback');
    expect(reply.links?.length).toBeGreaterThan(0);
    expect(reply.products?.length).toBe(3);
  });

  it('provides accurate page context tips including /products/al-nakhla-coal alias', () => {
    expect(getPageContextTip('/products/coconut')?.titleAr).toContain('جوز الهند');
    expect(getPageContextTip('/products/al-nakhla-coal')?.titleAr).toContain('بخور');
    expect(getPageContextTip('/wholesale')?.titleAr).toContain('الجملة');
    expect(getPageContextTip('/export')?.titleAr).toContain('التصدير');
    expect(getPageContextTip('/')).toBeNull();
  });

  it('contains valid internal paths in SITE_DIRECTORY', () => {
    expect(SITE_DIRECTORY.length).toBeGreaterThan(15);
    for (const entry of SITE_DIRECTORY) {
      expect(entry.to.startsWith('/')).toBe(true);
      expect(entry.labelAr.length).toBeGreaterThan(0);
      expect(entry.labelEn.length).toBeGreaterThan(0);
    }
  });
});
