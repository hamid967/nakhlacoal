import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Beaker,
  CheckCircle2,
  Download,
  Plus,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

type QcStatus = 'passed' | 'review' | 'rejected';

type QualityBatch = {
  id: string;
  batchCode: string;
  productName: string;
  testedAt: string;
  inspector: string;
  fixedCarbonPct: number;
  ashPct: number;
  moisturePct: number;
  burnMinutes: number;
  maxHeatC: number;
  status: QcStatus;
  notes?: string;
};

const STORAGE_KEY = 'palm-admin-qc-batches-v1';

const SEED_BATCHES: QualityBatch[] = [
  {
    id: 'qc-1',
    batchCode: 'LOT-2026-CC-114',
    productName: 'فحم النخلة الأصلي — جوز الهند 100%',
    testedAt: '2026-12-20',
    inspector: 'مختبر جدة المركزي',
    fixedCarbonPct: 88.4,
    ashPct: 1.7,
    moisturePct: 4.1,
    burnMinutes: 135,
    maxHeatC: 675,
    status: 'passed',
    notes: 'رماد أبيض متماسك، صفر رائحة، مطابق لشروط التصدير.',
  },
  {
    id: 'qc-2',
    batchCode: 'LOT-2026-HK-089',
    productName: 'فحم المعسل والشيشة (مكعبات 25مم)',
    testedAt: '2026-12-18',
    inspector: 'فريق مراقبة الجودة',
    fixedCarbonPct: 90.2,
    ashPct: 1.4,
    moisturePct: 3.6,
    burnMinutes: 105,
    maxHeatC: 620,
    status: 'passed',
    notes: 'مكعبات منتظمة بدون تشقق أثناء الاشتعال.',
  },
  {
    id: 'qc-3',
    batchCode: 'LOT-2026-CM-203',
    productName: 'فحم المطاعم والمقاهي المضغوط',
    testedAt: '2026-12-15',
    inspector: 'مختبر جدة المركزي',
    fixedCarbonPct: 86.1,
    ashPct: 2.6,
    moisturePct: 5.4,
    burnMinutes: 255,
    maxHeatC: 760,
    status: 'passed',
    notes: 'احتراق يتجاوز 4 ساعات دون تطاير شرر.',
  },
  {
    id: 'qc-4',
    batchCode: 'LOT-2026-BBQ-077',
    productName: 'فحم الشواء والرحلات الطبيعي',
    testedAt: '2026-12-12',
    inspector: 'فريق مراقبة الجودة',
    fixedCarbonPct: 83.2,
    ashPct: 3.3,
    moisturePct: 6.4,
    burnMinutes: 170,
    maxHeatC: 710,
    status: 'review',
    notes: 'رطوبة أعلى بـ 0.4% من المستهدف — جاري إعادة التجفيف قبل التعبئة.',
  },
];

const STATUS_META: Record<QcStatus, { label: string; cls: string }> = {
  passed: { label: 'مطابق ومعتمد', cls: 'a-pill-green' },
  review: { label: 'قيد المراجعة', cls: 'a-pill-gold' },
  rejected: { label: 'مرفوض', cls: 'a-pill-red' },
};

const EMPTY_FORM = {
  batchCode: '',
  productName: 'فحم النخلة الأصلي — جوز الهند 100%',
  inspector: 'مختبر فحم النخلة',
  fixedCarbonPct: 88,
  ashPct: 1.8,
  moisturePct: 4.2,
  burnMinutes: 130,
  maxHeatC: 680,
  notes: '',
};

export default function AdminQuality() {
  const [batches, setBatches] = useState<QualityBatch[]>(SEED_BATCHES);
  const [filter, setFilter] = useState<'all' | QcStatus>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as QualityBatch[];
        if (Array.isArray(parsed) && parsed.length > 0) setBatches(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persist = (next: QualityBatch[]) => {
    setBatches(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return batches.filter((b) => {
      if (filter !== 'all' && b.status !== filter) return false;
      if (!q) return true;
      return (
        b.batchCode.toLowerCase().includes(q) ||
        b.productName.toLowerCase().includes(q) ||
        b.inspector.toLowerCase().includes(q)
      );
    });
  }, [batches, filter, query]);

  const metrics = useMemo(() => {
    const total = batches.length || 1;
    const passed = batches.filter((b) => b.status === 'passed').length;
    const avgCarbon = (batches.reduce((s, b) => s + b.fixedCarbonPct, 0) / total).toFixed(1);
    const avgAsh = (batches.reduce((s, b) => s + b.ashPct, 0) / total).toFixed(1);
    return {
      passRate: Math.round((passed / total) * 100),
      avgCarbon,
      avgAsh,
      reviewCount: batches.filter((b) => b.status === 'review').length,
    };
  }, [batches]);

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    const ash = Number(form.ashPct);
    const moisture = Number(form.moisturePct);
    const carbon = Number(form.fixedCarbonPct);
    const autoStatus: QcStatus =
      ash <= 3 && moisture <= 6 && carbon >= 80
        ? 'passed'
        : ash <= 4 && moisture <= 7.5
          ? 'review'
          : 'rejected';

    const created: QualityBatch = {
      id: `qc-${Date.now().toString(36)}`,
      batchCode: form.batchCode.trim() || `LOT-2026-${Math.floor(100 + Math.random() * 900)}`,
      productName: form.productName.trim(),
      testedAt: new Date().toISOString().slice(0, 10),
      inspector: form.inspector.trim() || 'مختبر فحم النخلة',
      fixedCarbonPct: carbon,
      ashPct: ash,
      moisturePct: moisture,
      burnMinutes: Number(form.burnMinutes) || 120,
      maxHeatC: Number(form.maxHeatC) || 650,
      status: autoStatus,
      notes: form.notes.trim() || undefined,
    };
    persist([created, ...batches]);
    setForm(EMPTY_FORM);
    setModalOpen(false);
    toast.success(`تم تسجيل فحص الدفعة ${created.batchCode} (${STATUS_META[autoStatus].label})`);
  };

  const setStatus = (id: string, status: QcStatus) => {
    persist(batches.map((b) => (b.id === id ? { ...b, status } : b)));
    toast.success('تم تحديث حالة اعتماد الدفعة');
  };

  const exportCsv = () => {
    const header = ['Batch', 'Product', 'Date', 'Carbon%', 'Ash%', 'Moisture%', 'BurnMin', 'MaxHeatC', 'Status'];
    const lines = [
      header.join(','),
      ...batches.map((b) =>
        [b.batchCode, `"${b.productName}"`, b.testedAt, b.fixedCarbonPct, b.ashPct, b.moisturePct, b.burnMinutes, b.maxHeatC, b.status].join(','),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palm-charcoal-qc-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('تم تصدير سجل مراقبة الجودة (CSV)');
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>مراقبة الجودة ودفعات المختبر</h1>
          <p>سجل فحص دفعات الإنتاج: نسبة الكربون الثابت، الرماد الأبيض، الرطوبة، ومدة الاحتراق قبل الإفراج للشحن.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportCsv} className="a-btn a-btn-ghost">
            <Download className="w-4 h-4" />
            تصدير السجل
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="a-btn">
            <Plus className="w-4 h-4" />
            تسجيل فحص دفعة جديدة
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="a-metric">
          <div className="a-metric-label">نسبة مطابقة الدفعات</div>
          <div className="a-metric-value" style={{ color: 'var(--a-palm)' }}>
            {metrics.passRate}%
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            معيار فحم النخلة المعتمد
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">متوسط الكربون الثابت</div>
          <div className="a-metric-value" dir="ltr">
            {metrics.avgCarbon}%
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            المستهدف: ≥ 82%
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">متوسط نسبة الرماد</div>
          <div className="a-metric-value" dir="ltr">
            {metrics.avgAsh}%
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            المستهدف: ≤ 3.0%
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">دفعات قيد المراجعة</div>
          <div className="a-metric-value" style={{ color: metrics.reviewCount > 0 ? 'var(--a-gold-2)' : 'var(--a-palm)' }}>
            {metrics.reviewCount}
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            قبل التصريح بالتعبئة
          </div>
        </div>
      </div>

      {/* Table */}
      <section className="a-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="a-segmented" role="tablist">
            {(
              [
                ['all', 'كل الدفعات'],
                ['passed', 'معتمدة'],
                ['review', 'قيد المراجعة'],
                ['rejected', 'مرفوضة'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={filter === key ? 'active' : ''}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none"
              style={{ color: 'var(--a-text-muted)' }}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="بحث برقم الدفعة أو المنتج..."
              className="a-input ps-9"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="a-table">
            <thead>
              <tr>
                <th>رقم الدفعة</th>
                <th>المنتج والمختبر</th>
                <th>الكربون</th>
                <th>الرماد</th>
                <th>الرطوبة</th>
                <th>الاحتراق / الحرارة</th>
                <th>الحالة</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const st = STATUS_META[b.status];
                return (
                  <tr key={b.id}>
                    <td>
                      <div className="font-mono font-semibold text-xs" dir="ltr">
                        {b.batchCode}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                        {b.testedAt}
                      </div>
                    </td>
                    <td>
                      <div className="font-semibold text-sm">{b.productName}</div>
                      <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                        {b.inspector}
                        {b.notes ? ` — ${b.notes}` : ''}
                      </div>
                    </td>
                    <td className="font-mono font-semibold" dir="ltr">
                      {b.fixedCarbonPct}%
                    </td>
                    <td className="font-mono" dir="ltr">
                      {b.ashPct}%
                    </td>
                    <td className="font-mono" dir="ltr">
                      {b.moisturePct}%
                    </td>
                    <td className="text-xs" dir="ltr">
                      {b.burnMinutes}m · {b.maxHeatC}°C
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span className={`a-pill ${st.cls}`}>
                          {b.status === 'passed' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : b.status === 'review' ? (
                            <AlertTriangle className="w-3 h-3" />
                          ) : (
                            <ShieldCheck className="w-3 h-3" />
                          )}
                          <span>{st.label}</span>
                        </span>
                        <select
                          value={b.status}
                          onChange={(e) => setStatus(b.id, e.target.value as QcStatus)}
                          className="a-input text-xs py-1 w-28"
                          aria-label={`تغيير حالة الدفعة ${b.batchCode}`}
                        >
                          <option value="passed">اعتماد</option>
                          <option value="review">مراجعة</option>
                          <option value="rejected">رفض</option>
                        </select>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleAddBatch}
            className="a-card w-full max-w-lg p-5 sm:p-6 space-y-4 my-auto pb-safe"
            role="dialog"
            aria-modal="true"
            aria-label="تسجيل فحص دفعة جودة جديدة"
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-2">
                <Beaker className="w-5 h-5" style={{ color: 'var(--a-palm)' }} />
                <h2 className="a-display text-lg">فحص دفعة إنتاج جديدة</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="a-icon-btn" aria-label="إغلاق">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">رقم الدفعة (LOT)</label>
                <input
                  className="a-input"
                  dir="ltr"
                  value={form.batchCode}
                  onChange={(e) => setForm((f) => ({ ...f, batchCode: e.target.value }))}
                  placeholder="LOT-2026-CC-115"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">المختبر / الفاحص</label>
                <input
                  className="a-input"
                  value={form.inspector}
                  onChange={(e) => setForm((f) => ({ ...f, inspector: e.target.value }))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">المنتج</label>
                <input
                  className="a-input"
                  value={form.productName}
                  onChange={(e) => setForm((f) => ({ ...f, productName: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الكربون الثابت (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="a-input"
                  dir="ltr"
                  value={form.fixedCarbonPct}
                  onChange={(e) => setForm((f) => ({ ...f, fixedCarbonPct: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">نسبة الرماد (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="a-input"
                  dir="ltr"
                  value={form.ashPct}
                  onChange={(e) => setForm((f) => ({ ...f, ashPct: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">نسبة الرطوبة (%)</label>
                <input
                  type="number"
                  step="0.1"
                  className="a-input"
                  dir="ltr"
                  value={form.moisturePct}
                  onChange={(e) => setForm((f) => ({ ...f, moisturePct: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">مدة الاحتراق (دقيقة)</label>
                <input
                  type="number"
                  className="a-input"
                  dir="ltr"
                  value={form.burnMinutes}
                  onChange={(e) => setForm((f) => ({ ...f, burnMinutes: Number(e.target.value) }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">ملاحظات المختبر</label>
              <input
                className="a-input"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="لون الرماد، التماسك، عدم وجود رائحة..."
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="a-btn a-btn-ghost">
                إلغاء
              </button>
              <button type="submit" className="a-btn">
                حفظ واعتماد تلقائي
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
