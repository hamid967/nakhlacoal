import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag } from 'lucide-react';
import { getProduct } from '@/data/products';
import { PRICING } from '@/data/pricing';
import { useCart } from '@/contexts/CartContext';
import { HomeSection, HomeHeading } from './HomeSection';
import { HomeImg } from './HomeImg';
import { PRODUCT_IMAGES } from './homeImages';

/** The four retail lines, with short shop names (the catalogue keeps the long ones). */
const LINES = [
  { slug: 'hookah', ar: 'فحم المعسل', en: 'Hookah charcoal', noteAr: 'جوز هند طبيعي، لا يغيّر الطعم', noteEn: 'Natural coconut, no aftertaste' },
  { slug: 'incense', ar: 'فحم البخور', en: 'Incense charcoal', noteAr: 'يشتعل خلال ثوانٍ وبلا رائحة', noteEn: 'Lights in seconds, odour-free' },
  { slug: 'bbq', ar: 'فحم الشواء', en: 'BBQ charcoal', noteAr: 'حرارة عالية وثابتة', noteEn: 'High, steady heat' },
  { slug: 'coconut', ar: 'فحم جوز الهند', en: 'Coconut charcoal', noteAr: 'صديق للبيئة واحتراق أطول', noteEn: 'Eco-friendly, longer burn' },
] as const;

const UNIT_AR: Record<string, string> = { kg: 'كجم', carton: 'كرتون', ton: 'طن' };

/** 2 · Shop (B2C only): fixed 1:1 images, four columns, price + Add to cart. */
export function HomeShop() {
  const { i18n } = useTranslation();
  const ar = i18n.language?.startsWith('ar');
  const { add, setOpen } = useCart();

  return (
    <HomeSection id="shop" labelledBy="shop-title">
      <HomeHeading
        id="shop-title"
        eyebrow={ar ? 'المتجر · للأفراد' : 'Shop · retail'}
        title={ar ? 'تسوّق منتجاتنا' : 'Shop our charcoal'}
        lead={ar ? 'أسعار التجزئة مع توصيل مباشر. للكميات الكبيرة استخدم نموذج الجملة أدناه.' : 'Retail prices with direct delivery. For large volumes use the wholesale form below.'}
        action={<Link to="/products" className="btn-ghost-gold self-start lg:self-auto">{ar ? 'كل المنتجات' : 'All products'}</Link>}
      />

      <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {LINES.map((line) => {
          const p = getProduct(line.slug);
          const tier = PRICING[line.slug]?.[0];
          if (!p || !tier) return null;
          return (
            <li key={line.slug} className="group flex flex-col overflow-hidden rounded-brand-lg border border-border bg-card transition-shadow hover:shadow-card">
              <Link to={`/products/${line.slug}`} aria-label={ar ? line.ar : line.en}>
                <HomeImg
                  image={PRODUCT_IMAGES[line.slug]}
                  alt=""
                  sizes="(min-width: 1280px) 296px, (min-width: 1024px) 23vw, 48vw"
                  className="aspect-square"
                  imgClassName="transition-transform duration-500 group-hover:scale-105"
                />
              </Link>
              <div className="flex flex-1 flex-col gap-1 p-4">
                <h3 className="!font-body text-base font-bold !leading-snug sm:text-lg">
                  <Link to={`/products/${line.slug}`} className="hover:text-gold-ink">{ar ? line.ar : line.en}</Link>
                </h3>
                <p className="text-sm text-muted-foreground">{ar ? line.noteAr : line.noteEn}</p>
                <p className="mt-auto pt-3">
                  <span className="text-xl font-bold tabular-nums text-gold-ink">{tier.sar.toLocaleString(ar ? 'ar-SA' : 'en-US')}</span>{' '}
                  <span className="text-xs text-muted-foreground">{ar ? `ر.س / ${UNIT_AR[tier.unit]}` : `SAR / ${tier.unit}`}</span>
                </p>
                <button
                  type="button"
                  className="btn-gold mt-3 !min-h-11 w-full !px-3 !py-2 text-sm"
                  onClick={() => {
                    add({ slug: p.slug, nameAr: line.ar, nameEn: line.en, image: p.image, unit: tier.unit });
                    setOpen(true);
                  }}
                >
                  <ShoppingBag className="h-4 w-4" aria-hidden />
                  {ar ? 'أضف للسلة' : 'Add to cart'}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-xs text-muted-foreground">
        {ar ? 'الأسعار قبل ضريبة القيمة المضافة 15%.' : 'Prices exclude 15% VAT.'}
      </p>
    </HomeSection>
  );
}
