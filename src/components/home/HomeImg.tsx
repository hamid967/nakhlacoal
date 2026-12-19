import type { HomeImage } from './homeImages';

type Props = {
  image: HomeImage;
  alt: string;
  sizes: string;
  /** Tailwind aspect + fit classes for the wrapper, e.g. "aspect-square". */
  className?: string;
  imgClassName?: string;
  priority?: boolean;
};

/**
 * Fixed-ratio picture: the wrapper owns the aspect-ratio, the image fills it
 * with object-cover, so mixed source ratios can never stretch a layout.
 */
export function HomeImg({ image, alt, sizes, className = '', imgClassName = '', priority = false }: Props) {
  return (
    <div className={`relative overflow-hidden bg-surface-3 ${className}`}>
      <picture>
        <source type="image/webp" srcSet={image.webp} sizes={sizes} />
        <img
          src={image.jpg}
          alt={alt}
          width={image.w}
          height={image.h}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          {...(priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
          className={`absolute inset-0 h-full w-full object-cover ${imgClassName}`}
        />
      </picture>
    </div>
  );
}
