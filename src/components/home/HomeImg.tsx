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
 * Fixed-ratio picture: the wrapper owns the aspect-ratio so mixed source ratios
 * never stretch or shift the layout.
 * - `cover`: edge-to-edge product photography
 * - `contain`: framed registered trademark logos on warm ivory
 * - `poster`: full uncropped 3:4 product poster on rich charcoal ground
 */
export function HomeImg({ image, alt, sizes, className = '', imgClassName = '', priority = false }: Props) {
  const isContain = image.fit === 'contain';
  const isPoster = image.fit === 'poster';
  const fitClasses = isContain ? 'object-contain p-5' : isPoster ? 'object-contain' : 'object-cover';
  const bgClass = isContain ? 'bg-[#faf7f0]' : isPoster ? 'bg-[#0d0b09]' : 'bg-surface-3';

  return (
    <div className={`relative overflow-hidden ${bgClass} ${className}`}>
      <picture>
        {image.avif && <source type="image/avif" srcSet={image.avif} sizes={sizes} />}
        {image.webp && <source type="image/webp" srcSet={image.webp} sizes={sizes} />}
        <img
          src={image.src}
          alt={alt}
          width={image.w}
          height={image.h}
          sizes={image.webp || image.avif ? sizes : undefined}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          {...(priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
          className={`absolute inset-0 h-full w-full ${fitClasses} ${imgClassName}`}
        />
      </picture>
    </div>
  );
}
