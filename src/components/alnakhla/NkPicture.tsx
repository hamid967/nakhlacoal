import type { ImgHTMLAttributes } from 'react';
import { IMAGE_WIDTHS, imgSrcSet, imgUrl } from '@/data/alNakhlaProduct';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet'> & {
  /** اسم الملف بلا حجم/امتداد، مثل al-nakhla-01-main */
  file: string;
  alt: string;
  sizes: string;
  /** تحميل فوري بأولوية عالية (للصورة الرئيسية فقط) */
  priority?: boolean;
};

/** AVIF ثم WebP — بأبعاد ثابتة 1024×1024 لمنع قفزة التخطيط */
export function NkPicture({ file, alt, sizes, priority, className, ...rest }: Props) {
  const mid = IMAGE_WIDTHS[1];
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={imgSrcSet(file, 'avif')} sizes={sizes} />
      <img
        src={imgUrl(file, mid)}
        srcSet={imgSrcSet(file, 'webp')}
        sizes={sizes}
        alt={alt}
        width={1024}
        height={1024}
        decoding="async"
        loading={priority ? 'eager' : 'lazy'}
        {...(priority ? ({ fetchpriority: 'high' } as Record<string, string>) : {})}
        className={className}
        {...rest}
      />
    </picture>
  );
}
