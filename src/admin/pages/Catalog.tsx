import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ExternalLink, Loader2, Pencil, Plus, Star, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import type { Tables, TablesInsert } from '@/integrations/supabase/types';

type Product = Tables<'products'>;
const card = { borderColor: 'var(--a-border)', background: 'var(--a-surface)' };
const field = 'w-full rounded-lg border px-3 py-2 text-sm outline-none';

const empty: Partial<Product> = {
  slug: '', name_ar: '', name_en: '', tagline_ar: '', tagline_en: '', story_ar: '', story_en: '',
  base_price: null, currency: 'SAR', hero_image: '', is_active: true, is_featured: false, sort_order: 0,
};

/** كتالوج المتجر — المنتجات المعروضة في صفحة /products للزوار. */
export default function AdminCatalog() {
  const [rows, setRows] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<Partial<Product> | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase.from('products').select('*').order('sort_order');
    if (error) toast.error(error.message);
    setRows(data ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const set = <K extends keyof Product>(k: K, v: Product[K]) => setForm((f) => ({ ...f, [k]: v }));

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const slug = (form.slug ?? '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
    if (!slug || !form.name_ar?.trim() || !form.name_en?.trim()) { toast.error('المعرّف والاسم بالعربي والإنجليزي مطلوبة'); return; }
    setSaving(true);
    const payload: TablesInsert<'products'> = {
      slug,
      name_ar: form.name_ar.trim(),
      name_en: form.name_en.trim(),
      tagline_ar: form.tagline_ar || null,
      tagline_en: form.tagline_en || null,
      story_ar: form.story_ar || null,
      story_en: form.story_en || null,
      base_price: form.base_price ?? null,
      currency: form.currency || 'SAR',
      hero_image: form.hero_image || null,
      is_active: !!form.is_active,
      is_featured: !!form.is_featured,
      sort_order: Number(form.sort_order) || 0,
    };
    const { error } = form.id
      ? await supabase.from('products').update(payload).eq('id', form.id)
      : await supabase.from('products').insert(payload);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success(form.id ? 'تم تحديث المنتج' : 'تمت إضافة المنتج');
    setForm(null);
    load();
  };

  const quick = async (p: Product, patch: Partial<Product>) => {
    const { error } = await supabase.from('products').update(patch).eq('id', p.id);
    if (error) return toast.error(error.message);
    setRows((r) => r.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
  };

  const remove = async (p: Product) => {
    if (!confirm(`حذف "${p.name_ar}" من الكتالوج؟ (يُفضّل الإيقاف بدل الحذف إن كان عليه طلبات)`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) return toast.error(error.message);
    setRows((r) => r.filter((x) => x.id !== p.id));
    toast.success('تم الحذف');
  };

  return (
    <div className="space-y-5">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">الكتالوج</p>
          <h1>كتالوج المتجر</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>المنتجات الظاهرة في صفحة المنتجات: الأسماء، الأسعار، الصور، الإظهار والتمييز.</p>
        </div>
        <button className="a-btn a-btn-palm" onClick={() => setForm({ ...empty, sort_order: rows.length + 1 })}><Plus className="w-4 h-4" /> منتج جديد</button>
      </header>

      <div className="rounded-xl border overflow-x-auto" style={card}>
        {loading ? (
          <div className="p-10 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>لا توجد منتجات في الكتالوج بعد</div>
        ) : (
          <table className="w-full text-sm">
            <thead style={{ background: 'var(--a-surface-2)' }}>
              <tr className="text-right">
                <th className="px-3 py-2 font-medium">#</th>
                <th className="px-3 py-2 font-medium">المنتج</th>
                <th className="px-3 py-2 font-medium">السعر</th>
                <th className="px-3 py-2 font-medium">مميّز</th>
                <th className="px-3 py-2 font-medium">ظاهر</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t" style={{ borderColor: 'var(--a-border)' }}>
                  <td className="px-3 py-2 text-xs opacity-70">{p.sort_order}</td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      {p.hero_image ? <img src={p.hero_image} alt="" className="h-10 w-10 rounded object-cover" /> : <div className="h-10 w-10 rounded" style={{ background: 'var(--a-surface-2)' }} />}
                      <div><div className="font-medium">{p.name_ar}</div><div className="text-xs opacity-70" dir="ltr">{p.slug}</div></div>
                    </div>
                  </td>
                  <td className="px-3 py-2">{p.base_price != null ? `${p.base_price} ${p.currency}` : '—'}</td>
                  <td className="px-3 py-2">
                    <button className="a-btn" aria-label="مميّز" onClick={() => quick(p, { is_featured: !p.is_featured })}>
                      <Star className="w-4 h-4" style={{ fill: p.is_featured ? 'currentColor' : 'none' }} />
                    </button>
                  </td>
                  <td className="px-3 py-2"><input type="checkbox" checked={p.is_active} onChange={() => quick(p, { is_active: !p.is_active })} aria-label="ظاهر للزوار" /></td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <a className="a-btn" href={`/products/${p.slug}`} target="_blank" rel="noopener noreferrer" aria-label="معاينة"><ExternalLink className="w-4 h-4" /></a>
                      <button className="a-btn" aria-label="تعديل" onClick={() => setForm(p)}><Pencil className="w-4 h-4" /></button>
                      <button className="a-btn" aria-label="حذف" onClick={() => remove(p)}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" role="dialog" aria-modal="true">
          <form onSubmit={onSave} className="max-h-[90vh] w-full max-w-2xl space-y-3 overflow-y-auto rounded-xl border p-5" style={card}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{form.id ? 'تعديل منتج' : 'منتج جديد'}</h2>
              <button type="button" className="a-btn" onClick={() => setForm(null)} aria-label="إغلاق"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs">المعرّف في الرابط (إنجليزي)
                <input dir="ltr" required value={form.slug ?? ''} onChange={(e) => set('slug', e.target.value)} className={field} style={card} placeholder="hookah-premium" />
              </label>
              <label className="text-xs">الترتيب
                <input type="number" value={form.sort_order ?? 0} onChange={(e) => set('sort_order', Number(e.target.value))} className={field} style={card} />
              </label>
              <label className="text-xs">الاسم — عربي
                <input required value={form.name_ar ?? ''} onChange={(e) => set('name_ar', e.target.value)} className={field} style={card} />
              </label>
              <label className="text-xs">Name — English
                <input dir="ltr" required value={form.name_en ?? ''} onChange={(e) => set('name_en', e.target.value)} className={field} style={card} />
              </label>
              <label className="text-xs">وصف قصير — عربي
                <input value={form.tagline_ar ?? ''} onChange={(e) => set('tagline_ar', e.target.value)} className={field} style={card} />
              </label>
              <label className="text-xs">Tagline — English
                <input dir="ltr" value={form.tagline_en ?? ''} onChange={(e) => set('tagline_en', e.target.value)} className={field} style={card} />
              </label>
              <label className="text-xs">السعر الأساسي
                <input type="number" min={0} step="0.01" value={form.base_price ?? ''} onChange={(e) => set('base_price', e.target.value === '' ? null : Number(e.target.value))} className={field} style={card} />
              </label>
              <label className="text-xs">العملة
                <input dir="ltr" value={form.currency ?? 'SAR'} onChange={(e) => set('currency', e.target.value.toUpperCase())} className={field} style={card} />
              </label>
            </div>
            <label className="block text-xs">رابط الصورة الرئيسية
              <input dir="ltr" value={form.hero_image ?? ''} onChange={(e) => set('hero_image', e.target.value)} className={field} style={card} placeholder="https://… أو /images/…" />
            </label>
            <label className="block text-xs">الوصف التفصيلي — عربي
              <textarea rows={3} value={form.story_ar ?? ''} onChange={(e) => set('story_ar', e.target.value)} className={field} style={card} />
            </label>
            <label className="block text-xs">Story — English
              <textarea dir="ltr" rows={3} value={form.story_en ?? ''} onChange={(e) => set('story_en', e.target.value)} className={field} style={card} />
            </label>
            <div className="flex gap-6 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> ظاهر للزوار</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={!!form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> منتج مميّز</label>
            </div>
            <button disabled={saving} className="a-btn a-btn-palm w-full justify-center">{saving && <Loader2 className="w-4 h-4 animate-spin" />} حفظ</button>
          </form>
        </div>
      )}
    </div>
  );
}
