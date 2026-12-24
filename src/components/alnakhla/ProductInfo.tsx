import { MessageCircle, Minus, Plus, ShoppingBag } from 'lucide-react';
import { inquiryUrl, orderUrl, product, specCards } from '@/data/alNakhlaProduct';
import { getProduct } from '@/data/products';
import { bestPrice } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { trackWhatsApp } from '@/lib/track';
import { specIcons } from './icons';
import { numberLocale, tx } from '@/i18n/tx';

type Props = { isAr: boolean; qty: number; setQty: (n: number) => void };

const MAX_QTY = 99;

/** تفاصيل المنتج بجوار المعرض: الاسم، الشارة، الوصف، بطاقات المواصفات، الكمية، أزرار الطلب */
export function ProductInfo({ isAr, qty, setQty }: Props) {
  const { add, setOpen } = useCart();
  const L = (b: { ar: string; en: string }) => (isAr ? b.ar : tx(b.en));
  const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n) || 1));
  const unitPrice = bestPrice('incense', qty, 'carton');
  const subtotal = unitPrice * qty;
  const incenseCatalogItem = getProduct('incense');

  return (
    <div className="space-y-8" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="space-y-4">
        <p className="eyebrow">{L(product.category)}</p>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-foreground" style={{ fontSize: 'clamp(34px, 4vw, 56px)', lineHeight: isAr ? 1.3 : 1.05 }}>
            {L(product.name)}
          </h2>
          <span className="nk-badge">{L(product.badge)}</span>
        </div>
        <p className="font-display text-xl text-gold-ink" lang="en" dir="ltr" style={{ textAlign: isAr ? 'right' : 'left' }}>
          {product.name.en}
        </p>
        <p className="max-w-prose text-base leading-8 text-muted-foreground">{L(product.description)}</p>
      </div>

      <ul className="grid grid-cols-2 gap-3" role="list">
        {specCards.map((c) => {
          const Icon = specIcons[c.id];
          return (
            <li key={c.id} className="nk-spec">
              <Icon className="h-9 w-9 shrink-0 text-gold-ink" />
              <div>
                <div className="font-display text-xl leading-tight text-foreground sm:text-2xl">
                  <bdi>{L(c.value)}</bdi>
                </div>
                <div className="text-sm text-muted-foreground">{L(c.label)}</div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <label htmlFor="nk-qty" className="text-sm font-semibold text-foreground">{isAr ? 'الكمية (عبوات / كرتون)' : tx('Quantity (packs)')}</label>
            <div className="nk-qty" role="group" aria-label={isAr ? 'تحديد الكمية' : tx('Select quantity')}>
              <button type="button" onClick={() => setQty(clamp(qty - 1))} disabled={qty <= 1} aria-label={isAr ? 'تقليل الكمية' : tx('Decrease quantity')}>
                <Minus className="h-4 w-4" aria-hidden />
              </button>
              <input
                id="nk-qty"
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_QTY}
                value={qty}
                onChange={(e) => setQty(clamp(Number(e.target.value)))}
                dir="ltr"
              />
              <button type="button" onClick={() => setQty(clamp(qty + 1))} disabled={qty >= MAX_QTY} aria-label={isAr ? 'زيادة الكمية' : tx('Increase quantity')}>
                <Plus className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </div>
          <div className="text-end">
            <span className="text-2xl font-bold tabular-nums text-gold-ink">
              {subtotal.toLocaleString(numberLocale())}
            </span>{' '}
            <span className="text-xs text-muted-foreground">{isAr ? 'ر.س' : tx('SAR')}</span>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => {
              add({
                slug: 'incense',
                nameAr: 'فحم النخلة للبخور (80 قرصاً)',
                nameEn: 'Al Nakhla Incense Charcoal (80 Discs)',
                image: incenseCatalogItem?.image,
                unit: 'carton',
                qty,
              });
              setOpen(true);
            }}
            className="btn-gold flex-1"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden />
            {isAr ? `أضف للسلة (${qty})` : tx`Add to Cart (${qty})`}
          </button>
          <a
            href={orderUrl(qty)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsApp('alnakhla_product_order')}
            className="btn-ghost-gold flex-1"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {isAr ? 'اطلب عبر واتساب' : tx('Order via WhatsApp')}
          </a>
        </div>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? 'أضف الكمية إلى السلة لإتمام الطلب السريع أو تواصل مباشرة عبر واتساب، كما يمكنك '
            : tx('Add to cart for instant checkout or order directly on WhatsApp, or ')}
          <a
            href={inquiryUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsApp('alnakhla_product_inquiry')}
            className="font-semibold text-gold-ink underline underline-offset-4"
          >
            {isAr ? 'الاستفسار عن أسعار الجملة' : tx('ask about wholesale pricing')}
          </a>
          .
        </p>
      </div>
    </div>
  );
}
