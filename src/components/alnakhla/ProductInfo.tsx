import { Minus, Plus } from 'lucide-react';
import { MessageCircle } from 'lucide-react';
import { inquiryUrl, orderUrl, product, specCards } from '@/data/alNakhlaProduct';
import { trackWhatsApp } from '@/lib/track';
import { specIcons } from './icons';

type Props = { isAr: boolean; qty: number; setQty: (n: number) => void };

const MAX_QTY = 99;

/** تفاصيل المنتج بجوار المعرض: الاسم، الشارة، الوصف، بطاقات المواصفات، الكمية، أزرار الطلب */
export function ProductInfo({ isAr, qty, setQty }: Props) {
  const L = (b: { ar: string; en: string }) => (isAr ? b.ar : b.en);
  const clamp = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(n) || 1));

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
        <div className="flex items-center gap-4">
          <label htmlFor="nk-qty" className="text-sm font-semibold text-foreground">{isAr ? 'الكمية (عبوات)' : 'Quantity (packs)'}</label>
          <div className="nk-qty" role="group" aria-label={isAr ? 'تحديد الكمية' : 'Select quantity'}>
            <button type="button" onClick={() => setQty(clamp(qty - 1))} disabled={qty <= 1} aria-label={isAr ? 'تقليل الكمية' : 'Decrease quantity'}>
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
            <button type="button" onClick={() => setQty(clamp(qty + 1))} disabled={qty >= MAX_QTY} aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}>
              <Plus className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href={orderUrl(qty)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsApp('alnakhla_product_order')}
            className="btn-gold flex-1"
          >
            {isAr ? 'اطلب فحم النخلة الآن' : 'Order Al Nakhla now'}
          </a>
          <a
            href={inquiryUrl()}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackWhatsApp('alnakhla_product_inquiry')}
            className="btn-ghost-gold flex-1"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {isAr ? 'استفسر عبر واتساب' : 'Ask on WhatsApp'}
          </a>
        </div>
        <p className="text-sm text-muted-foreground">
          {isAr
            ? 'يفتح الزر واتساب برسالة جاهزة؛ يؤكد فريق المبيعات السعر والتوفر وخيارات التوصيل.'
            : 'The button opens WhatsApp with a ready message; our sales team confirms price, availability and delivery.'}
        </p>
      </div>
    </div>
  );
}
