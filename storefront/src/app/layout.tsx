import type { Metadata, Viewport } from 'next';
import './globals.css';
import { Header, Footer } from '@/components/Chrome';
import { SITE_URL } from '@/data/product';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'فحم النخلة | فحم البخور والعود', template: '%s | فحم النخلة' },
  description: 'فحم النخلة للبخور والعود: أقراص سريعة الاشتعال في عبوة من 80 قرصًا، للمجالس والمناسبات.',
  openGraph: { siteName: 'فحم النخلة', locale: 'ar_SA', type: 'website' },
};
export const viewport: Viewport = { themeColor: '#183F32', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        <a className="skip" href="#main">تخطَّ إلى المحتوى</a>
        <div className="wrap">
          <Header />
          <main id="main" style={{ display: 'contents' }}>{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
