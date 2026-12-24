import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { products } from '@/data/products';
import { trademarks } from '@/data/trademarks';
import { INVENTORY } from '@/data/inventory';
import { BrandLogo } from '@/components/BrandLogo';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { SEO } from '@/components/SEO';
import { numberLocale, tx } from '@/i18n/tx';

/**
 * Print-optimized bilingual product catalog.
 * Use the browser "Save as PDF" via window.print() — perfectly preserves
 * Arabic typography, RTL, and brand fonts without any PDF font hassles.
 */
export default function Catalog() {
  const { i18n } = useTranslation();
  const isAr = i18n.language === 'ar';
  const dir = isAr ? 'rtl' : 'ltr';

  useEffect(() => {
    document.title = isAr
      ? 'كتالوج فحم النخلة — Palm Charcoal Catalog'
      : tx('Palm Charcoal — Product Catalog');
  }, [isAr, i18n.language]);

  const inventoryFor = (slug: string) => {
    const product = products.find((p) => p.slug === slug);
    return INVENTORY.find((i) => i.match.test(slug) || (product && i.match.test(product.nameAr)));
  };
  

  const handlePrint = () => window.print();

  return (
    <div dir={dir} className="catalog-root bg-white text-stone-900 min-h-dvh">
      <SEO
        title={isAr ? 'كتالوج المنتجات | فحم النخلة' : tx('Product Catalog | Palm Charcoal')}
        description={isAr ? 'كتالوج فحم النخلة الرسمي — فحم جوز الهند وفحم الشيشة الفاخر بمواصفات تصدير.' : tx('Official Palm Charcoal catalog — premium coconut shisha charcoal and export-grade products.')}
        path="/catalog"
      />
      {/* Action bar (hidden on print) */}
      <div className="no-print sticky top-0 z-50 bg-stone-50 border-b border-stone-200 p-4 flex items-center justify-between gap-3">
        <p className="text-sm text-stone-600">
          {isAr
            ? 'اضغط "تحميل PDF" ثم اختر "حفظ كملف PDF" من نافذة الطباعة.'
            : tx('Click "Download PDF" and choose "Save as PDF" in the print dialog.')}
        </p>
        <Button onClick={handlePrint} className="bg-coal hover:bg-coal text-white">
          <Download className="w-4 h-4 mr-2" />
          {isAr ? 'تحميل PDF' : tx('Download PDF')}
        </Button>
      </div>

      <div className="catalog-page mx-auto max-w-[860px] px-10 py-12">
        {/* Cover */}
        <section className="catalog-cover text-center pb-12 border-b-2 border-coal">
          <BrandLogo alt="Palm Charcoal" className="w-32 h-32 mx-auto mb-6 object-contain" />
          <h1 className="text-5xl font-bold text-coal mb-2">
            {isAr ? 'فحم النخلة' : tx('Palm Charcoal')}
          </h1>
          <p className="text-2xl text-stone-600 mb-1">
            {isAr ? 'Palm Charcoal' : 'فحم النخلة'}
          </p>
          <p className="text-lg text-amber-700 mt-6 tracking-wide uppercase">
            {isAr ? 'كتالوج المنتجات الرسمي' : tx('Official Product Catalog')}
          </p>
          <p className="text-sm text-stone-500 mt-4">
            {new Date().getFullYear()} · {isAr ? 'جدة، المملكة العربية السعودية' : tx('Jeddah, Kingdom of Saudi Arabia')}
          </p>
        </section>

        {/* Intro */}
        <section className="py-10 page-break">
          <h2 className="text-2xl font-bold text-coal mb-4 border-l-4 border-amber-600 pl-3">
            {isAr ? 'عن العلامة' : tx('About the Brand')}
          </h2>
          <p className="text-stone-700 leading-relaxed">
            {isAr
              ? 'منذ ٢٠١٠ ونحن نُقدّم فحماً طبيعياً فاخراً من قلب جدة البلد، نخدم المطاعم والفنادق ومحبي الشواء وأسواق التصدير العالمية بمعايير جودة معتمدة.'
              : tx('Since 2010, Palm Charcoal has crafted premium natural charcoal from the heart of Jeddah Al-Balad, serving restaurants, hotels, BBQ enthusiasts, and global export markets to certified quality standards.')}
          </p>

          <div className="mt-8">
            <h3 className="text-lg font-bold text-coal mb-4">
              {isAr ? 'العلامات التجارية المسجلة' : tx('Registered Trademarks')}
            </h3>
            <div className="grid grid-cols-5 gap-3">
              {trademarks.map((tm) => (
                <div key={tm.id} className="rounded border border-stone-200 bg-ivory p-2 text-center">
                  <img
                    src={tm.image}
                    alt={isAr ? tm.nameAr : tx(tm.nameEn)}
                    className="mx-auto h-16 w-16 object-contain"
                  />
                  <div className="mt-1.5 text-[11px] font-bold text-stone-900">{isAr ? tm.nameAr : tx(tm.nameEn)}</div>
                  <div className="text-[9px] font-mono text-stone-500">{tm.registrationNo}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Products */}
        {products.map((p, idx) => {
          const inv = inventoryFor(p.slug);
          const tiers = inv?.tiers ?? null;
          return (
            <article key={p.slug} className="product-card page-break py-8 border-t border-stone-200">
              <div className="flex items-start gap-2 mb-4">
                <span className="text-sm text-amber-700 font-mono">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <h3 className="text-2xl font-bold text-coal">
                    {isAr ? p.nameAr : tx(p.nameEn)}
                  </h3>
                  <p className="text-stone-500 text-sm">
                    {isAr ? p.nameEn : p.nameAr}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <img decoding="async" loading="lazy"
                  src={p.image}
                  alt={isAr ? p.nameAr : tx(p.nameEn)}
                  className={`w-full rounded border border-stone-200 ${
                    p.isTrademarkImage
                      ? 'h-56 object-contain bg-ivory p-3'
                      : p.isPosterImage
                        ? 'h-72 object-contain bg-obsidian'
                        : 'h-56 object-cover'
                  }`}
                />
                <div>
                  <p className="text-stone-700 text-sm leading-relaxed mb-3">
                    {isAr ? p.descAr : tx(p.descEn)}
                  </p>
                  <ul className="text-xs text-stone-600 space-y-1">
                    {(isAr ? p.featuresAr : tx(p.featuresEn)).map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
                {Object.entries(p.specs).map(([k, v]) => (
                  <div key={k} className="bg-stone-50 border border-stone-200 px-2 py-1.5 rounded">
                    <div className="text-stone-500 uppercase text-[10px]">{isAr ? k : tx(k)}</div>
                    <div className="font-semibold text-stone-800">{isAr ? v : tx(v)}</div>
                  </div>
                ))}
              </div>

              {inv && (
                <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                  <span className="bg-amber-50 border border-amber-200 text-amber-900 px-2 py-1 rounded">
                    {isAr ? 'الحد الأدنى للطلب' : tx('MOQ')}: {inv.minOrderKg} {isAr ? 'كجم' : tx('kg')}
                  </span>
                  <span className="bg-sand border border-gold/20 text-coal px-2 py-1 rounded">
                    {isAr ? 'مدة التجهيز' : tx('Lead time')}: {inv.leadDays} {isAr ? 'يوم' : tx('days')}
                  </span>
                  <span className="bg-stone-50 border border-stone-200 text-stone-700 px-2 py-1 rounded">
                    {isAr ? 'متوفر' : tx('In stock')}: {inv.inStockKg.toLocaleString(numberLocale())} {isAr ? 'كجم' : tx('kg')}
                  </span>
                </div>
              )}

              {tiers && (
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-coal mb-2">
                    {isAr ? 'أسعار الجملة (ريال/كجم)' : tx('Wholesale Pricing (SAR/kg)')}
                  </h4>
                  <table className="w-full text-xs border border-stone-200">
                    <thead className="bg-coal text-white">
                      <tr>
                        <th className="p-2 text-start">{isAr ? 'الكمية (كجم)' : tx('Quantity (kg)')}</th>
                        <th className="p-2 text-end">{isAr ? 'السعر/كجم' : tx('Price/kg')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tiers.map((tier) => (
                        <tr key={tier.minKg} className="border-t border-stone-200">
                          <td className="p-2">{tier.minKg === 0 ? (isAr ? 'أقل من 50' : tx('Under 50')) : `≥ ${tier.minKg}`}</td>
                          <td className="p-2 text-end font-mono">{tier.pricePerKg} SAR</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}

        {/* Contact footer */}
        <section className="mt-12 pt-8 border-t-2 border-coal text-center">
          <h2 className="text-xl font-bold text-coal mb-3">
            {isAr ? 'تواصل معنا' : tx('Contact Us')}
          </h2>
          <p className="text-stone-700">Web: alnakhlacoal.com</p>
          <p className="text-xs text-stone-400 mt-6">
            © {new Date().getFullYear()} Palm Charcoal · {isAr ? 'جميع الحقوق محفوظة' : tx('All rights reserved')}
          </p>
        </section>
      </div>

      <style>{`
        @media print {
          .no-print { display: none !important; }
          .catalog-root { background: white !important; }
          .page-break { page-break-inside: avoid; }
          .product-card { break-inside: avoid; }
          @page { size: A4; margin: 14mm; }
        }
      `}</style>
    </div>
  );
}
