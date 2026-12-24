import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowLeft, Search, X, Loader2, ShoppingBag, Plus, Minus, Check } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { products as STATIC_PRODUCTS } from '@/data/products';
import {
  PRICING,
  UNIT_LABELS,
  availableUnits,
  bestPrice,
  type PriceUnit,
} from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { ZoomableImage } from '@/components/ZoomableImage';
import { toast } from 'sonner';
import { tx } from '@/i18n/tx';

type Category = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
};

type ProductRow = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  tagline_ar: string | null;
  tagline_en: string | null;
  hero_image: string | null;
  base_price: number | null;
  currency: string;
  is_featured: boolean;
  sort_order: number;
  category_id: string | null;
  categories: { slug: string; name_ar: string; name_en: string } | null;
  product_variants: { stock: number | null; is_active: boolean }[] | null;
};

const STATIC_CATEGORIES: Category[] = [
  { id: 'bbq', slug: 'bbq', name_ar: 'شواء', name_en: 'BBQ' },
  { id: 'shisha', slug: 'shisha', name_ar: 'معسل وبخور', name_en: 'Shisha & Incense' },
  { id: 'commercial', slug: 'commercial', name_ar: 'تجاري ومطاعم', name_en: 'Commercial' },
  { id: 'export', slug: 'export', name_ar: 'تصدير', name_en: 'Export' },
];

const STATIC_PRODUCT_ROWS: ProductRow[] = STATIC_PRODUCTS.map((p, idx) => {
  const catObj = STATIC_CATEGORIES.find((c) => c.slug === p.category) ?? null;
  const firstPrice = PRICING[p.slug]?.[0]?.sar ?? null;
  return {
    id: p.slug,
    slug: p.slug,
    name_ar: p.nameAr,
    name_en: p.nameEn,
    tagline_ar: p.taglineAr,
    tagline_en: p.taglineEn,
    hero_image: p.image,
    base_price: firstPrice,
    currency: 'SAR',
    is_featured: idx < 3,
    sort_order: idx,
    category_id: catObj?.id ?? null,
    categories: catObj ? { slug: catObj.slug, name_ar: catObj.name_ar, name_en: catObj.name_en } : null,
    product_variants: [{ stock: 100, is_active: true }],
  };
});

type SortKey = 'featured' | 'price_asc' | 'price_desc' | 'name';

const FMT_SAR = new Intl.NumberFormat('en-SA', {
  style: 'currency',
  currency: 'SAR',
  maximumFractionDigits: 0,
});

const sel = (s: string): string => s;

export default function Products() {
  const { t, i18n } = useTranslation();
  const isAr = i18n.language?.startsWith('ar');
  const Arrow = isAr ? ArrowLeft : ArrowRight;

  const [params, setParams] = useSearchParams();
  const [cats, setCats] = useState<Category[]>(isSupabaseConfigured ? [] : STATIC_CATEGORIES);
  const [items, setItems] = useState<ProductRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const q = params.get('q') ?? '';
  const cat = params.get('cat') ?? 'all';
  const sort = (params.get('sort') ?? 'featured') as SortKey;
  const minParam = params.get('min');
  const maxParam = params.get('max');
  const stockOnly = params.get('stock') === '1';
  const minPrice = minParam && !Number.isNaN(Number(minParam)) ? Math.max(0, Number(minParam)) : null;
  const maxPrice = maxParam && !Number.isNaN(Number(maxParam)) ? Math.max(0, Number(maxParam)) : null;

  const PER_PAGE_OPTIONS = [12, 24, 48] as const;
  const perPageParam = Number(params.get('perPage'));
  const perPage = (PER_PAGE_OPTIONS as readonly number[]).includes(perPageParam) ? perPageParam : 12;
  const pageParam = Number(params.get('page'));
  const page = Number.isInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  const FILTER_KEYS = new Set(['q', 'cat', 'sort', 'min', 'max', 'stock', 'perPage']);
  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (!v || v === 'all' || v === 'featured' || v === '0') next.delete(k);
    else next.set(k, v);
    // Reset pagination when a filter/sort/search changes
    if (FILTER_KEYS.has(k)) next.delete('page');
    setParams(next, { replace: true });
  };
  const goToPage = (n: number) => {
    const next = new URLSearchParams(params);
    if (n <= 1) next.delete('page');
    else next.set('page', String(n));
    setParams(next, { replace: false });
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  // Categories
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setCats(STATIC_CATEGORIES);
      return;
    }
    supabase
      .from('categories')
      .select(sel('id, slug, name_ar, name_en'))
      .eq('is_active', true)
      .order('sort_order')
      .returns<Category[]>()
      .then(({ data, error: e }) => {
        if (e) {
          setCats(STATIC_CATEGORIES);
          return;
        }
        setCats(data ?? []);
      });
  }, []);

  // Products
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    const applyClientFilters = (sourceRows: ProductRow[]) => {
      let rows = [...sourceRows];
      if (cat !== 'all') rows = rows.filter((r) => r.categories?.slug === cat);
      if (q.trim()) {
        const needle = q.trim().toLowerCase();
        rows = rows.filter(
          (r) =>
            r.name_ar.toLowerCase().includes(needle) ||
            r.name_en.toLowerCase().includes(needle) ||
            (r.tagline_ar ?? '').toLowerCase().includes(needle) ||
            (r.tagline_en ?? '').toLowerCase().includes(needle),
        );
      }
      if (minPrice != null) rows = rows.filter((r) => r.base_price != null && Number(r.base_price) >= minPrice);
      if (maxPrice != null) rows = rows.filter((r) => r.base_price != null && Number(r.base_price) <= maxPrice);
      if (stockOnly) {
        rows = rows.filter((r) =>
          (r.product_variants ?? []).some((v) => v.is_active && (v.stock ?? 0) > 0),
        );
      }
      if (sort === 'price_asc') rows.sort((a, b) => (a.base_price ?? Infinity) - (b.base_price ?? Infinity));
      else if (sort === 'price_desc') rows.sort((a, b) => (b.base_price ?? -Infinity) - (a.base_price ?? -Infinity));
      else if (sort === 'name') rows.sort((a, b) => (isAr ? a.name_ar.localeCompare(b.name_ar) : a.name_en.localeCompare(b.name_en)));
      else rows.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || a.sort_order - b.sort_order);
      return rows;
    };

    if (!isSupabaseConfigured) {
      setItems(applyClientFilters(STATIC_PRODUCT_ROWS));
      setLoading(false);
      return;
    }

    let query = supabase
      .from('products')
      .select(
        sel(
          'id, slug, name_ar, name_en, tagline_ar, tagline_en, hero_image, base_price, currency, is_featured, sort_order, category_id, categories(slug, name_ar, name_en), product_variants(stock, is_active)',
        ),
      )
      .eq('is_active', true);


    if (cat !== 'all') query = query.eq('categories.slug', cat);

    if (sort === 'price_asc') query = query.order('base_price', { ascending: true, nullsFirst: false });
    else if (sort === 'price_desc') query = query.order('base_price', { ascending: false, nullsFirst: false });
    else if (sort === 'name') query = query.order(isAr ? 'name_ar' : 'name_en', { ascending: true });
    else query = query.order('is_featured', { ascending: false }).order('sort_order');

    query
      .returns<ProductRow[]>()
      .then(({ data, error: e }) => {
        if (cancelled) return;
        if (e || !data || data.length === 0) {
          setItems(applyClientFilters(STATIC_PRODUCT_ROWS));
        } else {
          const staticBySlug = new Map(STATIC_PRODUCT_ROWS.map((s) => [s.slug, s]));
          const enriched = data.map((row) => {
            const fallback = staticBySlug.get(row.slug);
            const usesLegacyHeavyAsset = row.hero_image?.includes('/assets/aistudio/');
            return fallback && (!row.hero_image || usesLegacyHeavyAsset)
              ? { ...row, hero_image: fallback.hero_image }
              : row;
          });
          const seenSlugs = new Set(enriched.map((r) => r.slug));
          const merged = [
            ...enriched,
            ...STATIC_PRODUCT_ROWS.filter((s) => !seenSlugs.has(s.slug)),
          ];
          setItems(applyClientFilters(merged));
        }
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [cat, sort, q, isAr, minPrice, maxPrice, stockOnly]);


  const activeCat = useMemo(
    () => (cat === 'all' ? null : cats.find((c) => c.slug === cat) ?? null),
    [cat, cats],
  );

  return (
    <>
      <SEO
        title={isAr ? 'المنتجات — فحم النخلة' : tx('Products — Palm Charcoal')}
        description={
          isAr
            ? 'كتالوج فحم النخلة الفاخر — شيشة، شواء، ومجالس. كربنة نقية واحتراق طويل.'
            : tx('The Palm Charcoal catalogue — shisha, grill, and majlis grades. Pure carbon, long burn.')
        }
        path="/products"
      />

      <div dir={isAr ? 'rtl' : 'ltr'} className="bg-background">
        {/* Hero band */}
        <section className="relative bg-dark text-dark-foreground py-24 lg:py-32 overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-x-0 -bottom-32 h-64 pointer-events-none"
            style={{ background: 'var(--gradient-ember)', opacity: 0.35 }}
          />
          <div className="container relative">
            <p className="text-[10px] uppercase tracking-[0.32em] text-gold-ink mb-4">
              {isAr ? 'الكتالوج' : tx('The Catalogue')}
            </p>
            <h1
              className="font-editorial-bold text-dark-foreground leading-[0.95] tracking-tight max-w-4xl"
              style={{ fontSize: 'clamp(40px, 6vw, 88px)' }}
            >
              {isAr ? (
                <>
                  فحم <span className="text-gold-ink italic">فاخر</span> لكل موقد.
                </>
              ) : (
                <>{' '}{tx("Premium charcoal")}{' '}<span className="text-gold-ink italic">{tx("for every hearth.")}</span>
                </>
              )}
            </h1>
            <p className="mt-6 max-w-xl text-dark-foreground/70 text-base leading-relaxed">
              {isAr
                ? 'من مكعبات الشيشة إلى قطع الشواء الكبيرة وفحم مجالس الضيافة — كل درجة مصمّمة لغايتها.'
                : tx('From shisha cubes to restaurant-grade grill cuts and hospitality lounge charcoal — each grade engineered for its ritual.')}
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="sticky top-[calc(var(--nav-h,64px))] z-30 bg-background/95 backdrop-blur-sm border-b border-border/50">
          <div className="container py-4 flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative w-full lg:max-w-sm">
              <Search
                className={`absolute top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none ${isAr ? 'right-3' : 'left-3'}`}
                aria-hidden
              />
              <label htmlFor="product-search" className="sr-only">
                {isAr ? 'ابحث في المنتجات' : tx('Search products')}
              </label>
              <input
                id="product-search"
                type="search"
                value={q}
                onChange={(e) => setParam('q', e.target.value)}
                placeholder={isAr ? 'ابحث…' : tx('Search…')}
                className={`w-full h-11 rounded-none bg-transparent border border-border focus:border-gold focus:ring-2 focus:ring-gold/30 focus:outline-none text-sm text-foreground ${isAr ? 'pr-10 pl-10 text-right' : 'pl-10 pr-10 text-left'}`}
              />
              {q ? (
                <button
                  type="button"
                  onClick={() => setParam('q', null)}
                  className={`absolute top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground ${isAr ? 'left-3' : 'right-3'}`}
                  aria-label={isAr ? 'مسح البحث' : tx('Clear search')}
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            {/* Category chips */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1 flex-1 lg:justify-center">
              <Chip active={cat === 'all'} onClick={() => setParam('cat', null)}>
                {isAr ? 'الكل' : tx('All')}
              </Chip>
              {cats.map((c) => (
                <Chip key={c.id} active={cat === c.slug} onClick={() => setParam('cat', c.slug)}>
                  {isAr ? c.name_ar : tx(c.name_en)}
                </Chip>
              ))}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                {isAr ? 'ترتيب' : tx('Sort')}
              </label>
              <select
                id="sort-select"
                value={sort}
                onChange={(e) => setParam('sort', e.target.value)}
                className="h-11 bg-transparent border border-border focus:border-gold focus:ring-2 focus:ring-gold/30 focus:outline-none text-sm px-3 text-foreground"
              >
                <option value="featured">{isAr ? 'المميزة' : tx('Featured')}</option>
                <option value="price_asc">{isAr ? 'السعر: من الأقل' : tx('Price: low → high')}</option>
                <option value="price_desc">{isAr ? 'السعر: من الأعلى' : tx('Price: high → low')}</option>
                <option value="name">{isAr ? 'الاسم' : tx('Name')}</option>
              </select>
            </div>
          </div>

          {/* Secondary row: price range + availability */}
          <div className="container pb-4 flex flex-wrap items-center gap-4 border-t border-border/40 pt-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                {isAr ? 'السعر (ر.س)' : tx('Price (SAR)')}
              </span>
              <label htmlFor="price-min" className="sr-only">{isAr ? 'أقل سعر' : tx('Min price')}</label>
              <input
                id="price-min"
                type="number"
                inputMode="numeric"
                min={0}
                step={5}
                value={minParam ?? ''}
                onChange={(e) => setParam('min', e.target.value.trim() || null)}
                placeholder={isAr ? 'من' : tx('Min')}
                dir="ltr"
                className="h-9 w-20 bg-transparent border border-border focus:border-gold focus:ring-2 focus:ring-gold/30 focus:outline-none text-sm px-2 text-foreground"
              />
              <span aria-hidden className="text-muted-foreground">—</span>
              <label htmlFor="price-max" className="sr-only">{isAr ? 'أعلى سعر' : tx('Max price')}</label>
              <input
                id="price-max"
                type="number"
                inputMode="numeric"
                min={0}
                step={5}
                value={maxParam ?? ''}
                onChange={(e) => setParam('max', e.target.value.trim() || null)}
                placeholder={isAr ? 'إلى' : tx('Max')}
                dir="ltr"
                className="h-9 w-20 bg-transparent border border-border focus:border-gold focus:ring-2 focus:ring-gold/30 focus:outline-none text-sm px-2 text-foreground"
              />
              {(minParam || maxParam) && (
                <button
                  type="button"
                  onClick={() => {
                    const next = new URLSearchParams(params);
                    next.delete('min');
                    next.delete('max');
                    setParams(next, { replace: true });
                  }}
                  className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground"
                  aria-label={isAr ? 'مسح نطاق السعر' : tx('Clear price range')}
                >
                  {isAr ? 'مسح' : tx('Reset')}
                </button>
              )}
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={stockOnly}
                onChange={(e) => setParam('stock', e.target.checked ? '1' : null)}
                className="h-4 w-4 accent-gold cursor-pointer"
              />
              <span className="text-xs uppercase tracking-[0.22em] text-foreground/80">
                {isAr ? 'المتوفر فقط' : tx('In stock only')}
              </span>
            </label>
          </div>

        </section>

        {/* Grid */}
        <section className="container py-16 lg:py-24" aria-busy={loading}>
          {loading ? (
            <div className="flex items-center justify-center py-24 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin" aria-hidden />
              <span className="ms-3 text-sm">{isAr ? 'جارِ التحميل…' : tx('Loading…')}</span>
            </div>
          ) : error ? (
            <div role="alert" className="text-center py-24 text-ember-hi">
              {isAr ? 'تعذّر تحميل المنتجات.' : tx('Failed to load products.')}
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-24">
              <p className="text-lg text-foreground/70">
                {isAr ? 'لا نتائج مطابقة.' : tx('No matching products.')}
              </p>
              {(q || cat !== 'all') && (
                <button
                  type="button"
                  onClick={() => setParams({}, { replace: true })}
                  className="mt-6 text-sm uppercase tracking-[0.22em] text-gold-hi hover:text-gold underline underline-offset-4"
                >
                  {isAr ? 'مسح الفلاتر' : tx('Clear filters')}
                </button>
              )}
            </div>
          ) : (
            <>
              {(() => {
                const totalPages = Math.max(1, Math.ceil(items.length / perPage));
                const currentPage = Math.min(page, totalPages);
                const start = (currentPage - 1) * perPage;
                const pageItems = items.slice(start, start + perPage);
                const rangeStart = items.length === 0 ? 0 : start + 1;
                const rangeEnd = start + pageItems.length;
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
                      <p className="text-xs text-muted-foreground">
                        {isAr
                          ? `${rangeStart}–${rangeEnd} من ${items.length} منتج${activeCat ? ` · ${activeCat.name_ar}` : ''}`
                          : tx`${rangeStart}–${rangeEnd} of ${items.length} product${items.length === 1 ? '' : 's'}${activeCat ? ` · ${activeCat.name_en}` : ''}`}
                      </p>
                      <div className="flex items-center gap-2">
                        <label htmlFor="per-page" className="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                          {isAr ? 'لكل صفحة' : tx('Per page')}
                        </label>
                        <select
                          id="per-page"
                          value={perPage}
                          onChange={(e) => setParam('perPage', e.target.value === '12' ? null : e.target.value)}
                          className="h-9 bg-transparent border border-border focus:border-gold focus:ring-2 focus:ring-gold/30 focus:outline-none text-sm px-2 text-foreground"
                        >
                          {PER_PAGE_OPTIONS.map((n) => (
                            <option key={n} value={n}>{n}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <ul
                      role="list"
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8"
                    >
                      {pageItems.map((p, i) => (
                        <li key={p.id}>
                          <ProductCard product={p} index={start + i} total={items.length} isAr={isAr} Arrow={Arrow} />
                        </li>
                      ))}
                    </ul>

                    {totalPages > 1 && (
                      <Pagination
                        page={currentPage}
                        totalPages={totalPages}
                        onChange={goToPage}
                        isAr={isAr}
                      />
                    )}
                  </>
                );
              })()}
            </>
          )}
        </section>
      </div>
      {/* consume t to avoid unused import (kept for future translations) */}
      <span className="sr-only">{t('nav.products', { defaultValue: '' })}</span>
    </>
  );
}

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 whitespace-nowrap px-4 h-9 text-xs uppercase tracking-[0.22em] border transition-all ${
        active
          ? 'border-gold bg-gold/10 text-gold-hi'
          : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/40'
      }`}
    >
      {children}
    </button>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
  isAr,
}: {
  page: number;
  totalPages: number;
  onChange: (n: number) => void;
  isAr: boolean;
}) {
  const pages: (number | 'ellipsis')[] = [];
  const push = (v: number | 'ellipsis') => pages.push(v);
  const window = 1;
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - window && i <= page + window)) push(i);
    else if (pages[pages.length - 1] !== 'ellipsis') push('ellipsis');
  }
  const prevLabel = isAr ? 'السابق' : tx('Previous');
  const nextLabel = isAr ? 'التالي' : tx('Next');
  return (
    <nav
      role="navigation"
      aria-label={isAr ? 'ترقيم الصفحات' : tx('Pagination')}
      className="mt-12 flex items-center justify-center gap-2 flex-wrap"
    >
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page <= 1}
        className="h-9 px-4 text-[11px] uppercase tracking-[0.22em] border border-border text-foreground hover:border-gold hover:text-gold-hi disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {prevLabel}
      </button>
      {pages.map((p, idx) =>
        p === 'ellipsis' ? (
          <span key={`e${idx}`} aria-hidden className="px-2 text-muted-foreground">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-current={p === page ? 'page' : undefined}
            className={`h-9 min-w-9 px-3 text-sm border transition-colors ${
              p === page
                ? 'border-gold bg-gold/10 text-gold-hi'
                : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/40'
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page >= totalPages}
        className="h-9 px-4 text-[11px] uppercase tracking-[0.22em] border border-border text-foreground hover:border-gold hover:text-gold-hi disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
      >
        {nextLabel}
      </button>
    </nav>
  );
}

function isTrademarkSrc(url: string | null): boolean {
  if (!url) return false;
  return /trademark-\d/i.test(url);
}

function isPosterSrc(url: string | null): boolean {
  if (!url) return false;
  return url.includes('/images/products/coconut/') || url.includes('/assets/aistudio/');
}

function ProductCard({
  product,
  index,
  total,
  isAr,
  Arrow,
}: {
  product: ProductRow;
  index: number;
  total: number;
  isAr: boolean;
  Arrow: typeof ArrowRight;
}) {
  const { add, setOpen } = useCart();
  const name = isAr ? product.name_ar : tx(product.name_en);
  const tagline = isAr ? product.tagline_ar : tx(product.tagline_en);
  const isMark = isTrademarkSrc(product.hero_image);
  const isPoster = isPosterSrc(product.hero_image);
  const targetUrl = product.slug === 'incense' ? '/products/al-nakhla-coal' : `/products/${product.slug}`;

  const units = useMemo<PriceUnit[]>(() => {
    const found = availableUnits(product.slug);
    return found.length > 0 ? found : ['carton'];
  }, [product.slug]);

  const [unit, setUnit] = useState<PriceUnit>(units[0]);
  const [qty, setQty] = useState<number>(1);
  const [justAdded, setJustAdded] = useState(false);

  const unitPrice = useMemo(() => {
    const p = bestPrice(product.slug, qty, unit);
    return p > 0 ? p : Number(product.base_price ?? 0);
  }, [product.slug, product.base_price, qty, unit]);

  const lineTotal = unitPrice * qty;

  const handleAddToCart = () => {
    add({
      slug: product.slug,
      nameAr: product.name_ar,
      nameEn: product.name_en,
      unit,
      qty,
      image: product.hero_image ?? undefined,
    });
    setJustAdded(true);
    toast.success(
      isAr
        ? `تمت إضافة ${qty} ${UNIT_LABELS[unit].ar} من ${product.name_ar} إلى السلة`
        : tx`Added ${qty} ${UNIT_LABELS[unit].en} of ${product.name_en} to cart`,
      {
        action: {
          label: isAr ? 'عرض السلة' : tx('View Cart'),
          onClick: () => setOpen(true),
        },
      },
    );
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <article className="group relative flex flex-col h-full bg-background border border-border/60 hover:border-gold/60 transition-all duration-500 hover:shadow-luxe">
      <div className={`relative aspect-square overflow-hidden ${isMark ? 'bg-ivory' : 'bg-surface-2'}`}>
        {product.hero_image ? (
          <ZoomableImage
            src={product.hero_image}
            alt={name}
            caption={name}
            isAr={isAr}
            className="h-full w-full"
            imgClassName={isMark ? 'object-contain p-4' : isPoster ? 'object-contain p-2' : 'object-cover transition-transform duration-500 group-hover:scale-[1.03]'}
          />
        ) : (
          <Link
            to={targetUrl}
            aria-hidden
            className="absolute inset-0 bg-gradient-to-br from-dark via-dark-2 to-dark-3 flex items-center justify-center text-gold/25 font-editorial-bold text-6xl"
          >
            {String(index + 1).padStart(2, '0')}
          </Link>
        )}
        {product.is_featured ? (
          <span className="pointer-events-none absolute top-2.5 start-2.5 z-10 px-2 py-0.5 text-[10px] uppercase tracking-[0.22em] bg-gold text-dark font-semibold">
            {isAr ? 'مميز' : tx('Featured')}
          </span>
        ) : null}
      </div>

      <div className="p-5 sm:p-6 flex flex-col flex-1">
        <div className="text-[10px] uppercase tracking-[0.28em] text-gold-ink mb-2">
          0{index + 1} / {String(total).padStart(2, '0')}
        </div>
        <Link to={targetUrl} className="block">
          <h3 className="font-editorial-bold text-xl text-foreground leading-tight mb-2 group-hover:text-gold-ink transition-colors">
            {name}
          </h3>
        </Link>
        {tagline ? (
          <p className="text-sm text-muted-foreground leading-relaxed mb-4 line-clamp-2">{tagline}</p>
        ) : null}

        {/* Inline Unit & Quantity Controls */}
        <div className="mt-auto space-y-3 pt-4 border-t border-border/60">
          {/* Unit selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            {units.map((u) => {
              const active = unit === u;
              return (
                <button
                  key={u}
                  type="button"
                  onClick={() => {
                    setUnit(u);
                    setQty(1);
                  }}
                  aria-pressed={active}
                  className={`px-2.5 py-1 text-[11px] font-medium border transition ${
                    active
                      ? 'border-gold bg-gold/15 text-gold-hi'
                      : 'border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground'
                  }`}
                >
                  {tx(UNIT_LABELS[u][isAr ? 'ar' : 'en'])}
                </button>
              );
            })}
          </div>

          {/* Price + Quantity Stepper */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-gold-ink font-semibold text-sm" dir="ltr">
                {unitPrice > 0
                  ? FMT_SAR.format(lineTotal)
                  : (isAr ? 'حسب الطلب' : tx('On request'))}
              </div>
              {unitPrice > 0 && qty > 1 && (
                <div className="text-[10px] text-muted-foreground" dir="ltr">
                  {FMT_SAR.format(unitPrice)} / {tx(UNIT_LABELS[unit][isAr ? 'ar' : 'en'])}
                </div>
              )}
            </div>

            <div className="inline-flex items-center border border-border bg-surface">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label={isAr ? 'إنقاص الكمية' : tx('Decrease quantity')}
                className="w-7 h-7 flex items-center justify-center text-foreground hover:bg-gold/10 transition"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-8 text-center text-xs font-mono font-semibold text-foreground">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(999, q + 1))}
                aria-label={isAr ? 'زيادة الكمية' : tx('Increase quantity')}
                className="w-7 h-7 flex items-center justify-center text-foreground hover:bg-gold/10 transition"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Add to Cart + Details */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleAddToCart}
              className="btn-gold flex-1 justify-center py-2 px-3 text-xs"
            >
              {justAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  {isAr ? 'أُضيف للسلة' : tx('Added')}
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  {isAr ? 'أضف للسلة' : tx('Add to Cart')}
                </>
              )}
            </button>
            <Link
              to={targetUrl}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs border border-border text-muted-foreground hover:border-gold hover:text-gold-hi transition-colors"
            >
              {isAr ? 'التفاصيل' : tx('Details')}
              <Arrow aria-hidden className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
