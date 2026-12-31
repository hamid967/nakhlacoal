import { describe, expect, it } from 'vitest';
import { articles } from '@/data/articles';

describe('articles catalog uniqueness', () => {
  it('contains unique IDs, unique titles, and unique images with no duplicates', () => {
    const ids = articles.map((a) => a.id);
    const titlesAr = articles.map((a) => a.titleAr);
    const titlesEn = articles.map((a) => a.titleEn);
    const images = articles.map((a) => a.image).filter(Boolean);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(titlesAr).size).toBe(titlesAr.length);
    expect(new Set(titlesEn).size).toBe(titlesEn.length);
    expect(images.length).toBe(articles.length);
    expect(new Set(images).size).toBe(images.length);
  });

  it('excludes removed overlapping duplicate slugs', () => {
    const ids = new Set(articles.map((a) => a.id));
    expect(ids.has('why-natural-charcoal')).toBe(false);
    expect(ids.has('oud-incense')).toBe(false);
  });
});
