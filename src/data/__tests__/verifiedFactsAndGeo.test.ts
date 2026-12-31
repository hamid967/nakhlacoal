import { describe, expect, it } from 'vitest';
import { getVerifiedFacts } from '@/data/verifiedFacts';
import { HOME_GEO_FAQS, buildHomeGeoJsonLd } from '@/data/geoFaq';
import { trademarks } from '@/data/trademarks';
import { products } from '@/data/products';
import { articles } from '@/data/articles';
import { BENCHMARK_SPECS } from '@/data/charcoalSpecs';
import { brand } from '@/lib/brand';

describe('verifiedFacts', () => {
  it('derives exact counts directly from live registries and benchmark specs', () => {
    const facts = getVerifiedFacts();
    const byId = Object.fromEntries(facts.map((f) => [f.id, f]));

    expect(byId['saip-marks'].value).toBe(String(trademarks.length));
    expect(byId['product-lines'].value).toBe(String(products.length));
    expect(byId['guides-count'].value).toBe(String(articles.length));
    expect(byId['fixed-carbon'].value).toBe(BENCHMARK_SPECS.carbon.value);
    expect(byId['max-ash'].value).toBe(BENCHMARK_SPECS.ash.value);
    expect(byId['max-moisture'].value).toBe(BENCHMARK_SPECS.moisture.value);
  });
});

describe('geoFaq & JSON-LD', () => {
  it('keeps bilingual answers grounded in live legal, trademark, and contact data', () => {
    expect(HOME_GEO_FAQS.length).toBeGreaterThanOrEqual(4);
    const serialized = JSON.stringify(HOME_GEO_FAQS);
    expect(serialized).toContain(brand.legal.cr);
    expect(serialized).toContain(brand.legal.vat);
    expect(serialized).toContain(brand.footer.phone);
    expect(serialized).toContain(brand.footer.email);
    expect(serialized).toContain(BENCHMARK_SPECS.carbon.value);
    expect(HOME_GEO_FAQS[1].aAr).toContain('لا يقل عن 85%');
    expect(HOME_GEO_FAQS[1].aAr).toContain('أقل من 3%');
    expect(HOME_GEO_FAQS[1].aAr).toContain('أقل من 6%');
  });

  it('builds valid FAQPage and ItemList JSON-LD schemas for ar and en', () => {
    for (const lang of ['ar', 'en'] as const) {
      const [faqSchema, listSchema] = buildHomeGeoJsonLd(lang);
      expect(faqSchema['@type']).toBe('FAQPage');
      expect(faqSchema.inLanguage).toBe(lang);
      expect(faqSchema.mainEntity).toHaveLength(HOME_GEO_FAQS.length);

      expect(listSchema['@type']).toBe('ItemList');
      expect(listSchema.numberOfItems).toBe(products.length);
      expect(listSchema.itemListElement).toHaveLength(products.length);
    }
  });
});
