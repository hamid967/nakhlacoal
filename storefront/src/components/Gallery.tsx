'use client';
import { useState } from 'react';
import { imgSrcSet, imgUrl, thumbUrl, type ProductImage } from '@/data/product';

export function Gallery({ images }: { images: ProductImage[] }) {
  const [i, setI] = useState(0);
  const cur = images[i];
  return (
    <div className="gallery">
      <div className="stage">
        <picture>
          <source type="image/avif" srcSet={imgSrcSet(cur.file, 'avif')} sizes="(min-width:1024px) 600px, 100vw" />
          <img src={imgUrl(cur.file, 1024)} srcSet={imgSrcSet(cur.file)} sizes="(min-width:1024px) 600px, 100vw" alt={cur.alt.ar} width={1024} height={1024} fetchPriority={i === 0 ? 'high' : undefined} />
        </picture>
      </div>
      <div className="thumbs" role="group" aria-label="صور المنتج">
        {images.map((im, n) => (
          <button key={im.id} type="button" aria-current={n === i} aria-label={im.label.ar} onClick={() => setI(n)}>
            <img src={thumbUrl(im.file)} alt="" width={84} height={84} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  );
}
