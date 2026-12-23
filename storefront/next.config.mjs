/** @type {import('next').NextConfig} */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));

const nextConfig = {
  turbopack: { root: here }, // المتجر مستقل عن تطبيق Vite في الجذر
  output: 'export', // موقع ثابت: يُبنى مرة ويُخدم من Netlify بلا خادم
  trailingSlash: false,
  images: { unoptimized: true }, // الصور محسّنة مسبقًا (WebP/AVIF بأحجام متعددة)
};
export default nextConfig;
