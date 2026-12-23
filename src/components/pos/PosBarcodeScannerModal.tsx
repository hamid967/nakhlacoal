import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ScanBarcode, Search, X } from 'lucide-react';

interface BarcodeDetectorLike {
  detect: (source: HTMLVideoElement) => Promise<Array<{ rawValue?: string }>>;
}

interface PosBarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onDetected: (code: string) => void;
  quickSkus: Array<{ sku: string; name: string }>;
}

/**
 * Camera Barcode & QR Scanner for POS (supports Code 128B invoice barcodes, SKU barcodes, and QR).
 * Gracefully falls back to USB/manual entry when camera or BarcodeDetector API is unavailable.
 */
export function PosBarcodeScannerModal({
  open,
  onClose,
  onDetected,
  quickSkus,
}: PosBarcodeScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const [cameraState, setCameraState] = useState<'idle' | 'starting' | 'active' | 'unsupported' | 'denied'>('idle');
  const [detectorSupported, setDetectorSupported] = useState<boolean>(false);
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    const stopAll = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraState('unsupported');
        return;
      }
      setCameraState('starting');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('active');

        const win = window as unknown as {
          BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
        };
        if (typeof win.BarcodeDetector === 'function') {
          setDetectorSupported(true);
          const detector = new win.BarcodeDetector({
            formats: ['code_128', 'ean_13', 'ean_8', 'code_39', 'upc_a', 'qr_code'],
          });
          let lastTick = 0;
          const scanLoop = (ts: number) => {
            if (cancelled) return;
            if (ts - lastTick > 220 && videoRef.current && videoRef.current.readyState >= 2) {
              lastTick = ts;
              detector
                .detect(videoRef.current)
                .then((codes) => {
                  const found = codes.find((c) => c.rawValue && c.rawValue.trim());
                  if (found?.rawValue && !cancelled) {
                    stopAll();
                    onDetected(found.rawValue.trim());
                  }
                })
                .catch(() => {
                  /* continue scanning */
                });
            }
            rafRef.current = requestAnimationFrame(scanLoop);
          };
          rafRef.current = requestAnimationFrame(scanLoop);
        } else {
          setDetectorSupported(false);
        }
      } catch {
        if (!cancelled) setCameraState('denied');
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopAll();
    };
  }, [open, onDetected]);

  if (!open) return null;

  const submitManual = () => {
    const clean = manualCode.trim();
    if (!clean) return;
    setManualCode('');
    onDetected(clean);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="a-card w-full max-w-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-2"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            <ScanBarcode className="w-4 h-4" style={{ color: 'var(--a-palm)' }} />
            <span>ماسح الباركود بالكاميرا (منتجات + فواتير)</span>
          </div>
          <button type="button" className="a-icon-btn" onClick={onClose} aria-label="إغلاق">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Camera viewport */}
          <div className="relative rounded-xl overflow-hidden bg-black aspect-[16/10] flex items-center justify-center">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`w-full h-full object-cover ${cameraState === 'active' ? 'block' : 'hidden'}`}
            />

            {cameraState === 'active' && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="w-[74%] h-[42%] rounded-xl border-2 border-[#E5C170] shadow-[0_0_0_9999px_rgba(0,0,0,0.38)] flex items-center justify-center">
                  <div className="w-[90%] h-[2px] bg-[#E5C170]/90" />
                </div>
              </div>
            )}

            {cameraState !== 'active' && (
              <div className="text-center text-white/80 px-6 space-y-2">
                {cameraState === 'starting' ? (
                  <>
                    <Camera className="w-8 h-8 mx-auto opacity-80" />
                    <p className="text-sm">جاري تفعيل الكاميرا الخلفية...</p>
                  </>
                ) : (
                  <>
                    <CameraOff className="w-8 h-8 mx-auto opacity-70" />
                    <p className="text-sm font-medium">
                      {cameraState === 'denied'
                        ? 'لم يتم منح إذن الكاميرا — يمكنك المسح بقارئ USB أو إدخال الرمز أدناه'
                        : 'الكاميرا غير متاحة في هذا المتصفح — استخدم الإدخال السريع أو قارئ USB'}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {cameraState === 'active' && !detectorSupported && (
            <p className="text-xs text-center" style={{ color: 'var(--a-text-muted)' }}>
              الكاميرا نشطة — في حال عدم دعم المسح التلقائي بمتصفحك، وجّه قارئ USB أو اكتب رمز الباركود أدناه.
            </p>
          )}

          {/* Direct USB-HID / Manual Barcode Input */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
              <input
                autoFocus
                dir="ltr"
                className="a-input ps-9 font-mono text-sm"
                placeholder="PC-INC-80 أو رقم فاتورة POS-..."
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submitManual();
                  }
                }}
              />
            </div>
            <button type="button" className="a-btn a-btn-palm" onClick={submitManual}>
              بحث / إضافة
            </button>
          </div>

          {/* Quick tap SKUs for testing / fast counter entry */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium" style={{ color: 'var(--a-text-muted)' }}>
              رموز باركود سريعة للمنتجات الأكثر مبيعاً:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickSkus.slice(0, 6).map((item) => (
                <button
                  key={item.sku}
                  type="button"
                  onClick={() => onDetected(item.sku)}
                  className="a-btn a-btn-ghost a-btn-sm font-mono text-[11px]"
                  style={{ border: '1px solid var(--a-border)' }}
                  title={item.name}
                >
                  {item.sku}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
