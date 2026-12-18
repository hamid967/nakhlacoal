#!/usr/bin/env node
/**
 * يبني النسخة المستقلة standalone/al-nakhla-product.html من القالب:
 * يدمج الصور (WebP 800px) والخطوط (woff2) كـ Data URI داخل ملف واحد يعمل دون خادم.
 * التشغيل: node scripts/build-standalone-product.mjs
 */
import { readFileSync, writeFileSync, statSync } from 'node:fs';

const b64 = (file, mime) => `data:${mime};base64,${readFileSync(file).toString('base64')}`;
const IMG = 'public/images/products/al-nakhla';
const FONTS = {
  'plex-ar-400': 'node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-400-normal.woff2',
  'plex-ar-600': 'node_modules/@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-600-normal.woff2',
  'plex-la-400': 'node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-400-normal.woff2',
  'plex-la-600': 'node_modules/@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-600-normal.woff2',
  'amiri-700': 'node_modules/@fontsource/amiri/files/amiri-arabic-700-normal.woff2',
};

let html = readFileSync('standalone/al-nakhla-product.template.html', 'utf8');
html = html.replace(/\{\{FONT:([\w-]+)\}\}/g, (_, k) => {
  if (!FONTS[k]) throw new Error(`unknown font ${k}`);
  return b64(FONTS[k], 'font/woff2');
});
html = html.replace(/\{\{IMG:([\w-]+)\}\}/g, (_, k) => b64(`${IMG}/${k}-800.webp`, 'image/webp'));
if (/\{\{/.test(html)) throw new Error('unresolved placeholder left in template');
writeFileSync('standalone/al-nakhla-product.html', html);
console.log(`standalone/al-nakhla-product.html — ${(statSync('standalone/al-nakhla-product.html').size / 1024).toFixed(0)} KB`);
