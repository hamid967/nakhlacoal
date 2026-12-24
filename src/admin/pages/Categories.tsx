import { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { toast } from 'sonner';
import { useAdminModuleState } from '@/admin/hooks/useAdminModuleState';
import { AdminSyncBanner } from '@/admin/components/AdminSyncBanner';

interface AdminCategory {
  id: string;
  nameAr: string;
  nameEn: string;
  slug: string;
  descriptionAr: string;
  sortOrder: number;
  active: boolean;
  productCount: number;
}

const EMPTY_FORM = {
  nameAr: '',
  nameEn: '',
  slug: '',
  descriptionAr: '',
  sortOrder: 1,
  active: true,
};

export default function AdminCategories() {
  const {
    rows,
    version,
    updatedAt,
    loading,
    saving,
    error,
    conflict,
    isConfigured,
    reload,
    persist,
  } = useAdminModuleState<AdminCategory>('categories');
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return [...rows]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .filter((r) => {
        if (statusFilter === 'active' && !r.active) return false;
        if (statusFilter === 'inactive' && r.active) return false;
        if (!query) return true;
        return (
          r.nameAr.toLowerCase().includes(query) ||
          r.nameEn.toLowerCase().includes(query) ||
          r.slug.toLowerCase().includes(query)
        );
      });
  }, [rows, q, statusFilter]);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, sortOrder: rows.length + 1 });
    setModalOpen(true);
  };

  const openEdit = (cat: AdminCategory) => {
    setEditingId(cat.id);
    setForm({
      nameAr: cat.nameAr,
      nameEn: cat.nameEn,
      slug: cat.slug,
      descriptionAr: cat.descriptionAr,
      sortOrder: cat.sortOrder,
      active: cat.active,
    });
    setModalOpen(true);
  };

  const saveCategory = async () => {
    if (!form.nameAr.trim()) {
      toast.error('أدخل اسم التصنيف بالعربية');
      return;
    }
    const cleanSlug =
      form.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-') ||
      form.nameEn.trim().toLowerCase().replace(/\s+/g, '-') ||
      `cat-${Date.now()}`;

    const next = editingId
      ? rows.map((item) =>
          item.id === editingId ? { ...item, ...form, slug: cleanSlug } : item,
        )
      : [
          ...rows,
          {
            id: `cat-${Date.now()}`,
            ...form,
            slug: cleanSlug,
            productCount: 0,
          },
        ];

    const ok = await persist(
      next,
      editingId ? 'تم تحديث التصنيف وحفظه' : 'تمت إضافة التصنيف الجديد وحفظه',
    );
    if (ok) setModalOpen(false);
  };

  const toggleActive = (id: string) => {
    const next = rows.map((r) => (r.id === id ? { ...r, active: !r.active } : r));
    void persist(next, 'تم تحديث حالة الظهور');
  };

  const remove = (cat: AdminCategory) => {
    const next = rows.filter((r) => r.id !== cat.id);
    void persist(next, `تم حذف التصنيف "${cat.nameAr}"`);
  };

  const activeCount = rows.filter((r) => r.active).length;
  const totalProducts = rows.reduce((s, r) => s + r.productCount, 0);

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">الكتالوج · التصنيفات</p>
          <h1>تصنيفات المنتجات</h1>
          <p>تنظيم أقسام المتجر وترتيب ظهورها في المتجر الإلكتروني ونقطة البيع.</p>
        </div>
        <button type="button" className="a-btn a-btn-palm" onClick={openAdd}>
          <Plus className="w-4 h-4" /> تصنيف جديد
        </button>
      </header>

      <AdminSyncBanner
        isConfigured={isConfigured}
        loading={loading}
        saving={saving}
        error={error}
        conflict={conflict}
        version={version}
        updatedAt={updatedAt}
        onReload={() => void reload()}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>إجمالي التصنيفات</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{rows.length}</div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>تصنيفات نشطة في المتجر</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1" style={{ color: 'var(--a-palm)' }}>
            {activeCount}
          </div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>الأصناف المصنّفة</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{totalProducts}</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث باسم التصنيف أو المعرّف..."
            className="a-input ps-9"
          />
        </div>
        <div className="a-segmented">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'active', label: 'نشط' },
              { id: 'inactive', label: 'مخفي' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={statusFilter === f.id}
              onClick={() => setStatusFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="a-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="a-table w-full text-sm">
            <thead>
              <tr>
                <th className="text-center w-14">الترتيب</th>
                <th className="text-start">التصنيف</th>
                <th className="text-start">المعرّف (Slug)</th>
                <th className="text-center">الأصناف</th>
                <th className="text-center">الحالة</th>
                <th className="text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center" style={{ color: 'var(--a-text-muted)' }}>
                    لا توجد تصنيفات مطابقة للبحث.
                  </td>
                </tr>
              ) : (
                filtered.map((cat) => (
                  <tr key={cat.id}>
                    <td className="text-center font-mono tabular-nums">{cat.sortOrder}</td>
                    <td>
                      <div className="font-semibold flex items-center gap-2">
                        <Tag className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--a-palm)' }} />
                        <span>{cat.nameAr}</span>
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                        {cat.nameEn} · {cat.descriptionAr}
                      </div>
                    </td>
                    <td className="font-mono text-xs" dir="ltr">
                      /{cat.slug}
                    </td>
                    <td className="text-center font-mono tabular-nums">{cat.productCount}</td>
                    <td className="text-center">
                      <button
                        type="button"
                        onClick={() => toggleActive(cat.id)}
                        className="text-xs font-semibold hover:underline"
                        style={{ color: cat.active ? 'var(--a-palm)' : 'var(--a-text-muted)' }}
                      >
                        {cat.active ? 'نشط' : 'مخفي'}
                      </button>
                    </td>
                    <td className="text-end whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(cat)}
                        className="a-btn a-btn-ghost a-btn-sm"
                        aria-label="تعديل"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(cat)}
                        className="a-btn a-btn-ghost a-btn-sm ms-1"
                        style={{ color: 'var(--a-ember)' }}
                        aria-label="حذف"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="a-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingId ? 'تعديل التصنيف' : 'إضافة تصنيف جديد'}
              </h2>
              <button type="button" className="a-icon-btn" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="block">
                <div className="text-xs font-medium mb-1">الاسم (عربي)</div>
                <input
                  className="a-input"
                  value={form.nameAr}
                  onChange={(e) => setForm((f) => ({ ...f, nameAr: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">الاسم (إنجليزي)</div>
                <input
                  className="a-input"
                  dir="ltr"
                  value={form.nameEn}
                  onChange={(e) => setForm((f) => ({ ...f, nameEn: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">المعرّف (Slug)</div>
                <input
                  className="a-input font-mono"
                  dir="ltr"
                  value={form.slug}
                  placeholder="coconut-charcoal"
                  onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">ترتيب الظهور</div>
                <input
                  type="number"
                  className="a-input font-mono"
                  value={form.sortOrder}
                  onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) || 1 }))}
                />
              </label>
            </div>
            <label className="block">
              <div className="text-xs font-medium mb-1">وصف مختصر</div>
              <textarea
                rows={2}
                className="a-input"
                value={form.descriptionAr}
                onChange={(e) => setForm((f) => ({ ...f, descriptionAr: e.target.value }))}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setModalOpen(false)}>
                إلغاء
              </button>
              <button type="button" className="a-btn a-btn-palm" onClick={saveCategory}>
                حفظ التصنيف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
