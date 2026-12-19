import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag } from 'lucide-react';
import { products } from '@/data/products';
import { PRICING, availableUnits } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';

/** شبكة متجر: سعر واضح + زر "أضف للسلة" مباشرة من الرئيسية. */
export function FeaturedShop() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const { add, setOpen } = useCart();
  const shop = products.filter((p) => PRICING[p.slug]);
  const unitLabel = (u: string) =>
    ar ? ({ kg: 'كجم', carton: 'كرتون', ton: 'طن' } as Record<string, string>)[u] : u;

  return (
    <section className="bg-surface-2" aria-labelledby="shop-title">
      <div className="mx-auto max-w-7xl px-4">
        <p className="eyebrow">{ar ? 'تسوّق الآن' : 'Shop now'}</p>
        <h2 id="shop-title" className="mt-2">{ar ? 'منتجاتنا الأكثر طلباً' : 'Best sellers'}</h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {shop.map((p) => {
            const unit = availableUnits(p.slug)[0];
            const price = PRICING[p.slug].find((t) => t.unit === unit)!.sar;
            return (
              <article key={p.slug} className="flex flex-col overflow-hidden border border-border bg-card shadow-soft transition-shadow hover:shadow-card">
                <Link to={`/products/${p.slug}`} className="block aspect-[4/3] overflow-hidden bg-surface-3">
                  <img src={p.image} alt={ar ? p.nameAr : p.nameEn} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                </Link>
                <div className="flex flex-1 flex-col gap-3 p-5">
                  <h3 className="text-xl">{ar ? p.nameAr : p.nameEn}</h3>
                  <p className="text-sm text-muted-foreground">{ar ? p.taglineAr : p.taglineEn}</p>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-2">
                    <p>
                      <span className="text-xs text-muted-foreground">{ar ? 'ابتداءً من' : 'From'}</span>{' '}
                      <span className="text-2xl font-bold text-gold-ink">{price.toLocaleString(ar ? 'ar-SA' : 'en-US')}</span>{' '}
                      <span className="text-sm text-muted-foreground">{ar ? 'ر.س' : 'SAR'} / {unitLabel(unit)}</span>
                    </p>
                    <button
                      type="button"
                      className="btn-gold !min-h-11 !px-4 !py-2 text-sm"
                      onClick={() => {
                        add({ slug: p.slug, nameAr: p.nameAr, nameEn: p.nameEn, image: p.image, unit });
                        setOpen(true);
                      }}
                    >
                      <ShoppingBag className="h-4 w-4" aria-hidden />
                      {ar ? 'أضف للسلة' : 'Add to cart'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <p className="mt-6 text-xs text-muted-foreground">
          {ar ? 'الأسعار شاملة قبل ضريبة القيمة المضافة 15%، وتتحدد نهائياً عند تأكيد الطلب.' : 'Prices exclude 15% VAT; final pricing is confirmed at order.'}
        </p>
      </div>
    </section>
  );
}
