import trademarkLogo from '@/assets/trademarks/trademark-0.webp';
import { cn } from '@/lib/utils';

type Props = {
  className?: string;
  width?: number;
  height?: number;
  eager?: boolean;
  alt?: string;
  /**
   * 'badge' wraps the registered trademark in a warm-cream gold-rimmed medallion
   * so the green fronds, brown trunk, and calligraphy stay razor-sharp on dark emerald surfaces.
   */
  variant?: 'plain' | 'badge';
};

/**
 * BrandLogo — renders the official SAIP-registered Palm Charcoal trademark (#143313025).
 */
export function BrandLogo({
  className,
  width = 56,
  height = 56,
  eager = false,
  alt = 'فحم النخلة — Palm Charcoal',
  variant = 'plain',
}: Props) {
  const img = (
    <img
      src={trademarkLogo}
      alt={alt}
      width={width}
      height={height}
      decoding="async"
      loading={eager ? 'eager' : 'lazy'}
      {...(eager ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
      className={cn(
        'brand-logo object-contain',
        variant === 'badge' ? 'h-full w-full rounded-full' : className,
      )}
    />
  );

  if (variant === 'badge') {
    return (
      <span
        className={cn(
          'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FDF8EB] p-[2px] ring-1 ring-[#CFA94F]/75 shadow-[0_4px_14px_-4px_rgba(0,0,0,0.45)]',
          className,
        )}
      >
        {img}
      </span>
    );
  }

  return img;
}

export default BrandLogo;
