import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Globe2,
  MessageCircle,
  Plus,
  Search,
  Ship,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { waLink } from '@/lib/brand';

type ExportStage = 'inquiry' | 'production' | 'customs' | 'shipped' | 'delivered';

type ExportShipment = {
  id: string;
  ref: string;
  client: string;
  country: string;
  port: string;
  incoterm: 'FOB Jeddah' | 'CIF' | 'EXW';
  container: '20ft (11–13t)' | '40ft HC (24–26t)' | 'LCL Pallet';
  grade: string;
  tons: number;
  valueUsd: number;
  stage: ExportStage;
  docs: {
    co: boolean;
    msds: boolean;
    sgs: boolean;
    invoice: boolean;
  };
  eta: string;
};

const STORAGE_KEY = 'palm-admin-export-shipments-v1';

const STAGE_META: Record<ExportStage, { label: string; pill: string }> = {
  inquiry: { label: 'عرض سعر', pill: 'a-pill' },
  production: { label: 'قيد التجهيز والتعبئة', pill: 'a-pill-gold' },
  customs: { label: 'تخليص جمركي', pill: 'a-pill-gold' },
  shipped: { label: 'مشحون بحرياً', pill: 'a-pill-green' },
  delivered: { label: 'تم التسليم', pill: 'a-pill-green' },
};

const SEED_SHIPMENTS: ExportShipment[] = [
  {
    id: 'exp-1',
    ref: 'EXP-2026-041',
    client: 'Al Khaleej Hospitality Trading',
    country: 'الإمارات — دبي',
    port: 'Jebel Ali Port',
    incoterm: 'CIF',
    container: '40ft HC (24–26t)',
    grade: 'فحم جوز الهند الأصلي (مكعبات 25مم)',
    tons: 24,
    valueUsd: 38400,
    stage: 'shipped',
    docs: { co: true, msds: true, sgs: true, invoice: true },
    eta: '2026-12-28',
  },
  {
    id: 'exp-2',
    ref: 'EXP-2026-042',
    client: 'Hanseatic Shisha GmbH',
    country: 'ألمانيا — هامبورغ',
    port: 'Port of Hamburg',
    incoterm: 'FOB Jeddah',
    container: '20ft (11–13t)',
    grade: 'فحم المعسل والشيشة OEM',
    tons: 12,
    valueUsd: 21600,
    stage: 'customs',
    docs: { co: true, msds: true, sgs: true, invoice: false },
    eta: '2027-01-12',
  },
  {
    id: 'exp-3',
    ref: 'EXP-2026-043',
    client: 'Kuwait Grill Supply Co.',
    country: 'الكويت',
    port: 'Shuwaikh Port',
    incoterm: 'CIF',
    container: '20ft (11–13t)',
    grade: 'فحم المطاعم المضغوط (كراتين 10 كجم)',
    tons: 13,
    valueUsd: 16900,
    stage: 'production',
    docs: { co: true, msds: true, sgs: false, invoice: false },
    eta: '2027-01-05',
  },
];

const EMPTY_FORM = {
  client: '',
  country: '',
  port: '',
  incoterm: 'FOB Jeddah' as ExportShipment['incoterm'],
  container: '20ft (11–13t)' as ExportShipment['container'],
  grade: 'فحم جوز الهند الأصلي — 100% طبيعي',
  tons: 12,
  valueUsd: 19200,
  eta: '2027-01-20',
};

const fmtNum = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export default function AdminExport() {
  const [shipments, setShipments] = useState<ExportShipment[]>(SEED_SHIPMENTS);
  const [stageFilter, setStageFilter] = useState<'all' | ExportStage>('all');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ExportShipment[];
        if (Array.isArray(parsed) && parsed.length > 0) setShipments(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persist = (next: ExportShipment[]) => {
    setShipments(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      if (stageFilter !== 'all' && s.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        s.ref.toLowerCase().includes(q) ||
        s.client.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.port.toLowerCase().includes(q)
      );
    });
  }, [shipments, stageFilter, query]);

  const stats = useMemo(() => {
    const totalUsd = shipments.reduce((sum, s) => sum + s.valueUsd, 0);
    const totalTons = shipments.reduce((sum, s) => sum + s.tons, 0);
    const active = shipments.filter((s) => s.stage !== 'delivered').length;
    return { totalUsd, totalTons, active, count: shipments.length };
  }, [shipments]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.client.trim() || !form.country.trim()) {
      toast.error('يرجى إدخال اسم العميل والدولة الوجهة.');
      return;
    }
    const created: ExportShipment = {
      id: `exp-${Date.now().toString(36)}`,
      ref: `EXP-2026-${String(shipments.length + 41).padStart(3, '0')}`,
      client: form.client.trim(),
      country: form.country.trim(),
      port: form.port.trim() || 'Jeddah Islamic Port',
      incoterm: form.incoterm,
      container: form.container,
      grade: form.grade.trim(),
      tons: Math.max(1, Number(form.tons) || 1),
      valueUsd: Math.max(0, Number(form.valueUsd) || 0),
      stage: 'inquiry',
      docs: { co: false, msds: true, sgs: false, invoice: false },
      eta: form.eta,
    };
    persist([created, ...shipments]);
    setForm(EMPTY_FORM);
    setModalOpen(false);
    toast.success(`تمت إضافة شحنة التصدير ${created.ref}`);
  };

  const updateStage = (id: string, stage: ExportStage) => {
    persist(shipments.map((s) => (s.id === id ? { ...s, stage } : s)));
    toast.success('تم تحديث مرحلة الشحنة');
  };

  const toggleDoc = (id: string, docKey: keyof ExportShipment['docs']) => {
    persist(
      shipments.map((s) =>
        s.id === id ? { ...s, docs: { ...s.docs, [docKey]: !s.docs[docKey] } } : s,
      ),
    );
  };

  const exportCsv = () => {
    const header = ['Ref', 'Client', 'Country', 'Port', 'Incoterm', 'Container', 'Tons', 'ValueUSD', 'Stage', 'ETA'];
    const lines = [
      header.join(','),
      ...shipments.map((s) =>
        [s.ref, `"${s.client}"`, `"${s.country}"`, `"${s.port}"`, s.incoterm, `"${s.container}"`, s.tons, s.valueUsd, s.stage, s.eta].join(','),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palm-charcoal-export-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('تم تصدير جدول الشحنات الدولية (CSV)');
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>إدارة التصدير والشحن الدولي</h1>
          <p>متابعة حاويات 20 و40 قدم، شروط الشحن FOB/CIF، واكتمال مستندات المنشأ وMSDS وSGS.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportCsv} className="a-btn a-btn-ghost">
            <Download className="w-4 h-4" />
            تصدير CSV
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="a-btn">
            <Plus className="w-4 h-4" />
            شحنة تصدير جديدة
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="a-metric">
          <div className="a-metric-label">قيمة خط التصدير</div>
          <div className="a-metric-value" style={{ color: 'var(--a-palm)' }} dir="ltr">
            ${fmtNum.format(stats.totalUsd)}
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            إجمالي الشحنات المسجلة
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">إجمالي الأطنان</div>
          <div className="a-metric-value">{fmtNum.format(stats.totalTons)} طن</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            حاويات FOB / CIF
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">شحنات نشطة</div>
          <div className="a-metric-value">{stats.active}</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            من أصل {stats.count} شحنة
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">ميناء التحميل الرئيسي</div>
          <div className="a-metric-value text-lg">ميناء جدة الإسلامي</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            HS Code 4402 · IMDG 4.2
          </div>
        </div>
      </div>

      {/* Filters & Table */}
      <section className="a-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="a-segmented overflow-x-auto max-w-full" role="tablist">
            {(
              [
                ['all', 'الكل'],
                ['inquiry', 'عرض سعر'],
                ['production', 'التجهيز'],
                ['customs', 'الجمارك'],
                ['shipped', 'مشحون'],
                ['delivered', 'مسلّم'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={stageFilter === key}
                onClick={() => setStageFilter(key)}
                className={stageFilter === key ? 'active' : ''}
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
              placeholder="بحث بالمرجع أو العميل أو الدولة..."
              className="a-input ps-9"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="a-empty">
            <div className="a-empty-icon">
              <Globe2 className="w-5 h-5" />
            </div>
            <h3>لا توجد شحنات تصدير مطابقة</h3>
            <p>أضف شحنة تصدير جديدة لمتابعة الحاويات والمستندات الجمركية.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <th>المرجع</th>
                  <th>العميل والوجهة</th>
                  <th>الحاوية / الكمية</th>
                  <th>المستندات (CO · MSDS · SGS · CI)</th>
                  <th>القيمة</th>
                  <th>المرحلة</th>
                  <th>تواصل</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="font-mono font-semibold text-xs" dir="ltr">
                        {s.ref}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                        ETA: {s.eta}
                      </div>
                    </td>
                    <td>
                      <div className="font-semibold text-sm">{s.client}</div>
                      <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                        {s.country} · {s.port} ({s.incoterm})
                      </div>
                    </td>
                    <td>
                      <div className="text-xs font-medium">{s.container}</div>
                      <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                        {s.tons} طن · {s.grade}
                      </div>
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            ['co', 'CO'],
                            ['msds', 'MSDS'],
                            ['sgs', 'SGS'],
                            ['invoice', 'CI/PL'],
                          ] as const
                        ).map(([k, label]) => {
                          const ok = s.docs[k];
                          return (
                            <button
                              key={k}
                              type="button"
                              onClick={() => toggleDoc(s.id, k)}
                              className={`a-pill cursor-pointer ${ok ? 'a-pill-green' : ''}`}
                              title="انقر لتبديل جاهزية المستند"
                            >
                              {ok ? <CheckCircle2 className="w-3 h-3" /> : <FileCheck2 className="w-3 h-3" />}
                              <span>{label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </td>
                    <td className="font-semibold tabular-nums" dir="ltr">
                      ${fmtNum.format(s.valueUsd)}
                    </td>
                    <td>
                      <select
                        value={s.stage}
                        onChange={(e) => updateStage(s.id, e.target.value as ExportStage)}
                        className="a-input text-xs py-1.5"
                        aria-label={`مرحلة الشحنة ${s.ref}`}
                      >
                        {(Object.keys(STAGE_META) as ExportStage[]).map((st) => (
                          <option key={st} value={st}>
                            {STAGE_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <a
                        href={waLink(
                          `تحديث شحنة التصدير ${s.ref} (${s.client} — ${s.country}): المرحلة الحالية ${STAGE_META[s.stage].label}، الكمية ${s.tons} طن.`,
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="a-btn a-btn-ghost a-btn-sm"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        واتساب
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleAdd}
            className="a-card w-full max-w-lg p-5 sm:p-6 space-y-4 my-auto pb-safe"
            role="dialog"
            aria-modal="true"
            aria-label="إضافة شحنة تصدير جديدة"
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-2">
                <Ship className="w-5 h-5" style={{ color: 'var(--a-palm)' }} />
                <h2 className="a-display text-lg">شحنة تصدير جديدة</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="a-icon-btn" aria-label="إغلاق">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">اسم المستورد / الشركة</label>
                <input
                  className="a-input"
                  value={form.client}
                  onChange={(e) => setForm((f) => ({ ...f, client: e.target.value }))}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الدولة الوجهة</label>
                <input
                  className="a-input"
                  value={form.country}
                  onChange={(e) => setForm((f) => ({ ...f, country: e.target.value }))}
                  placeholder="مثلاً: الإمارات / ألمانيا"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الميناء الوجهة</label>
                <input
                  className="a-input"
                  value={form.port}
                  onChange={(e) => setForm((f) => ({ ...f, port: e.target.value }))}
                  placeholder="Jebel Ali / Hamburg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">شرط الشحن</label>
                <select
                  className="a-input"
                  value={form.incoterm}
                  onChange={(e) => setForm((f) => ({ ...f, incoterm: e.target.value as ExportShipment['incoterm'] }))}
                >
                  <option value="FOB Jeddah">FOB Jeddah</option>
                  <option value="CIF">CIF</option>
                  <option value="EXW">EXW</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">نوع الحاوية</label>
                <select
                  className="a-input"
                  value={form.container}
                  onChange={(e) => setForm((f) => ({ ...f, container: e.target.value as ExportShipment['container'] }))}
                >
                  <option value="20ft (11–13t)">20ft (11–13t)</option>
                  <option value="40ft HC (24–26t)">40ft HC (24–26t)</option>
                  <option value="LCL Pallet">LCL Pallet</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الوزن (طن)</label>
                <input
                  type="number"
                  min={1}
                  className="a-input"
                  dir="ltr"
                  value={form.tons}
                  onChange={(e) => setForm((f) => ({ ...f, tons: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">القيمة التقديرية (USD)</label>
                <input
                  type="number"
                  min={0}
                  className="a-input"
                  dir="ltr"
                  value={form.valueUsd}
                  onChange={(e) => setForm((f) => ({ ...f, valueUsd: Number(e.target.value) }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">تاريخ الوصول المتوقع</label>
                <input
                  type="date"
                  className="a-input"
                  dir="ltr"
                  value={form.eta}
                  onChange={(e) => setForm((f) => ({ ...f, eta: e.target.value }))}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">نوع الفحم / الدرجة</label>
              <input
                className="a-input"
                value={form.grade}
                onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="a-btn a-btn-ghost">
                إلغاء
              </button>
              <button type="submit" className="a-btn">
                حفظ الشحنة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
