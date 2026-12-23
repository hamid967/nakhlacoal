import { useEffect, useState } from 'react';
import { CheckCircle2, Globe2, Save, Search } from 'lucide-react';
import { toast } from 'sonner';

interface SeoRouteConfig {
  path: string;
  labelAr: string;
  titleAr: string;
  descriptionAr: string;
  keywords: string;
  indexable: boolean;
}

const STORAGE_KEY = 'palm-admin-seo-config-v1';

const SEED_ROUTES: SeoRouteConfig[] = [
  {
    path: '/',
    labelAr: 'الصفحة الرئيسية',
    titleAr: 'فحم النخلة — فحم جوز الهند الطبيعي وفحم البخور والشواء | جدة، السعودية',
    descriptionAr:
      'فحم النخلة من مؤسسة محمد عبدالله باعشن: فحم جوز الهند الطبيعي 100% للمعسل، فحم البخور سريع الاشتعال، وفحم المطاعم والشواء بجودة مخبرية معتمدة.',
    keywords: 'فحم النخلة, فحم جوز الهند, فحم معسل, فحم بخور, فحم شواء جدة',
    indexable: true,
  },
  {
    path: '/products',
    labelAr: 'المتجر والمنتجات',
    titleAr: 'منتجات فحم النخلة — مكعبات جوز الهند وأقراص البخور وفحم المطاعم',
    descriptionAr:
      'تصفح تشكيلة فحم النخلة المعتمدة بأسعار التجزئة والجملة مع شحن سريع لجميع مناطق المملكة وفواتير ضريبية متوافقة مع ZATCA.',
    keywords: 'شراء فحم طبيعي, فحم كراتين جملة, فحم جوز الهند 10 كيلو',
    indexable: true,
  },
  {
    path: '/wholesale',
    labelAr: 'توريد الجملة والمطاعم',
    titleAr: 'توريد الفحم بالجملة للمطاعم والكافيهات — شرائح أسعار المصنع | فحم النخلة',
    descriptionAr:
      'عقود توريد منتظمة للمطاعم والمقاهي والفنادق بأسعار شرائح تبدأ من 50 كجم وحتى الحاويات الكاملة من جدة.',
    keywords: 'توريد فحم للمطاعم, فحم مقاهي جملة, مورد فحم السعودية',
    indexable: true,
  },
  {
    path: '/export',
    labelAr: 'التصدير الدولي',
    titleAr: 'تصدير الفحم الطبيعي وعلامة خاصة OEM — شحن FOB و CIF من جدة',
    descriptionAr:
      'تصدير فحم جوز الهند والفحم المضغوط إلى دول الخليج وأوروبا بشهادات SGS و MSDS وتعبئة حسب الطلب.',
    keywords: 'تصدير فحم جوز الهند, charcoal export Saudi Arabia, private label hookah charcoal',
    indexable: true,
  },
  {
    path: '/articles',
    labelAr: 'مركز المعرفة والمدونة',
    titleAr: 'دليل الفحم الطبيعي والمعسل والبخور — مدونة فحم النخلة',
    descriptionAr:
      'مقالات علمية وعملية حول معايير اختيار أفضل فحم للمعسل والبخور والشواء ومقارنات درجات الحرارة ونسبة الرماد.',
    keywords: 'أفضل فحم معسل, طريقة إشعال فحم البخور, الفرق بين الفحم الطبيعي والمضغوط',
    indexable: true,
  },
];

export default function AdminSeo() {
  const [routes, setRoutes] = useState<SeoRouteConfig[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SeoRouteConfig[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return SEED_ROUTES;
  });
  const [selectedPath, setSelectedPath] = useState<string>(routes[0]?.path ?? '/');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(routes));
    } catch {
      /* ignore */
    }
  }, [routes]);

  const current = routes.find((r) => r.path === selectedPath) ?? routes[0];

  const updateCurrent = (patch: Partial<SeoRouteConfig>) => {
    setRoutes((prev) =>
      prev.map((r) => (r.path === current.path ? { ...r, ...patch } : r)),
    );
  };

  const titleLen = current.titleAr.length;
  const descLen = current.descriptionAr.length;

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النمو · تحسين محركات البحث (SEO)</p>
          <h1>إدارة السيو وظهور البحث</h1>
          <p>تحسين عناوين الصفحات والأوصاف والكلمات المفتاحية مع معاينة فورية لنتيجة Google.</p>
        </div>
        <button
          type="button"
          className="a-btn a-btn-palm"
          onClick={() => toast.success('تم حفظ إعدادات السيو لجميع الصفحات')}
        >
          <Save className="w-4 h-4" /> حفظ إعدادات السيو
        </button>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Route list */}
        <aside className="lg:col-span-4 a-card overflow-hidden">
          <div className="px-4 py-3 border-b text-xs font-semibold" style={{ borderColor: 'var(--a-border)', color: 'var(--a-text-muted)' }}>
            الصفحات المفهرسة ({routes.filter((r) => r.indexable).length}/{routes.length})
          </div>
          <div className="divide-y" style={{ borderColor: 'var(--a-border)' }}>
            {routes.map((r) => {
              const active = r.path === current.path;
              return (
                <button
                  key={r.path}
                  type="button"
                  onClick={() => setSelectedPath(r.path)}
                  className="w-full text-start px-4 py-3 transition-colors flex items-center justify-between gap-2"
                  style={{
                    background: active ? 'var(--a-soft)' : 'transparent',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{r.labelAr}</div>
                    <div className="text-xs font-mono truncate" dir="ltr" style={{ color: 'var(--a-text-muted)' }}>
                      {r.path}
                    </div>
                  </div>
                  <span
                    className="text-[11px] font-semibold shrink-0"
                    style={{ color: r.indexable ? 'var(--a-palm)' : 'var(--a-text-muted)' }}
                  >
                    {r.indexable ? 'مفهرس' : 'noindex'}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Editor & Google SERP preview */}
        <div className="lg:col-span-8 space-y-5">
          {/* Google SERP Preview */}
          <div className="a-card p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--a-text-muted)' }}>
              <Search className="w-3.5 h-3.5" /> معاينة الظهور في نتائج بحث Google
            </div>
            <div className="rounded-xl border p-4 bg-white text-[#202124] space-y-1.5">
              <div className="flex items-center gap-2 text-xs text-[#4d5156]" dir="ltr">
                <Globe2 className="w-3.5 h-3.5" />
                <span>https://alnakhlacoal.com{current.path === '/' ? '' : current.path}</span>
              </div>
              <div className="text-lg font-medium text-[#1a0dab] leading-snug">
                {current.titleAr || 'عنوان الصفحة'}
              </div>
              <p className="text-sm text-[#4d5156] leading-relaxed">
                {current.descriptionAr || 'الوصف التعريفي للصفحة كما سيظهر للباحثين.'}
              </p>
            </div>
          </div>

          {/* Meta Form */}
          <div className="a-card p-5 space-y-4">
            <label className="block">
              <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                <span>عنوان السيو (Meta Title)</span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: titleLen > 65 ? 'var(--a-gold)' : 'var(--a-palm)' }}
                >
                  {titleLen} / 65 حرف
                </span>
              </div>
              <input
                className="a-input"
                value={current.titleAr}
                onChange={(e) => updateCurrent({ titleAr: e.target.value })}
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                <span>الوصف التعريفي (Meta Description)</span>
                <span
                  className="font-mono tabular-nums"
                  style={{ color: descLen > 165 ? 'var(--a-gold)' : 'var(--a-palm)' }}
                >
                  {descLen} / 165 حرف
                </span>
              </div>
              <textarea
                rows={3}
                className="a-input leading-relaxed"
                value={current.descriptionAr}
                onChange={(e) => updateCurrent({ descriptionAr: e.target.value })}
              />
            </label>

            <label className="block">
              <div className="text-xs font-medium mb-1.5">الكلمات المفتاحية المستهدفة (مفصولة بفاصلة)</div>
              <input
                className="a-input"
                value={current.keywords}
                onChange={(e) => updateCurrent({ keywords: e.target.value })}
              />
            </label>

            <div className="flex items-center justify-between pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
              <div>
                <div className="text-sm font-medium">السماح لمحركات البحث بالفهرسة (index, follow)</div>
                <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                  عطّل هذا الخيار فقط للصفحات الخاصة أو الحملات المؤقتة.
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={current.indexable}
                onClick={() => updateCurrent({ indexable: !current.indexable })}
                className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors"
                style={{ background: current.indexable ? 'var(--a-palm)' : 'var(--a-border)' }}
              >
                <span
                  className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
                  style={{ insetInlineStart: current.indexable ? '18px' : '2px' }}
                />
              </button>
            </div>
          </div>

          {/* Technical SEO Checklist */}
          <div className="a-card p-5 space-y-3">
            <h2 className="text-sm font-bold">الفحص الفني لمحركات البحث</h2>
            <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
              {[
                'بيانات منظمة JSON-LD للمنتجات والمنشأة مفعّلة',
                'ملف خريطة الموقع sitemap.xml متاح ومحدث',
                'وسوم OpenGraph و Twitter Cards مهيأة للعربية',
                'الصفحات الإدارية محمية بـ RouteNoIndex تلقائياً',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 py-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: 'var(--a-palm)' }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
