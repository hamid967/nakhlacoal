import type { MetadataRoute } from 'next';
import { SITE_URL, PRODUCT_PATH } from '@/data/product';

export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  return ['/', PRODUCT_PATH, '/wholesale', '/faq', '/contact'].map((p) => ({ url: `${SITE_URL}${p === '/' ? '' : p}` }));
}
