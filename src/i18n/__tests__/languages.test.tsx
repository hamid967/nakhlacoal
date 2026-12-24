import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import i18n, { setLanguage } from '@/i18n';
import { LANGUAGES } from '@/i18n/languages';
import { tx } from '@/i18n/tx';
import { LanguageToggle } from '@/components/LanguageToggle';
import en from '../locales/en.json';
import tr from '../locales/tr.json';
import zh from '../locales/zh.json';
import fr from '../locales/fr.json';
import contentEn from '../locales/content.en.json';
import contentTr from '../locales/content.tr.json';
import contentZh from '../locales/content.zh.json';
import contentFr from '../locales/content.fr.json';

const flat = (o: unknown, p = ''): string[] =>
  o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => flat(v, `${p}.${k}`)) : [p];
const slots = (s: string) => [...new Set(s.match(/\{\d+\}/g) ?? [])].sort();
const content = { tr: contentTr, zh: contentZh, fr: contentFr } as Record<string, Record<string, string>>;

describe('dictionaries', () => {
  it('offers Arabic first, then English, Turkish, Chinese and French', () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual(['ar', 'en', 'tr', 'zh', 'fr']);
  });

  it.each([['tr', tr], ['zh', zh], ['fr', fr]])('%s has every interface key', (_, dict) => {
    expect(flat(dict)).toEqual(flat(en));
  });

  it.each(Object.entries(content))('%s content is complete and never blank', (lang, dict) => {
    expect(Object.keys(dict).sort()).toEqual(Object.keys(content.fr).sort());
    expect(Object.keys(contentEn).filter((k) => !(k in dict))).toEqual([]);
    expect(Object.entries(dict).filter(([, v]) => !v.trim())).toEqual([]);
    // Every number or name put into the sentence survives translation. The product
    // counter drops the English plural "s" slots on purpose.
    const broken = Object.entries(dict).filter(
      ([k, v]) => !k.includes('product{3}') && slots(k).join() !== slots(v).join(),
    );
    expect(broken, lang).toEqual([]);
  });
});

describe('switching language', () => {
  beforeAll(() => setLanguage('ar'));
  afterEach(() => act(() => setLanguage('ar')));

  it('keeps source text in Arabic and falls back to it for unknown text', async () => {
    expect(tx('Add to cart')).toBe('Add to cart');
    // Pages written in English first have an Arabic dictionary too.
    expect(tx('Trade Terms We Quote')).toBe('شروط التجارة التي نسعّر بها');
    await setLanguage('fr');
    expect(tx('Not in any dictionary')).toBe('Not in any dictionary');
  });

  it('translates text, templates and nested data, and leaves identifiers alone', async () => {
    await setLanguage('tr');
    expect(tx('Add to cart')).toBe('Sepete ekle');
    expect(tx(' Add to cart ')).toBe(' Sepete ekle ');
    expect(tx`Added ${'1 kg'} to cart`).toBe('1 kg sepete eklendi');
    expect(tx({ id: 'Products', unit: 'carton', label: 'Products' })).toEqual({
      id: 'Products', unit: 'carton', label: 'Ürünler',
    });
  });

  it('updates the document language and direction', async () => {
    await setLanguage('zh');
    expect(document.documentElement.lang).toBe('zh-Hans');
    expect(document.documentElement.dir).toBe('ltr');
    await setLanguage('ar');
    expect(document.documentElement.dir).toBe('rtl');
  });

  it('is picked from the menu by mouse and keyboard', async () => {
    render(<LanguageToggle compact />);
    const button = screen.getByRole('button');
    fireEvent.click(button);
    const items = screen.getAllByRole('menuitemradio');
    expect(items.map((i) => i.textContent)).toEqual(['العربية', 'English', 'Türkçe', '中文', 'Français']);
    expect(items[0]).toHaveFocus();
    fireEvent.keyDown(items[0], { key: 'ArrowUp' });
    expect(items[4]).toHaveFocus();
    fireEvent.keyDown(items[4], { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(button).toHaveFocus();

    fireEvent.click(button);
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Français' }));
    await waitFor(() => expect(i18n.language).toBe('fr'));
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull());
  });
});
