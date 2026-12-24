import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  DISC_COUNT, IMAGE_WIDTHS, PRODUCT_URL, faq, features, hospitality, inquiryUrl, orderMessage, orderUrl, product,
  productImages, productJsonLd, safetyNote, seo, specCards, specsTable, trade, imgUrl,
} from '../alNakhlaProduct';
import { WHATSAPP_NUMBER } from '@/lib/brand';

describe('al-nakhla product data', () => {
  it('has the six original images, each with every generated size on disk', () => {
    expect(productImages).toHaveLength(6);
    for (const img of productImages) {
      expect(img.alt.ar.length).toBeGreaterThan(10);
      expect(img.alt.en.length).toBeGreaterThan(10);
      for (const w of IMAGE_WIDTHS) {
        for (const ext of ['webp', 'avif'] as const) {
          expect(existsSync(join('public', imgUrl(img.file, w, ext))), `${img.file}-${w}.${ext}`).toBe(true);
        }
      }
      expect(existsSync(join('public', imgUrl(img.file, 160)))).toBe(true);
      expect(existsSync(join('design-source/al-nakhla', `${img.file}.jpg`)), `original ${img.file}`).toBe(true);
    }
  });

  it('builds the approved WhatsApp order message with quantity and product url', () => {
    const msg = orderMessage(3);
    expect(msg).toContain('أرغب في طلب فحم النخلة للبخور.');
    expect(msg).toContain(`عدد الأقراص: ${DISC_COUNT} قرصًا`);
    expect(msg).toContain('الكمية المطلوبة: 3');
    expect(msg.trim().endsWith(PRODUCT_URL)).toBe(true);
    if (WHATSAPP_NUMBER) {
      const url = new URL(orderUrl(3));
      expect(url.origin + url.pathname).toBe(`https://wa.me/${WHATSAPP_NUMBER}`);
      expect(url.searchParams.get('text')).toBe(msg);
      expect(new URL(inquiryUrl()).searchParams.get('text')).toContain(PRODUCT_URL);
    } else {
      expect(orderUrl(3)).toBe('/contact');
      expect(inquiryUrl()).toBe('/contact');
    }
    expect(orderMessage(0)).toContain('الكمية المطلوبة: 1');
  });

  it('declares no unverified claims (certificates, burn time, chemical-free, price)', () => {
    const copy = JSON.stringify([product, features, faq, specsTable, specCards, hospitality, trade, seo, productImages]);
    const banned = [/ISO/i, /SASO/i, /ZATCA/i, /شهادة/, /خالٍ|خالي/, /كيميائ/, /chemical/i, /دقيقة|ساعة|ساعات/, /minutes|hours/i, /ريال|﷼|SAR/, /100\s*%/, /(صنع|صناعة|منتج|فحم)\s+سعودي/, /made in|Saudi-made|Saudi palm/i, /مستوردة|فحم صيني|منتج صيني|Chinese/i];
    for (const re of banned) expect(copy, String(re)).not.toMatch(re);
  });

  it('mentions carbon-monoxide safety and closed spaces', () => {
    expect(safetyNote.text.ar).toMatch(/أول أكسيد الكربون/);
    expect(safetyNote.text.ar).toMatch(/الأماكن المغلقة/);
    expect(safetyNote.text.en).toMatch(/carbon monoxide/i);
  });

  it('Product JSON-LD carries no offers, ratings or reviews', () => {
    for (const lang of ['ar', 'en'] as const) {
      const ld = productJsonLd(lang) as Record<string, unknown>;
      expect(ld['@type']).toBe('Product');
      expect(ld).not.toHaveProperty('offers');
      expect(ld).not.toHaveProperty('aggregateRating');
      expect(ld).not.toHaveProperty('review');
      expect((ld.image as string[]).every((u) => u.startsWith('https://alnakhlacoal.com/images/'))).toBe(true);
    }
    expect(seo.title.ar).toBe('فحم النخلة للبخور سريع الاشتعال | 80 قرصًا');
  });

  it('answers all seven requested FAQ questions', () => {
    expect(faq).toHaveLength(7);
    expect(features).toHaveLength(5);
    expect(specsTable).toHaveLength(8);
  });
});
