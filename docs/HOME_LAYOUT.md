# Home page layout: فحم النخلة

The home page has six sections. The content is at most 1280px wide (`max-w-content`). The side padding is 16px on mobile, 24px on tablet and 32px on desktop. Each section has 64px of vertical padding on mobile and 96px on desktop.

| # | Section | Component | id | Background | Path |
|---|---|---|---|---|---|
| 1 | Hero: promise, two entrances, trust row | `src/components/home/HomeHero.tsx` | — | base | both |
| 2 | Store: 4 products, add to cart | `src/components/home/HomeShop.tsx` | `#shop` | base | **B2C** |
| 3 | Quality: specs + 4 steps | `src/components/home/HomeQuality.tsx` | `#quality` | muted | info |
| 4 | Wholesale and export: sample / quote form | `src/components/home/HomeTrade.tsx` | `#trade` | base | **B2B** |
| 5 | Journal: latest 3 articles | `src/components/home/HomeJournal.tsx` | `#journal` | muted | info |
| 6 | Footer (global) | `src/components/LuxFooter.tsx` | — | dark | — |

Section order and visibility are edited in **Admin → Website**. The hero is pinned first, and the footer is part of the shared layout.

## Images: sizes and aspect ratios

All photos are rendered by `HomeImg` as a `<picture>` with a WebP `srcset` and a JPG fallback. The aspect ratio is set on the **wrapper**, so the space is reserved before the image loads (no CLS). The image fills the wrapper with `absolute inset-0 object-cover`, and nothing is stretched.

| Section | Aspect ratio | Display size | Generated widths | object-fit / position | Padding and frame |
|---|---|---|---|---|---|
| Hero | `16/10` on mobile, `4/5` from `lg`, max height 560px | full width on mobile, about 600px on desktop | 640 · 960 · 1280 · 1600 (WebP) + 1280 JPG | `cover`, `object-[60%_50%]` | `rounded-brand-lg`, 1px border. The text takes 6 of 12 columns, so the image never dominates. Loaded `eager` + `fetchpriority=high` + preload in `index.html` |
| Product grid (4 columns from `lg`, 2 on mobile) | `1/1` | about 290px desktop, about 170px mobile | 320 · 480 · 640 | `cover`, centered | `rounded-brand`. The card has `p-4`; the image is flush with the card's top edge |
| Specs / steps strip | — (no photos) | 24px icon inside a 48px circle | — | — | Numbers in a `<dl>`, steps in an `<ol>`. 4 columns on desktop, 2 on mobile |
| Articles | `16/9` | about 400px | 400 · 640 · 800 | `cover` | `rounded-brand`; title clamped to 2 lines (`line-clamp-2`) |
| Footer | — (no images) | — | — | — | Text and links only; brand mark is an SVG icon |

Any image below the fold is `loading="lazy"` + `decoding="async"`. Only the hero image is loaded eagerly.

## Separating B2C from B2B

- **Retail (B2C):** section 2 only. Price from `PRICING`, an "Add to cart" button that opens the cart drawer, then checkout. No quote button in this section.
- **Wholesale and export (B2B):** section 4 only. A form with two kinds of request, **sample** or **quote**. Quantity is in carton / ton / container, with a destination. It stores a record in `quote_requests` and shows a reference number with a tracking link to `/quote/track`. No cart in this section.
- The hero links to both sections: "تسوّق الآن" → `#shop` and "الجملة والتصدير" → `#trade`.

## Quick performance checklist

- [ ] **CLS:** every image wrapper has an `aspect-*` class; fonts use `font-display: swap`; nothing is inserted above existing content after load (the promo bar has a fixed height).
- [ ] **LCP:** the hero is preloaded with `imagesrcset` matching the `sizes` on its `<source>` (`vite-plugins/lcp-preload.ts`). Lighthouse budget: LCP ≤ 3s.
- [ ] **Compression:** WebP at the widths above. Hero 1280 ≈ 100 KB, product 480 ≈ 30 KB, article 640 ≈ 32 KB. No image over 150 KB is sent to mobile.
- [ ] **Contrast:** gold text on light backgrounds uses `text-gold-ink` (5.3:1). Plain `text-gold` is only for borders and decoration. Body text is `text-foreground` / `text-muted-foreground`.
- [ ] **Touch targets:** buttons and links are at least 44px tall (`min-h-11`).
- [ ] **RTL:** use logical properties (`ms-`/`me-`, `text-start`). Phone numbers and emails are wrapped in `<bdi dir="ltr">`.
- [ ] Run `npm run lint:design` and `npm test` before merging.
