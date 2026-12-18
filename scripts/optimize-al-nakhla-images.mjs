#!/usr/bin/env node
/**
 * يولّد نسخ WebP/AVIF متعددة الأحجام لصور فحم النخلة من الأصول المحفوظة في design-source/al-nakhla.
 * الأصول الأصلية لا تُعدَّل ولا تُحذف. المخرجات: public/images/products/al-nakhla/
 * التشغيل: node scripts/optimize-al-nakhla-images.mjs
 */
import sharp from 'sharp';
import { readdirSync, mkdirSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';

const SRC = 'design-source/al-nakhla';
const OUT = 'public/images/products/al-nakhla';
// المصدر 1024px: لا نكبّر أبدًا (withoutEnlargement) حفاظًا على الجودة.
const WIDTHS = [160, 480, 800, 1024];
mkdirSync(OUT, { recursive: true });

let total = 0;
for (const f of readdirSync(SRC).filter((n) => /\.(jpe?g|png)$/i.test(n)).sort()) {
  const base = basename(f).replace(/\.[^.]+$/, '');
  for (const w of WIDTHS) {
    const img = () => sharp(join(SRC, f)).resize({ width: w, withoutEnlargement: true });
    await img().webp({ quality: 82, effort: 5 }).toFile(join(OUT, `${base}-${w}.webp`));
    if (w >= 480) await img().avif({ quality: 55, effort: 4 }).toFile(join(OUT, `${base}-${w}.avif`));
  }
}
for (const f of readdirSync(OUT)) total += statSync(join(OUT, f)).size;
console.log(`done: ${readdirSync(OUT).length} files, ${(total / 1024).toFixed(0)} KB`);
