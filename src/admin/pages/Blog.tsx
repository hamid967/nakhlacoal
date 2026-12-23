import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Edit3, ExternalLink, Plus, Search, Trash2, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { articles as baseArticles } from '@/data/articles';

interface AdminArticle {
  id: string;
  titleAr: string;
  category: string;
  readMin: number;
  date: string;
  status: 'published' | 'draft';
  excerptAr: string;
  bodyAr: string;
  isBuiltin?: boolean;
}

const STORAGE_KEY = 'palm-admin-blog-articles-v1';

function seedArticles(): AdminArticle[] {
  return baseArticles.map((a) => ({
    id: a.id,
    titleAr: a.titleAr,
    category: a.category,
    readMin: a.readMin,
    date: a.date,
    status: a.contentAr && a.contentAr.length > 0 ? 'published' : 'draft',
    excerptAr: a.excerptAr,
    bodyAr: (a.contentAr ?? []).map((sec) => `## ${sec.h}\n${sec.p}`).join('\n\n'),
    isBuiltin: true,
  }));
}

const EMPTY_FORM = {
  titleAr: '',
  category: 'فحم جوز الهند',
  readMin: 5,
  status: 'draft' as AdminArticle['status'],
  excerptAr: '',
  bodyAr: '',
};

export default function AdminBlog() {
  const [rows, setRows] = useState<AdminArticle[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminArticle[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return seedArticles();
  });
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rows));
    } catch {
      /* ignore */
    }
  }, [rows]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!query) return true;
      return (
        r.titleAr.toLowerCase().includes(query) ||
        r.category.toLowerCase().includes(query) ||
        r.excerptAr.toLowerCase().includes(query)
      );
    });
  }, [rows, q, filter]);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setEditorOpen(true);
  };

  const openEdit = (article: AdminArticle) => {
    setEditingId(article.id);
    setForm({
      titleAr: article.titleAr,
      category: article.category,
      readMin: article.readMin,
      status: article.status,
      excerptAr: article.excerptAr,
      bodyAr: article.bodyAr,
    });
    setEditorOpen(true);
  };

  const saveArticle = () => {
    if (!form.titleAr.trim()) {
      toast.error('أدخل عنوان المقال');
      return;
    }
    if (editingId) {
      setRows((prev) =>
        prev.map((a) => (a.id === editingId ? { ...a, ...form } : a)),
      );
      toast.success('تم تحديث المقال');
    } else {
      const slug = `article-${Date.now()}`;
      setRows((prev) => [
        {
          id: slug,
          ...form,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev,
      ]);
      toast.success('تم حفظ المقال الجديد');
    }
    setEditorOpen(false);
  };

  const togglePublish = (id: string) => {
    setRows((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, status: a.status === 'published' ? 'draft' : 'published' } : a,
      ),
    );
    toast.success('تم تحديث حالة النشر');
  };

  const remove = (article: AdminArticle) => {
    setRows((prev) => prev.filter((a) => a.id !== article.id));
    toast.success('تم حذف المقال');
  };

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النمو · المعرفة والمدونة</p>
          <h1>إدارة المعرفة والمدونة</h1>
          <p>تحرير مقالات التوعية والسيو لرفع الظهور العضوي وثقة عملاء الجملة والتجزئة.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/articles" className="a-btn a-btn-ghost">
            <ExternalLink className="w-4 h-4" /> عرض المدونة
          </Link>
          <button type="button" className="a-btn a-btn-palm" onClick={openNew}>
            <Plus className="w-4 h-4" /> مقال جديد
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>إجمالي المقالات</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{rows.length}</div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>منشورة</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1" style={{ color: 'var(--a-palm)' }}>
            {rows.filter((r) => r.status === 'published').length}
          </div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>مسودات</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {rows.filter((r) => r.status === 'draft').length}
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
          <input
            className="a-input ps-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في عناوين ومحتوى المقالات..."
          />
        </div>
        <div className="a-segmented">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'published', label: 'منشور' },
              { id: 'draft', label: 'مسودة' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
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
                <th className="text-start">العنوان والملخص</th>
                <th className="text-start">التصنيف</th>
                <th className="text-center">زمن القراءة</th>
                <th className="text-center">التاريخ</th>
                <th className="text-center">الحالة</th>
                <th className="text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="font-semibold flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--a-palm)' }} />
                      <span>{a.titleAr}</span>
                    </div>
                    <div className="text-xs mt-0.5 line-clamp-1" style={{ color: 'var(--a-text-muted)' }}>
                      {a.excerptAr}
                    </div>
                  </td>
                  <td className="text-xs whitespace-nowrap">{a.category}</td>
                  <td className="text-center font-mono text-xs tabular-nums">{a.readMin} د</td>
                  <td className="text-center font-mono text-xs tabular-nums">{a.date}</td>
                  <td className="text-center">
                    <button
                      type="button"
                      onClick={() => togglePublish(a.id)}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: a.status === 'published' ? 'var(--a-palm)' : 'var(--a-text-muted)' }}
                    >
                      {a.status === 'published' ? 'منشور' : 'مسودة'}
                    </button>
                  </td>
                  <td className="text-end whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(a)}
                      className="a-btn a-btn-ghost a-btn-sm"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> تحرير
                    </button>
                    {a.isBuiltin && (
                      <Link
                        to={`/articles/${a.id}`}
                        className="a-btn a-btn-ghost a-btn-sm ms-1"
                        aria-label="معاينة"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => remove(a)}
                      className="a-btn a-btn-ghost a-btn-sm ms-1"
                      style={{ color: 'var(--a-ember)' }}
                      aria-label="حذف"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="a-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                {editingId ? 'تحرير المقال' : 'إنشاء مقال معرفي جديد'}
              </h2>
              <button type="button" className="a-icon-btn" onClick={() => setEditorOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block">
              <div className="text-xs font-medium mb-1">عنوان المقال</div>
              <input
                className="a-input"
                value={form.titleAr}
                onChange={(e) => setForm((f) => ({ ...f, titleAr: e.target.value }))}
              />
            </label>
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="block">
                <div className="text-xs font-medium mb-1">التصنيف</div>
                <input
                  className="a-input"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">مدة القراءة (دقائق)</div>
                <input
                  type="number"
                  className="a-input font-mono"
                  value={form.readMin}
                  onChange={(e) => setForm((f) => ({ ...f, readMin: Number(e.target.value) || 4 }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">الحالة</div>
                <select
                  className="a-input"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value as AdminArticle['status'] }))
                  }
                >
                  <option value="published">منشور</option>
                  <option value="draft">مسودة</option>
                </select>
              </label>
            </div>
            <label className="block">
              <div className="text-xs font-medium mb-1">الملخص الترويجي (Meta Excerpt)</div>
              <textarea
                rows={2}
                className="a-input"
                value={form.excerptAr}
                onChange={(e) => setForm((f) => ({ ...f, excerptAr: e.target.value }))}
              />
            </label>
            <label className="block">
              <div className="text-xs font-medium mb-1">نص المقال (يدعم عناوين ##)</div>
              <textarea
                rows={8}
                className="a-input leading-relaxed"
                value={form.bodyAr}
                onChange={(e) => setForm((f) => ({ ...f, bodyAr: e.target.value }))}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setEditorOpen(false)}>
                إلغاء
              </button>
              <button type="button" className="a-btn a-btn-palm" onClick={saveArticle}>
                حفظ المقال
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
