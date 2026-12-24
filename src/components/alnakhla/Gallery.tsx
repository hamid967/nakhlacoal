import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import { thumbUrl, type ProductImage } from '@/data/alNakhlaProduct';
import { NkPicture } from './NkPicture';
import { IconZoom } from './icons';
import { tx } from '@/i18n/tx';

type Props = { images: ProductImage[]; isAr: boolean; priorityFirst?: boolean };

const pad = (n: number) => String(n).padStart(2, '0');
const SWIPE_PX = 48;

/** رقم الصورة الحالية «01 / 06» — يُعرض LTR دائمًا حتى داخل سياق عربي */
function Counter({ i, n, className = '' }: { i: number; n: number; className?: string }) {
  return (
    <bdi dir="ltr" className={`tabular-nums tracking-widest ${className}`} aria-live="polite">
      {pad(i + 1)} / {pad(n)}
    </bdi>
  );
}

/**
 * معرض الصور التفاعلي:
 *  • صورة رئيسية بانتقال Fade + صور مصغرة بإطار ذهبي للمحددة
 *  • سحب بالإصبع، أسهم، لوحة مفاتيح (←/→، Enter للتكبير)
 *  • الضغط على الصورة يفتح Lightbox بملء الشاشة
 * الصور البعيدة لا تُحمَّل إلا عند أول زيارة لها (تحميل كسول فعلي).
 */
export function Gallery({ images, isAr, priorityFirst = true }: Props) {
  const n = images.length;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [hoverZoom, setHoverZoom] = useState(false);
  const [hoverOrigin, setHoverOrigin] = useState({ x: 50, y: 50 });
  const [visited, setVisited] = useState<Set<number>>(() => new Set([0]));
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  const go = useCallback(
    (i: number) => {
      const next = ((i % n) + n) % n;
      setIndex(next);
      setVisited((v) => (v.has(next) ? v : new Set(v).add(next)));
    },
    [n],
  );
  // في الواجهة العربية «التالي» يقع على اليسار
  const next = () => go(index + 1);
  const prev = () => go(index - 1);

  const onKey = (e: KeyboardEvent) => {
    if (open) return;
    const fwd = isAr ? 'ArrowLeft' : tx('ArrowRight');
    const back = isAr ? 'ArrowRight' : tx('ArrowLeft');
    if (e.key === fwd) { e.preventDefault(); next(); }
    else if (e.key === back) { e.preventDefault(); prev(); }
  };

  const onPointerDown = (e: RPointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, moved: false }; };
  const onPointerUp = (e: RPointerEvent) => {
    const d = drag.current; drag.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      // RTL: سحب الإصبع لليمين يكشف التالي؛ LTR: لليسار
      const forward = isAr ? dx > 0 : dx < 0;
      if (forward) next(); else prev();
    } else if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      setOpen(true);
    }
  };

  const cur = images[index];
  const L = (b: { ar: string; en: string }) => (isAr ? b.ar : tx(b.en));
  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return (
    <div className="nk-gallery" onKeyDown={onKey}>
      <div className="nk-stage">
        <div
          className="nk-stage-inner"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { drag.current = null; }}
          onMouseEnter={() => setHoverZoom(true)}
          onMouseLeave={() => {
            setHoverZoom(false);
            setHoverOrigin({ x: 50, y: 50 });
          }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
            const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
            setHoverOrigin({ x, y });
          }}
        >
          {images.map((img, i) =>
            visited.has(i) ? (
              <div
                key={img.id}
                className="nk-slide"
                data-active={i === index ? '1' : '0'}
                aria-hidden={i !== index}
                style={
                  i === index
                    ? {
                        transformOrigin: `${hoverOrigin.x}% ${hoverOrigin.y}%`,
                        transform: hoverZoom ? 'scale(1.65)' : 'scale(1)',
                        transition: 'opacity 0.55s ease, transform 0.18s ease-out',
                      }
                    : undefined
                }
              >
                <NkPicture
                  file={img.file}
                  alt={L(img.alt)}
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  priority={priorityFirst && i === 0}
                  draggable={false}
                  className="h-full w-full object-contain"
                />
              </div>
            ) : null,
          )}
        </div>

        <button
          ref={openerRef}
          type="button"
          onClick={() => setOpen(true)}
          className="nk-zoom-btn"
          aria-label={isAr ? 'تكبير الصورة' : tx('Enlarge image')}
        >
          <IconZoom className="h-5 w-5" />
        </button>
        <button type="button" onClick={prev} className="nk-arrow nk-arrow-prev" aria-label={isAr ? 'الصورة السابقة' : tx('Previous image')}>
          <PrevIcon className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" onClick={next} className="nk-arrow nk-arrow-next" aria-label={isAr ? 'الصورة التالية' : tx('Next image')}>
          <NextIcon className="h-5 w-5" aria-hidden />
        </button>
        <Counter i={index} n={n} className="nk-counter" />
      </div>

      <p className="nk-caption" dir={isAr ? 'rtl' : 'ltr'}>{L(cur.label)}</p>

      <ul className="nk-thumbs" role="list">
        {images.map((img, i) => (
          <li key={img.id}>
            <button
              type="button"
              onClick={() => go(i)}
              aria-label={`${pad(i + 1)} — ${L(img.label)}`}
              aria-current={i === index ? 'true' : undefined}
              className="nk-thumb"
              data-active={i === index ? '1' : '0'}
            >
              <img src={thumbUrl(img.file)} alt="" width={160} height={160} loading="lazy" decoding="async" draggable={false} />
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <Lightbox
          images={images}
          index={index}
          isAr={isAr}
          onIndex={go}
          onClose={() => { setOpen(false); openerRef.current?.focus(); }}
        />
      )}
    </div>
  );
}

/* ───────────────────────── Lightbox ───────────────────────── */

const MAX_ZOOM = 2.2;

function Lightbox({
  images, index, isAr, onIndex, onClose,
}: { images: ProductImage[]; index: number; isAr: boolean; onIndex: (i: number) => void; onClose: () => void }) {
  const n = images.length;
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null);

  const reset = () => { setZoom(1); setPan({ x: 0, y: 0 }); };
  const go = useCallback((i: number) => { setZoom(1); setPan({ x: 0, y: 0 }); onIndex(i); }, [onIndex]);

  // قفل التمرير + إعادة التركيز عند الإغلاق
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); onClose(); return; }
      const fwd = isAr ? 'ArrowLeft' : tx('ArrowRight');
      const back = isAr ? 'ArrowRight' : tx('ArrowLeft');
      if (e.key === fwd) { e.preventDefault(); go(index + 1); }
      else if (e.key === back) { e.preventDefault(); go(index - 1); }
      else if (e.key === '+' || e.key === '=') setZoom(MAX_ZOOM);
      else if (e.key === '-') reset();
      else if (e.key === 'Tab') {
        // حبس التركيز داخل النافذة
        const f = dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!f || !f.length) return;
        const first = f[0]; const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, index, isAr, onClose]);

  const clamp = (x: number, y: number, z: number) => {
    const r = frameRef.current?.getBoundingClientRect();
    if (!r) return { x, y };
    const mx = ((z - 1) * r.width) / 2;
    const my = ((z - 1) * r.height) / 2;
    return { x: Math.max(-mx, Math.min(mx, x)), y: Math.max(-my, Math.min(my, y)) };
  };

  const down = (e: RPointerEvent) => {
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    gesture.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false };
  };
  const move = (e: RPointerEvent) => {
    const g = gesture.current;
    if (!g || zoom === 1) return;
    const dx = e.clientX - g.x; const dy = e.clientY - g.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) g.moved = true;
    setPan(clamp(g.px + dx, g.py + dy, zoom));
  };
  const up = (e: RPointerEvent) => {
    const g = gesture.current; gesture.current = null;
    if (!g) return;
    const dx = e.clientX - g.x; const dy = e.clientY - g.y;
    if (zoom === 1 && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const forward = isAr ? dx > 0 : dx < 0;
      go(forward ? index + 1 : index - 1);
      return;
    }
    if (!g.moved && Math.abs(dx) < 8 && Math.abs(dy) < 8) {
      // نقرة: تبديل التكبير
      if (zoom === 1) setZoom(MAX_ZOOM); else reset();
    }
  };

  const img = images[index];
  const label = isAr ? img.label.ar : tx(img.label.en);
  const PrevIcon = isAr ? ChevronRight : ChevronLeft;
  const NextIcon = isAr ? ChevronLeft : ChevronRight;

  return createPortal(
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? `معرض صور فحم النخلة — ${label}` : tx`Al Nakhla image gallery — ${label}`}
      className="nk-lightbox"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="nk-lb-backdrop" onClick={onClose} aria-hidden />

      <header className="nk-lb-bar">
        <Counter i={index} n={n} className="text-sm text-dark-foreground/80" />
        <span className="nk-lb-label">{label}</span>
        <div className="flex items-center gap-1">
          <button type="button" className="nk-lb-btn" onClick={() => setZoom((z) => (z === 1 ? MAX_ZOOM : 1))} aria-label={isAr ? (zoom === 1 ? 'تكبير' : 'تصغير') : zoom === 1 ? tx('Zoom in') : tx('Zoom out')}>
            {zoom === 1 ? <Plus className="h-5 w-5" aria-hidden /> : <Minus className="h-5 w-5" aria-hidden />}
          </button>
          <button ref={closeRef} type="button" className="nk-lb-btn" onClick={onClose} aria-label={isAr ? 'إغلاق المعرض' : tx('Close gallery')}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      </header>

      <div
        className="nk-lb-stage"
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 0.25 : -0.25;
          setZoom((prev) => {
            const nextZ = Math.max(1, Math.min(3.5, Math.round((prev + delta) * 100) / 100));
            if (nextZ === 1) setPan({ x: 0, y: 0 });
            return nextZ;
          });
        }}
      >
        <div
          ref={frameRef}
          className="nk-lb-frame"
          data-zoomed={zoom > 1 ? '1' : '0'}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={() => { gesture.current = null; }}
        >
          <div
            key={img.id}
            className="nk-lb-img"
            style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transition: gesture.current ? 'none' : undefined }}
          >
            <NkPicture file={img.file} alt={isAr ? img.alt.ar : tx(img.alt.en)} sizes="(max-width: 1024px) 100vw, 90vh" priority draggable={false} className="h-full w-full object-contain" />
          </div>
        </div>
      </div>

      <button type="button" className="nk-lb-nav nk-lb-prev" onClick={() => go(index - 1)} aria-label={isAr ? 'الصورة السابقة' : tx('Previous image')}>
        <PrevIcon className="h-6 w-6" aria-hidden />
      </button>
      <button type="button" className="nk-lb-nav nk-lb-next" onClick={() => go(index + 1)} aria-label={isAr ? 'الصورة التالية' : tx('Next image')}>
        <NextIcon className="h-6 w-6" aria-hidden />
      </button>
    </div>,
    document.body,
  );
}
