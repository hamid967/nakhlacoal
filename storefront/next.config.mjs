/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // موقع ثابت: يُبنى مرة ويُخدم من Netlify بلا خادم
  trailingSlash: false,
  images: { unoptimized: true }, // الصور محسّنة مسبقًا (WebP/AVIF بأحجام متعددة)
};
export default nextConfig;
