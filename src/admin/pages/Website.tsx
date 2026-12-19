import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Plus, RotateCcw, Save, Trash2, ExternalLink } from 'lucide-react';
import { DEFAULT_SITE_CONTENT, HOME_SECTIONS, useSaveSiteContent, useSiteContent, type Bilingual, type SiteContent } from '@/lib/siteContent';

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

export default function AdminWebsite() {
  const live = useSiteContent();
  const save = useSaveSiteContent();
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

  return (
    <div className="space-y-5">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">المحتوى · الموقع</p>
          <h1>محرر الموقع</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>
            تحكّم بأقسام الصفحة الرئيسية (الترتيب والإظهار) وشريط العروض ونصوص المتجر. التعديلات تظهر للزوار فور الحفظ.
          </p>
        </div>
        <div className="flex gap-2">
          <a href="/" target="_blank" rel="noopener noreferrer" className="a-btn"><ExternalLink className="w-4 h-4" /> معاينة</a>
          <button className="a-btn" onClick={() => { setC(structuredClone(DEFAULT_SITE_CONTENT)); setDirty(true); }}><RotateCcw className="w-4 h-4" /> الافتراضي</button>
          <button className="a-btn a-btn-palm" disabled={!dirty || saving} onClick={onSave}>
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} حفظ ونشر
          </button>
        </div>
      </header>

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
                    <button className="a-btn" aria-label="أعلى" disabled={i <= 1} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                    <button className="a-btn" aria-label="أسفل" disabled={i === c.home.order.length - 1} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                    <button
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
            <button className="a-btn" aria-label="حذف" disabled={c.promo.items.length <= 1} onClick={() => update((d) => { d.promo.items.splice(i, 1); return d; })}><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
        {c.promo.items.length < 5 && (
          <button className="a-btn" onClick={() => update((d) => { d.promo.items.push({ ar: '', en: '' }); return d; })}><Plus className="w-4 h-4" /> رسالة</button>
        )}
        <BiInput value={c.promo.cta} title="نص الزر" onChange={(v) => update((d) => { d.promo.cta = { ...d.promo.cta, ...v }; return d; })} />
        <label className="block text-xs">رابط الزر (مثال: /quote أو /products)
          <input dir="ltr" value={c.promo.cta.href} onChange={(e) => update((d) => { d.promo.cta.href = e.target.value.startsWith('/') ? e.target.value : `/${e.target.value}`; return d; })} className={field} style={card} />
        </label>
      </section>

      {/* Trust strip */}
      <section className="rounded-xl border p-4 space-y-3" style={card}>
        <h2 className="font-semibold">شريط المزايا (4 بطاقات)</h2>
        {c.trust.map((t, i) => (
          <div key={i} className="space-y-2 border-t pt-3 first:border-t-0 first:pt-0" style={{ borderColor: 'var(--a-border)' }}>
            <BiInput value={t.title} title={`العنوان ${i + 1}`} onChange={(v) => update((d) => { d.trust[i].title = v; return d; })} />
            <BiInput value={t.desc} title="الوصف" onChange={(v) => update((d) => { d.trust[i].desc = v; return d; })} />
          </div>
        ))}
      </section>

      {/* Shop copy */}
      <section className="rounded-xl border p-4 space-y-3" style={card}>
        <h2 className="font-semibold">قسم المتجر (الأكثر طلباً)</h2>
        <BiInput value={c.shop.eyebrow} title="العنوان الصغير" onChange={(v) => update((d) => { d.shop.eyebrow = v; return d; })} />
        <BiInput value={c.shop.title} title="العنوان" onChange={(v) => update((d) => { d.shop.title = v; return d; })} />
        <BiInput value={c.shop.note} title="ملاحظة الأسعار" onChange={(v) => update((d) => { d.shop.note = v; return d; })} />
        <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>الأسعار نفسها تُدار من «المنتجات» و«تسعير الجملة».</p>
      </section>
    </div>
  );
}
