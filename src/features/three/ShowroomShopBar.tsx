import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ExternalLink, Minus, Plus, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { useCart } from '@/contexts/CartContext';
import {
  UNIT_LABELS,
  availableUnits,
  bestPrice,
  type PriceUnit,
} from '@/data/pricing';
import { products as STATIC_PRODUCTS } from '@/data/products';
import type { ShowroomModelId } from '@/features/three/models';

const MODEL_TO_PRODUCT_SLUG: Record<ShowroomModelId, string> = {
  gallery: 'coconut',
  productsWall: 'coconut',
  mabkhara: 'incense',
  hookah: 'coconut',
  exportBox: 'export',
};

const FMT_SAR = new Intl.NumberFormat('en-SA', {
  style: 'currency',
  currency: 'SAR',
  maximumFractionDigits: 0,
});

interface ShowroomShopBarProps {
  model: ShowroomModelId;
  isAr: boolean;
}

export default function ShowroomShopBar({ model, isAr }: ShowroomShopBarProps) {
  const { add, setOpen } = useCart();
  const slug = MODEL_TO_PRODUCT_SLUG[model] ?? 'coconut';

  const product = useMemo(
    () => STATIC_PRODUCTS.find((p) => p.slug === slug) ?? STATIC_PRODUCTS[0],
    [slug],
  );

  const units = useMemo<PriceUnit[]>(() => {
    const list = availableUnits(slug);
    return list.length > 0 ? list : ['carton'];
  }, [slug]);

  const [selectedBySlug, setSelectedBySlug] = useState<
    Record<string, { unit: PriceUnit; qty: number }>
  >({});
  const [justAdded, setJustAdded] = useState(false);

  const current = selectedBySlug[slug] ?? { unit: units[0], qty: 1 };
  const activeUnit = units.includes(current.unit) ? current.unit : units[0];
  const qty = current.qty;

  const unitPrice = bestPrice(slug, qty, activeUnit);
  const lineTotal = unitPrice * qty;
  const targetUrl = slug === 'incense' ? '/products/al-nakhla-coal' : `/products/${slug}`;

  const setUnit = (unit: PriceUnit) => {
    setSelectedBySlug((prev) => ({ ...prev, [slug]: { unit, qty: 1 } }));
  };

  const setQty = (nextQty: number) => {
    setSelectedBySlug((prev) => ({
      ...prev,
      [slug]: { unit: activeUnit, qty: Math.max(1, Math.min(999, nextQty)) },
    }));
  };

  const handleAdd = () => {
    add({
      slug: product.slug,
      nameAr: product.nameAr,
      nameEn: product.nameEn,
      unit: activeUnit,
      qty,
      image: product.image,
    });
    setJustAdded(true);
    toast.success(
      isAr
        ? `تمت إضافة ${qty} ${UNIT_LABELS[activeUnit].ar} من ${product.nameAr} إلى السلة`
        : `Added ${qty} ${UNIT_LABELS[activeUnit].en} of ${product.nameEn} to cart`,
      {
        action: {
          label: isAr ? 'فتح السلة' : 'Open Cart',
          onClick: () => setOpen(true),
        },
      },
    );
    setTimeout(() => setJustAdded(false), 1400);
  };

  return (
    <div className="mt-2 pt-2 border-t border-[#CFA94F]/20 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span className="font-semibold text-[#EBD293] truncate">
          {isAr ? product.nameAr : product.nameEn}
        </span>

        <div className="flex items-center gap-1">
          {units.map((u) => {
            const active = activeUnit === u;
            return (
              <button
                key={u}
                type="button"
                onClick={() => setUnit(u)}
                aria-pressed={active}
                className={`h-7 rounded-sm border px-2 text-[11px] transition-colors ${
                  active
                    ? 'border-[#E6C985] bg-[#CFA94F]/25 text-[#EBD293] font-semibold'
                    : 'border-[#CFA94F]/20 bg-[#101B16] text-[#BAC5BF] hover:border-[#CFA94F]/50'
                }`}
              >
                {UNIT_LABELS[u][isAr ? 'ar' : 'en']}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center rounded-sm border border-[#CFA94F]/25 bg-[#101B16]">
          <button
            type="button"
            onClick={() => setQty(qty - 1)}
            aria-label={isAr ? 'إنقاص الكمية' : 'Decrease quantity'}
            className="grid h-7 w-7 place-items-center text-[#EBD293] hover:bg-[#1C2F26]"
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-7 text-center font-mono text-[11px] font-semibold text-[#FBF8F1]">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => setQty(qty + 1)}
            aria-label={isAr ? 'زيادة الكمية' : 'Increase quantity'}
            className="grid h-7 w-7 place-items-center text-[#EBD293] hover:bg-[#1C2F26]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <span className="font-mono text-xs font-bold text-[#EBD293]" dir="ltr">
          {unitPrice > 0 ? FMT_SAR.format(lineTotal) : isAr ? 'عرض سعر' : 'Quote'}
        </span>

        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#CFA94F] px-3 text-xs font-semibold text-[#0B120F] transition-colors hover:bg-[#E6C985]"
        >
          {justAdded ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'أُضيف ✓' : 'Added'}</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden />
              <span>{isAr ? 'أضف للسلة' : 'Add to Cart'}</span>
            </>
          )}
        </button>

        <Link
          to={targetUrl}
          className="inline-flex h-8 items-center gap-1 rounded-sm border border-[#CFA94F]/30 bg-[#121F19] px-2.5 text-[11px] text-[#D9E0DC] hover:border-[#E6C985] hover:text-[#EBD293]"
        >
          <ExternalLink className="h-3 w-3" aria-hidden />
          <span className="hidden sm:inline">{isAr ? 'التفاصيل' : 'Details'}</span>
        </Link>
      </div>
    </div>
  );
}
