import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ExternalLink,
  Eye,
  EyeOff,
  LayoutTemplate,
  Loader2,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONTENT,
  HOME_SECTIONS,
  useSaveSiteContent,
  useSiteContent,
  type Bilingual,
  type SiteContent,
} from '@/lib/siteContent';
import {
  HERO_LAYOUTS,
  patchSiteTemplate,
  resetSiteTemplate,
  STORE_SKINS,
  useSiteTemplate,
  type CardStyle,
  type DensityStyle,
  type FontScaleStyle,
  type HeaderStyle,
  type RadiusStyle,
} from '@/lib/siteTemplate';

const card = { borderColor: 'var(--a-border)', background: 'var(--a-surface)' };
const field = 'w-full rounded-lg border px-3 py-2 text-sm outline-none';
const label = (id: string) => HOME_SECTIONS.find((s) => s.id === id)?.label ?? id;

function BiInput({ value, onChange, title }: { value: Bilingual; onChange: (v: Bilingual) => void; title?: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-xs">{title ? `${title} — عربي` : 'عربي'}
        <input value={value.ar} onChange={(e) => onChange({ ...value, ar: e.target.value })} className={field} style={card} />
      </label>
      <label className="text-xs">{title ? `${title} — English` : 'English'}
        <input dir="ltr" value={value.en} onChange={(e) => onChange({ ...value, en: e.target.value })} className={field} style={card} />
      </label>
    </div>
  );
}

function AdminSegmented<T extends string>({
  title,
  value,
  options,
  onChange,
}: {
  title: string;
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-semibold" style={{ color: 'var(--a-text-muted)' }}>
        {title}
      </p>
      <div
        className="grid gap-1.5"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className="rounded-lg border px-2.5 py-2 text-xs font-semibold transition"
              style={
                active
                  ? {
                      borderColor: 'var(--a-palm)',
                      background: 'var(--a-palm)',
                      color: 'var(--a-surface)',
                    }
                  : {
                      borderColor: 'var(--a-border)',
                      background: 'var(--a-surface)',
                      color: 'var(--a-text)',
                    }
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminWebsite() {
  const live = useSiteContent();
  const save = useSaveSiteContent();
  const tpl = useSiteTemplate();
  const [c, setC] = useState<SiteContent>(live);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (!dirty) setC(live); }, [live, dirty]);

  const update = (fn: (draft: SiteContent) => SiteContent) => { setC((prev) => fn(structuredClone(prev))); setDirty(true); };

  const move = (i: number, dir: -1 | 1) => update((d) => {
    const j = i + dir;
    if (j < 1 || j >= d.home.order.length) return d; // index 0 = hero, pinned
    [d.home.order[i], d.home.order[j]] = [d.home.order[j], d.home.order[i]];
    return d;
  });

  const onSave = async () => {
    setSaving(true);
    try {
      await save(c);
      setDirty(false);
      toast.success('تم حفظ التعديلات ونشرها على الموقع');
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const applyTemplatePatch = (partial: Parameters<typeof patchSiteTemplate>[0], msg?: string) => {
    patchSiteTemplate(partial);
    if (msg) toast.success(msg);
  };

  return (
    <div className="space-y-5">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">المحتوى · القالب والموقع</p>
          <h1>استوديو قالب الموقع والمحتوى</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>
            خصّص ثيم المتجر، تخطيط الواجهة، نمط الهيدر والبطاقات، وترتيب الأقسام وشريط العروض بشكل فوري.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer" className="a-btn"><ExternalLink className="w-4 h-4" /> معاينة المتجر</a>
          <button
            type="button"
            className="a-btn"
            onClick={() => {
              resetSiteTemplate();
              toast.success('تمت استعادة إعدادات القالب الافتراضية');
            }}
          >
            <RotateCcw className="w-4 h-4" /> افتراضي القالب
          </button>
          <button
            type="button"
            className="a-btn"
            onClick={() => { setC(structuredClone(DEFAULT_SITE_CONTENT)); setDirty(true); }}
          >
            <RotateCcw className="w-4 h-4" /> افتراضي المحتوى
          </button>
          <button type="button" className="a-btn a-btn-palm" disabled={!dirty || saving} onClick={onSave}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ المحتوى
          </button>
        </div>
      </header>

      {/* Modern Template & Visual Theme Studio */}
      <section className="rounded-xl border p-4 sm:p-5 space-y-5" style={card}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-9 w-9 place-items-center rounded-lg border"
              style={{ borderColor: 'var(--a-border)', color: 'var(--a-palm)' }}
            >
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-semibold">خيارات القالب المتطورة والهوية البصرية</h2>
              <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                تُطبَّق التعديلات فورياً على المتجر مع إمكانية التبديل السريع بين الثيمات وتخطيطات الواجهة.
              </p>
            </div>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold"
            style={{ borderColor: 'var(--a-border)', color: 'var(--a-palm)' }}
          >
            <Sparkles className="h-3.5 w-3.5" /> حفظ تلقائي فوري
          </span>
        </div>

        {/* 1. Four Luxury Theme Skins */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold" style={{ color: 'var(--a-text-muted)' }}>
            1. الثيمات اللونية الفاخرة (يشمل الوضع الليلي)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STORE_SKINS.map((skin) => {
              const active = tpl.skin === skin.id;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => applyTemplatePatch({ skin: skin.id }, `تم تفعيل ثيم: ${skin.nameAr}`)}
                  className="flex flex-col gap-2 rounded-xl border p-3.5 text-start transition"
                  style={{
                    borderColor: active ? 'var(--a-palm)' : 'var(--a-border)',
                    boxShadow: active ? '0 0 0 2px color-mix(in srgb, var(--a-palm) 22%, transparent)' : 'none',
                    background: 'var(--a-surface)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {skin.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="h-4 w-4 rounded-full border"
                          style={{ backgroundColor: hex, borderColor: 'var(--a-border)' }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {skin.isDark && <Moon className="h-3.5 w-3.5" style={{ color: 'var(--a-gold)' }} />}
                      {active && (
                        <span
                          className="grid h-5 w-5 place-items-center rounded-full"
                          style={{ background: 'var(--a-palm)', color: 'var(--a-surface)' }}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-bold">{skin.nameAr}</p>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--a-text-muted)' }}>
                      {skin.descAr}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Three Hero Layouts */}
        <div className="space-y-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--a-text-muted)' }}>
            <LayoutTemplate className="h-3.5 w-3.5" /> 2. تخطيط الواجهة الرئيسية (Hero Layout)
          </p>
          <div className="grid gap-3 md:grid-cols-3">
            {HERO_LAYOUTS.map((layout) => {
              const active = tpl.heroLayout === layout.id;
              return (
                <button
                  key={layout.id}
                  type="button"
                  onClick={() => applyTemplatePatch({ heroLayout: layout.id }, `تم تغيير الواجهة إلى: ${layout.nameAr}`)}
                  className="flex items-start justify-between gap-3 rounded-xl border p-3.5 text-start transition"
                  style={{
                    borderColor: active ? 'var(--a-palm)' : 'var(--a-border)',
                    boxShadow: active ? '0 0 0 2px color-mix(in srgb, var(--a-palm) 22%, transparent)' : 'none',
                    background: 'var(--a-surface)',
                  }}
                >
                  <div>
                    <p className="text-sm font-bold">{layout.nameAr}</p>
                    <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--a-text-muted)' }}>
                      {layout.descAr}
                    </p>
                  </div>
                  {active && (
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-full"
                      style={{ background: 'var(--a-palm)', color: 'var(--a-surface)' }}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Architecture & Geometry Controls */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <AdminSegmented<HeaderStyle>
            title="نمط الهيدر العلوي"
            value={tpl.headerStyle}
            options={[
              { id: 'glass', label: 'زجاجي' },
              { id: 'floating', label: 'عائم حديث' },
              { id: 'solid', label: 'صلب فاخر' },
            ]}
            onChange={(headerStyle) => applyTemplatePatch({ headerStyle })}
          />
          <AdminSegmented<RadiusStyle>
            title="هندسة وانحناء الحواف"
            value={tpl.radiusStyle}
            options={[
              { id: 'architectural', label: 'معماري حاد' },
              { id: 'modern', label: 'عصري متوازن' },
              { id: 'soft', label: 'ناعم مستدير' },
            ]}
            onChange={(radiusStyle) => applyTemplatePatch({ radiusStyle })}
          />
          <AdminSegmented<CardStyle>
            title="نمط بطاقات المنتجات"
            value={tpl.cardStyle}
            options={[
              { id: 'elevated', label: 'بارز بظل' },
              { id: 'bordered', label: 'إطار ذهبي' },
              { id: 'minimal', label: 'هادئ نظيف' },
            ]}
            onChange={(cardStyle) => applyTemplatePatch({ cardStyle })}
          />
          <AdminSegmented<DensityStyle>
            title="كثافة المسافات والتباعد"
            value={tpl.density}
            options={[
              { id: 'comfortable', label: 'مريح فسيح' },
              { id: 'compact', label: 'مدمج سريع' },
            ]}
            onChange={(density) => applyTemplatePatch({ density })}
          />
          <AdminSegmented<FontScaleStyle>
            title="مقياس الخط والقراءة"
            value={tpl.fontScale}
            options={[
              { id: 'normal', label: 'قياسي' },
              { id: 'large', label: 'مريح كبير' },
            ]}
            onChange={(fontScale) => applyTemplatePatch({ fontScale })}
          />
        </div>

        {/* 4. Interactive Storefront Modules */}
        <div className="space-y-2.5 border-t pt-4" style={{ borderColor: 'var(--a-border)' }}>
          <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--a-text-muted)' }}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> 3. الوحدات التفاعلية الذكية في المتجر
          </p>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                key: 'showQuickCategoryBar' as const,
                title: 'شريط التنقل السريع للفئات',
                desc: 'أزرار قفز مباشرة لخطوط المنتجات والباقات والحاسبة',
              },
              {
                key: 'showTrustStrip' as const,
                title: 'شريط مؤشرات الثقة والجودة',
                desc: 'يعرض نسب الرماد والشهادات والتوصيل السريع',
              },
              {
                key: 'showQuickView' as const,
                title: 'المعاينة السريعة للمنتجات',
                desc: 'نافذة شراء سريعة مباشرة من بطاقة المنتج',
              },
              {
                key: 'enableScrollProgress' as const,
                title: 'شريط تقدم التصفح العلوي',
                desc: 'خط ذهبي رفيع يوضح موضع التصفح في الصفحة',
              },
              {
                key: 'showQuickCustomizer' as const,
                title: 'زر تخصيص المظهر للزوار',
                desc: 'لوحة تخصيص جانبية عائمة في واجهة المتجر',
              },
            ].map((item) => {
              const checked = tpl[item.key];
              return (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3 transition"
                  style={{ borderColor: checked ? 'var(--a-palm)' : 'var(--a-border)' }}
                >
                  <div>
                    <p className="text-xs font-bold">{item.title}</p>
                    <p className="mt-0.5 text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                      {item.desc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => applyTemplatePatch({ [item.key]: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--a-palm)]"
                  />
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* Home sections */}
      <section className="rounded-xl border p-4 space-y-2" style={card}>
        <h2 className="font-semibold">أقسام الصفحة الرئيسية</h2>
        <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>رتّب الأقسام بالأسهم، وأخفِ ما لا تريده بزر العين. الواجهة الرئيسية ثابتة في الأعلى.</p>
        <ol className="divide-y" style={{ borderColor: 'var(--a-border)' }}>
          {c.home.order.map((id, i) => {
            const hidden = c.home.hidden.includes(id);
            const locked = id === 'hero';
            return (
              <li key={id} className="flex items-center gap-3 py-2" style={{ opacity: hidden ? 0.5 : 1 }}>
                <span className="w-6 text-center text-xs opacity-60">{i + 1}</span>
                <span className="flex-1 text-sm">{label(id)}{hidden && ' — مخفي'}</span>
                {!locked && (
                  <>
                    <button type="button" className="a-btn" aria-label="أعلى" disabled={i <= 1} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                    <button type="button" className="a-btn" aria-label="أسفل" disabled={i === c.home.order.length - 1} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                    <button
                      type="button"
                      className="a-btn"
                      aria-label={hidden ? 'إظهار' : 'إخفاء'}
                      onClick={() => update((d) => { d.home.hidden = hidden ? d.home.hidden.filter((x) => x !== id) : [...d.home.hidden, id]; return d; })}
                    >
                      {hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {/* Promo bar */}
      <section className="rounded-xl border p-4 space-y-3" style={card}>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">شريط العروض أعلى الموقع</h2>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={c.promo.enabled} onChange={(e) => update((d) => { d.promo.enabled = e.target.checked; return d; })} /> مفعّل
          </label>
        </div>
        {c.promo.items.map((it, i) => (
          <div key={i} className="flex items-end gap-2">
            <div className="flex-1"><BiInput value={it} title={`رسالة ${i + 1}`} onChange={(v) => update((d) => { d.promo.items[i] = v; return d; })} /></div>
            <button type="button" className="a-btn" aria-label="حذف" disabled={c.promo.items.length <= 1} onClick={() => update((d) => { d.promo.items.splice(i, 1); return d; })}><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {c.promo.items.length < 5 && (
          <button type="button" className="a-btn" onClick={() => update((d) => { d.promo.items.push({ ar: '', en: '' }); return d; })}><Plus className="w-4 h-4" /> رسالة</button>
        )}
        <BiInput value={c.promo.cta} title="نص الزر" onChange={(v) => update((d) => { d.promo.cta = { ...d.promo.cta, ...v }; return d; })} />
        <label className="block text-xs">رابط الزر (مثال: /quote أو /products)
          <input dir="ltr" value={c.promo.cta.href} onChange={(e) => update((d) => { d.promo.cta.href = e.target.value.startsWith('/') ? e.target.value : `/${e.target.value}`; return d; })} className={field} style={card} />
        </label>
      </section>
    </div>
  );
}

