import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import { Copy, Image as ImageIcon, Search, Trash2, Upload, X, ZoomIn } from 'lucide-react';
import { toast } from 'sonner';
import { products } from '@/data/products';

interface MediaAsset {
  id: string;
  name: string;
  url: string;
  category: 'products' | 'brand' | 'uploads';
  addedAt: string;
  removable?: boolean;
}

const STORAGE_KEY = 'palm-admin-media-uploads-v1';

function getBuiltinAssets(): MediaAsset[] {
  const fromProducts: MediaAsset[] = products
    .filter((p) => Boolean(p.image))
    .map((p) => ({
      id: `prod-${p.slug}`,
      name: p.nameAr || p.slug,
      url: p.image,
      category: 'products' as const,
      addedAt: 'أصل رسمي',
      removable: false,
    }));

  const brandAssets: MediaAsset[] = [
    {
      id: 'brand-logo-main',
      name: 'شعار فحم النخلة الرسمي',
      url: '/palm-logo.png',
      category: 'brand',
      addedAt: 'هوية العلامة',
      removable: false,
    },
  ];

  return [...brandAssets, ...fromProducts];
}

export default function AdminMedia() {
  const [uploads, setUploads] = useState<MediaAsset[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as MediaAsset[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      /* ignore */
    }
    return [];
  });
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<'all' | MediaAsset['category']>('all');
  const [lightbox, setLightbox] = useState<MediaAsset | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(uploads));
    } catch {
      /* ignore quota */
    }
  }, [uploads]);

  const allAssets = useMemo(() => [...uploads, ...getBuiltinAssets()], [uploads]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return allAssets.filter((a) => {
      if (cat !== 'all' && a.category !== cat) return false;
      if (!query) return true;
      return a.name.toLowerCase().includes(query) || a.url.toLowerCase().includes(query);
    });
  }, [allAssets, q, cat]);

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    files.forEach((file) => {
      if (file.size > 2_000_000) {
        toast.error(`الملف ${file.name} أكبر من 2 ميجابايت`);
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const item: MediaAsset = {
            id: `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: file.name,
            url: reader.result,
            category: 'uploads',
            addedAt: new Date().toISOString().slice(0, 10),
            removable: true,
          };
          setUploads((prev) => [item, ...prev]);
          toast.success(`تم رفع "${file.name}" إلى مكتبة الوسائط`);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('تم نسخ رابط الصورة');
    } catch {
      toast.error('تعذر نسخ الرابط');
    }
  };

  const removeUpload = (id: string) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
    toast.success('تم حذف الملف من المكتبة');
  };

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النمو · مكتبة الوسائط</p>
          <h1>مكتبة الوسائط والصور</h1>
          <p>إدارة صور المنتجات والهوية البصرية مع الرفع المباشر ونسخ الروابط والمعاينة المكبرة.</p>
        </div>
        <label className="a-btn a-btn-palm cursor-pointer">
          <Upload className="w-4 h-4" /> رفع صور جديدة
          <input
            type="file"
            multiple
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={handleUpload}
          />
        </label>
      </header>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
          <input
            className="a-input ps-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث باسم الصورة..."
          />
        </div>
        <div className="a-segmented">
          {(
            [
              { id: 'all', label: `الكل (${allAssets.length})` },
              { id: 'products', label: 'المنتجات' },
              { id: 'brand', label: 'الشعار والهوية' },
              { id: 'uploads', label: `المرفوعة (${uploads.length})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={cat === f.id}
              onClick={() => setCat(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="a-card p-12 text-center space-y-2">
          <ImageIcon className="w-8 h-8 mx-auto opacity-40" />
          <p className="text-sm" style={{ color: 'var(--a-text-muted)' }}>
            لا توجد وسائط مطابقة للفلتر الحالي.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((asset) => (
            <div key={asset.id} className="a-card overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() => setLightbox(asset)}
                className="relative aspect-square bg-black/5 overflow-hidden group cursor-zoom-in"
              >
                <img
                  src={asset.url}
                  alt={asset.name}
                  className="w-full h-full object-contain p-3 transition-transform duration-200 group-hover:scale-105"
                />
                <span className="absolute bottom-2 end-2 p-1.5 rounded-lg bg-black/60 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <ZoomIn className="w-3.5 h-3.5" />
                </span>
              </button>
              <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-semibold truncate" title={asset.name}>
                    {asset.name}
                  </div>
                  <div className="text-[11px] mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                    {asset.addedAt}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void copyUrl(asset.url)}
                    className="a-btn a-btn-ghost a-btn-sm flex-1 justify-center"
                  >
                    <Copy className="w-3 h-3" /> نسخ
                  </button>
                  {asset.removable && (
                    <button
                      type="button"
                      onClick={() => removeUpload(asset.id)}
                      className="a-btn a-btn-ghost a-btn-sm"
                      style={{ color: 'var(--a-ember)' }}
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="a-card max-w-2xl w-full p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="font-semibold text-sm truncate">{lightbox.name}</div>
              <button type="button" className="a-icon-btn" onClick={() => setLightbox(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl bg-black/5 p-4 flex items-center justify-center max-h-[70vh] overflow-hidden">
              <img
                src={lightbox.url}
                alt={lightbox.name}
                className="max-h-[62vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
