import { useEffect, useMemo, useState } from 'react';
import { Globe2, Plus, Search, Star, Trash2, Truck, X } from 'lucide-react';
import { toast } from 'sonner';

interface Supplier {
  id: string;
  name: string;
  country: string;
  specialty: 'raw-coconut' | 'incense-discs' | 'packaging' | 'logistics';
  leadTimeDays: number;
  moqTons: number;
  rating: number;
  status: 'preferred' | 'active' | 'review';
  lastOrderDate: string;
  notes: string;
}

const STORAGE_KEY = 'palm-admin-suppliers-v1';

const SPECIALTY_LABELS: Record<Supplier['specialty'], string> = {
  'raw-coconut': 'قشر جوز الهند والمكعبات',
  'incense-discs': 'أقراص فحم البخور',
  packaging: 'الكراتين والتغليف المطبوع',
  logistics: 'الشحن البحري والتخليص',
};

const STATUS_LABELS: Record<Supplier['status'], { label: string; color: string }> = {
  preferred: { label: 'مورّد مفضّل', color: 'var(--a-palm)' },
  active: { label: 'معتمد', color: 'var(--a-text)' },
  review: { label: 'قيد التقييم', color: 'var(--a-gold)' },
};

const SEED_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'PT Nusantara Coco Carbon',
    country: 'إندونيسيا — سومطرة',
    specialty: 'raw-coconut',
    leadTimeDays: 28,
    moqTons: 20,
    rating: 4.9,
    status: 'preferred',
    lastOrderDate: '2026-12-10',
    notes: 'رماد أقل من 2.3% — شهادة فحص SGS مرفقة لكل حاوية 40 قدم.',
  },
  {
    id: 'sup-2',
    name: 'Sulawesi Premium Briquettes CV',
    country: 'إندونيسيا — سولاويسي',
    specialty: 'raw-coconut',
    leadTimeDays: 32,
    moqTons: 18,
    rating: 4.7,
    status: 'active',
    lastOrderDate: '2026-11-22',
    notes: 'خط إنتاج مخصص لمقاس 26×26مم للمقاهي.',
  },
  {
    id: 'sup-3',
    name: 'Zhejiang Golden Spark Charcoal',
    country: 'الصين — تشجيانغ',
    specialty: 'incense-discs',
    leadTimeDays: 24,
    moqTons: 10,
    rating: 4.8,
    status: 'preferred',
    lastOrderDate: '2026-12-01',
    notes: 'أقراص بخور سريعة الاشتعال درجة أولى (80 قرص/كرتون).',
  },
  {
    id: 'sup-4',
    name: 'مصنع جدة للتغليف والكرتون المضلع',
    country: 'السعودية — جدة',
    specialty: 'packaging',
    leadTimeDays: 7,
    moqTons: 2,
    rating: 4.9,
    status: 'preferred',
    lastOrderDate: '2026-12-18',
    notes: 'طباعة علب فحم النخلة الذهبية وكراتين 10 كجم المقاومة للرطوبة.',
  },
  {
    id: 'sup-5',
    name: 'البحر الأحمر للتخليص والخدمات اللوجستية',
    country: 'السعودية — ميناء جدة الإسلامي',
    specialty: 'logistics',
    leadTimeDays: 4,
    moqTons: 1,
    rating: 4.6,
    status: 'active',
    lastOrderDate: '2026-12-19',
    notes: 'تخليص فوري للحاويات ونقل مباشر لمستودعات جدة.',
  },
];

const EMPTY_FORM = {
  name: '',
  country: '',
  specialty: 'raw-coconut' as Supplier['specialty'],
  leadTimeDays: 21,
  moqTons: 12,
  rating: 4.8,
  status: 'active' as Supplier['status'],
  notes: '',
};

export default function AdminSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Supplier[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      /* ignore */
    }
    return SEED_SUPPLIERS;
  });
  const [q, setQ] = useState('');
  const [specFilter, setSpecFilter] = useState<'all' | Supplier['specialty']>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(suppliers));
    } catch {
      /* ignore */
    }
  }, [suppliers]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (specFilter !== 'all' && s.specialty !== specFilter) return false;
      if (!query) return true;
      return (
        s.name.toLowerCase().includes(query) ||
        s.country.toLowerCase().includes(query) ||
        s.notes.toLowerCase().includes(query)
      );
    });
  }, [suppliers, q, specFilter]);

  const addSupplier = () => {
    if (!form.name.trim() || !form.country.trim()) {
      toast.error('أدخل اسم المورّد والدولة');
      return;
    }
    const created: Supplier = {
      id: `sup-${Date.now()}`,
      ...form,
      lastOrderDate: new Date().toISOString().slice(0, 10),
    };
    setSuppliers((prev) => [created, ...prev]);
    setForm(EMPTY_FORM);
    setModalOpen(false);
    toast.success(`تمت إضافة المورّد "${created.name}"`);
  };

  const logPurchaseOrder = (s: Supplier) => {
    const today = new Date().toISOString().slice(0, 10);
    setSuppliers((prev) =>
      prev.map((item) => (item.id === s.id ? { ...item, lastOrderDate: today } : item)),
    );
    toast.success(`تم تسجيل طلب شراء جديد لدى ${s.name}`);
  };

  const remove = (s: Supplier) => {
    setSuppliers((prev) => prev.filter((item) => item.id !== s.id));
    toast.success(`تم حذف المورّد "${s.name}"`);
  };

  const avgLeadTime = suppliers.length
    ? Math.round(suppliers.reduce((sum, s) => sum + s.leadTimeDays, 0) / suppliers.length)
    : 0;

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">العمليات · الموردون</p>
          <h1>الموردون وسلسلة الإمداد</h1>
          <p>إدارة مصانع الفحم، التغليف، وشركاء الشحن مع مدد التوريد والحد الأدنى للطلب.</p>
        </div>
        <button type="button" className="a-btn a-btn-palm" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> إضافة مورّد
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>إجمالي الموردين المعتمدين</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{suppliers.length}</div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>موردون مفضلون</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1" style={{ color: 'var(--a-palm)' }}>
            {suppliers.filter((s) => s.status === 'preferred').length}
          </div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>متوسط زمن التوريد</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{avgLeadTime} يوماً</div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 opacity-60" />
          <input
            className="a-input ps-9"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث بالاسم أو الدولة أو الملاحظات..."
          />
        </div>
        <div className="a-segmented overflow-x-auto">
          <button
            type="button"
            aria-pressed={specFilter === 'all'}
            onClick={() => setSpecFilter('all')}
          >
            الكل
          </button>
          {(Object.keys(SPECIALTY_LABELS) as Supplier['specialty'][]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={specFilter === key}
              onClick={() => setSpecFilter(key)}
            >
              {SPECIALTY_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="a-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="a-table w-full text-sm">
            <thead>
              <tr>
                <th className="text-start">المورّد والمصدر</th>
                <th className="text-start">التخصص</th>
                <th className="text-center">مدة التوريد</th>
                <th className="text-center">الحد الأدنى</th>
                <th className="text-center">التقييم</th>
                <th className="text-center">الحالة</th>
                <th className="text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id}>
                  <td>
                    <div className="font-semibold flex items-center gap-2">
                      <Truck className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--a-palm)' }} />
                      <span>{s.name}</span>
                    </div>
                    <div className="text-xs mt-0.5 flex items-center gap-1.5" style={{ color: 'var(--a-text-muted)' }}>
                      <Globe2 className="w-3 h-3" />
                      <span>{s.country}</span>
                      <span>·</span>
                      <span>آخر طلب: {s.lastOrderDate}</span>
                    </div>
                    {s.notes && (
                      <div className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
                        {s.notes}
                      </div>
                    )}
                  </td>
                  <td className="text-xs">{SPECIALTY_LABELS[s.specialty]}</td>
                  <td className="text-center font-mono tabular-nums">{s.leadTimeDays} يوم</td>
                  <td className="text-center font-mono tabular-nums">{s.moqTons} طن</td>
                  <td className="text-center font-mono tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-current" style={{ color: 'var(--a-gold)' }} />
                      {s.rating.toFixed(1)}
                    </span>
                  </td>
                  <td className="text-center text-xs font-semibold" style={{ color: STATUS_LABELS[s.status].color }}>
                    {STATUS_LABELS[s.status].label}
                  </td>
                  <td className="text-end whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => logPurchaseOrder(s)}
                      className="a-btn a-btn-ghost a-btn-sm"
                    >
                      طلب شراء
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(s)}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="a-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">إضافة مورّد جديد</h2>
              <button type="button" className="a-icon-btn" onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3.5">
              <label className="block">
                <div className="text-xs font-medium mb-1">اسم المورّد / المصنع</div>
                <input
                  className="a-input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">الدولة والمدينة</div>
                <input
                  className="a-input"
                  value={form.country}
                  placeholder="مثال: إندونيسيا — جاوة"
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">التخصص</div>
                <select
                  className="a-input"
                  value={form.specialty}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, specialty: e.target.value as Supplier['specialty'] }))
                  }
                >
                  {(Object.keys(SPECIALTY_LABELS) as Supplier['specialty'][]).map((key) => (
                    <option key={key} value={key}>
                      {SPECIALTY_LABELS[key]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">مدة التوريد (أيام)</div>
                <input
                  type="number"
                  className="a-input font-mono"
                  value={form.leadTimeDays}
                  onChange={(e) => setForm((f) => ({ ...f, leadTimeDays: Number(e.target.value) || 7 }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">الحد الأدنى للطلب (طن)</div>
                <input
                  type="number"
                  className="a-input font-mono"
                  value={form.moqTons}
                  onChange={(e) => setForm((f) => ({ ...f, moqTons: Number(e.target.value) || 1 }))}
                />
              </label>
              <label className="block">
                <div className="text-xs font-medium mb-1">التصنيف</div>
                <select
                  className="a-input"
                  value={form.status}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, status: e.target.value as Supplier['status'] }))
                  }
                >
                  <option value="preferred">مورّد مفضّل</option>
                  <option value="active">معتمد</option>
                  <option value="review">قيد التقييم</option>
                </select>
              </label>
            </div>
            <label className="block">
              <div className="text-xs font-medium mb-1">ملاحظات الجودة والتعاقد</div>
              <textarea
                rows={2}
                className="a-input"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" className="a-btn a-btn-ghost" onClick={() => setModalOpen(false)}>
                إلغاء
              </button>
              <button type="button" className="a-btn a-btn-palm" onClick={addSupplier}>
                حفظ المورّد
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
