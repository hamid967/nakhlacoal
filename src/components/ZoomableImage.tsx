import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type WheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { tx } from '@/i18n/tx';

export type ZoomGalleryItem = {
  src: string;
  alt: string;
  caption?: string;
};

type LightboxProps = {
  open: boolean;
  items: ZoomGalleryItem[];
  index: number;
  isAr?: boolean;
  onIndexChange?: (next: number) => void;
  onClose: () => void;
};

/**
 * Full-screen interactive Lightbox with mouse-wheel zoom, drag-to-pan,
 * keyboard shortcuts (Esc, Arrows, +/-), and gallery navigation.
 */
export function ImageLightbox({
  open,
  items,
  index,
  isAr = true,
  onIndexChange,
  onClose,
}: LightboxProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);

  const count = items.length;
  const safeIndex = count > 0 ? ((index % count) + count) % count : 0;
  const current = items[safeIndex];

  const resetZoom = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const stepIndex = useCallback(
    (delta: number) => {
      if (count <= 1 || !onIndexChange) return;
      resetZoom();
      onIndexChange((safeIndex + delta + count) % count);
    },
    [count, onIndexChange, resetZoom, safeIndex],
  );

  useEffect(() => {
    if (!open) return;
    resetZoom();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3.5, Math.round((z + 0.35) * 100) / 100));
      } else if (e.key === '-') {
        setZoom((z) => {
          const next = Math.max(1, Math.round((z - 0.35) * 100) / 100);
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === 'ArrowRight') {
        stepIndex(isAr ? -1 : 1);
      } else if (e.key === 'ArrowLeft') {
        stepIndex(isAr ? 1 : -1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, resetZoom, stepIndex, isAr]);

  if (!open || !current) return null;

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((prev) => {
      const next = Math.max(1, Math.min(3.5, Math.round((prev + delta) * 100) / 100));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return createPortal(
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      className="fixed inset-0 z-[90] flex flex-col bg-black/92 backdrop-blur-md text-white select-none"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10 bg-black/40">
        <div className="min-w-0 flex items-center gap-3">
          {count > 1 && (
            <span className="font-mono text-xs text-gold-hi tabular-nums shrink-0" dir="ltr">
              {String(safeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
            </span>
          )}
          <span className="text-xs sm:text-sm text-white/85 truncate">
            {current.caption || current.alt}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => {
                const next = Math.max(1, Math.round((z - 0.4) * 100) / 100);
                if (next === 1) setPan({ x: 0, y: 0 });
                return next;
              })
            }
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15"
            aria-label={isAr ? 'تصغير' : tx('Zoom out')}
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="min-w-[46px] text-center font-mono text-xs tabular-nums text-white/80" dir="ltr">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Math.round((z + 0.4) * 100) / 100))}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15"
            aria-label={isAr ? 'تكبير' : tx('Zoom in')}
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={resetZoom}
              className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/5 hover:bg-white/15"
              aria-label={isAr ? 'إعادة الحجم' : tx('Reset zoom')}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-white/10 hover:bg-gold hover:text-dark transition ms-1"
            aria-label={isAr ? 'إغلاق' : tx('Close')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Stage */}
      <div
        className="relative flex-1 overflow-hidden flex items-center justify-center p-4 sm:p-8"
        onWheel={handleWheel}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className={`max-h-[82vh] max-w-[90vw] flex items-center justify-center ${
            zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
          }`}
          onMouseDown={(e) => {
            dragRef.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
          }}
          onMouseMove={(e) => {
            const d = dragRef.current;
            if (!d || zoom <= 1) return;
            const dx = e.clientX - d.x;
            const dy = e.clientY - d.y;
            if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
            setPan({ x: d.px + dx, y: d.py + dy });
          }}
          onMouseUp={(e) => {
            const d = dragRef.current;
            dragRef.current = null;
            if (!d) return;
            if (!d.moved && Math.abs(e.clientX - d.x) < 6 && Math.abs(e.clientY - d.y) < 6) {
              if (zoom === 1) {
                setZoom(2);
              } else {
                resetZoom();
              }
            }
          }}
          onMouseLeave={() => {
            dragRef.current = null;
          }}
        >
          <img
            src={current.src}
            alt={current.alt}
            draggable={false}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transition: dragRef.current ? 'none' : 'transform 180ms ease-out',
            }}
            className="max-h-[80vh] max-w-[88vw] object-contain rounded-lg shadow-2xl"
          />
        </div>

        {count > 1 && onIndexChange && (
          <>
            <button
              type="button"
              onClick={() => stepIndex(-1)}
              className="absolute start-3 sm:start-5 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/60 hover:bg-gold hover:text-dark transition"
              aria-label={isAr ? 'الصورة السابقة' : tx('Previous image')}
            >
              <PrevIcon className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => stepIndex(1)}
              className="absolute end-3 sm:end-5 top-1/2 -translate-y-1/2 grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/60 hover:bg-gold hover:text-dark transition"
              aria-label={isAr ? 'الصورة التالية' : tx('Next image')}
            >
              <NextIcon className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {/* Hint bar */}
      <footer className="px-4 py-2 text-center text-[11px] text-white/55 border-t border-white/10">
        {isAr
          ? 'حرّك عجلة الماوس أو انقر على الصورة للتكبير والتصغير · اسحب للتحريك'
          : tx('Use mouse wheel or click image to zoom · Drag to pan')}
      </footer>
    </div>,
    document.body,
  );
}

type ZoomableImageProps = {
  src: string;
  alt: string;
  caption?: string;
  gallery?: ZoomGalleryItem[];
  galleryIndex?: number;
  onGalleryIndexChange?: (idx: number) => void;
  isAr?: boolean;
  className?: string;
  imgClassName?: string;
  hoverScale?: number;
  priority?: boolean;
  showBadge?: boolean;
};

/**
 * Compact image container with:
 * 1) Live mouse-follow hover magnification (loupe effect)
 * 2) Click-to-open full-screen interactive Lightbox with wheel zoom & pan
 */
export function ZoomableImage({
  src,
  alt,
  caption,
  gallery,
  galleryIndex = 0,
  onGalleryIndexChange,
  isAr = true,
  className = '',
  imgClassName = 'object-contain',
  hoverScale = 1.65,
  priority = false,
  showBadge = true,
}: ZoomableImageProps) {
  const [hovered, setHovered] = useState(false);
  const [origin, setOrigin] = useState({ x: 50, y: 50 });
  const [open, setOpen] = useState(false);
  const [localIdx, setLocalIdx] = useState(galleryIndex);

  useEffect(() => {
    setLocalIdx(galleryIndex);
  }, [galleryIndex]);

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setOrigin({ x, y });
  };

  const items: ZoomGalleryItem[] =
    gallery && gallery.length > 0 ? gallery : [{ src, alt, caption }];

  const handleIdxChange = (next: number) => {
    setLocalIdx(next);
    onGalleryIndexChange?.(next);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLocalIdx(galleryIndex);
          setOpen(true);
        }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => {
          setHovered(false);
          setOrigin({ x: 50, y: 50 });
        }}
        onMouseMove={handleMouseMove}
        aria-label={isAr ? `تكبير الصورة: ${alt}` : tx`Zoom image: ${alt}`}
        className={`group relative block w-full overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold ${className}`}
      >
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          style={{
            transformOrigin: `${origin.x}% ${origin.y}%`,
            transform: hovered ? `scale(${hoverScale})` : 'scale(1)',
          }}
          className={`h-full w-full transition-transform duration-200 ease-out ${imgClassName}`}
        />
        {showBadge && (
          <span
            aria-hidden
            className="pointer-events-none absolute bottom-2.5 end-2.5 inline-flex items-center gap-1 rounded-full border border-gold/40 bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white opacity-80 backdrop-blur-sm transition-opacity group-hover:opacity-100"
          >
            <ZoomIn className="w-3.5 h-3.5 text-gold-hi" />
            <span>{isAr ? 'تكبير' : tx('Zoom')}</span>
          </span>
        )}
      </button>

      <ImageLightbox
        open={open}
        items={items}
        index={localIdx}
        isAr={isAr}
        onIndexChange={items.length > 1 ? handleIdxChange : undefined}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
