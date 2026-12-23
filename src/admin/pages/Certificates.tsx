import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Calendar,
  CheckCircle2,
  FileBadge,
  Plus,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { toast } from 'sonner';

type CertStatus = 'active' | 'expiring_soon' | 'renewing';

type AdminCert = {
  id: string;
  code: string;
  title: string;
  issuer: string;
  scope: string;
  issuedAt: string;
  expiresAt: string;
  status: CertStatus;
  visibleInPortal: boolean;
};

const STORAGE_KEY = 'palm-admin-certificates-v1';

const SEED_CERTS: AdminCert[] = [
  {
    id: 'cert-lab',
    code: 'PC-LAB-2026-01',
    title: 'شهادة التحليل المخبري لجودة الفحم الطبيعي',
    issuer: 'مختبر مطابقة الجودة الصناعية — جدة',
    scope: 'الكربون الثابت ≥ 85% · الرماد < 2% · الرطوبة < 5%',
    issuedAt: '2026-01-15',
    expiresAt: '2027-01-15',
    status: 'active',
    visibleInPortal: true,
  },
  {
    id: 'cert-msds',
    code: 'PC-MSDS-2026-02',
    title: 'صحيفة السلامة البحرية وعدم الاشتعال الذاتي (MSDS & SHT)',
    issuer: 'هيئة الفحص البحري — IMDG Class 4.2',
    scope: 'صلاحية الشحن بالحاويات المغلقة 20 و40 قدم',
    issuedAt: '2026-02-01',
    expiresAt: '2027-02-01',
    status: 'active',
    visibleInPortal: true,
  },
  {
    id: 'cert-iso',
    code: 'ISO-9001-2026-SA',
    title: 'شهادة نظام إدارة الجودة ISO 9001 & SASO',
    issuer: 'هيئة المواصفات والمقاييس السعودية',
    scope: 'تعبئة وتوريد وتوزيع الفحم الطبيعي والتجاري',
    issuedAt: '2025-11-10',
    expiresAt: '2026-11-10',
    status: 'active',
    visibleInPortal: true,
  },
  {
    id: 'cert-zatca',
    code: 'CR-7011423162',
    title: 'شهادة السجل التجاري والامتثال الضريبي ZATCA',
    issuer: 'وزارة التجارة · هيئة الزكاة والضريبة والجمارك',
    scope: 'الرقم الضريبي 314632743400003 — الفوترة الإلكترونية',
    issuedAt: '2025-06-01',
    expiresAt: '2027-06-01',
    status: 'active',
    visibleInPortal: true,
  },
];

const STATUS_META: Record<CertStatus, { label: string; cls: string }> = {
  active: { label: 'سارية ومعتمدة', cls: 'a-pill-green' },
  expiring_soon: { label: 'تحتاج تجديد قريباً', cls: 'a-pill-gold' },
  renewing: { label: 'تحت التجديد', cls: 'a-pill' },
};

const EMPTY_FORM = {
  code: '',
  title: '',
  issuer: '',
  scope: '',
  issuedAt: new Date().toISOString().slice(0, 10),
  expiresAt: '2027-12-31',
};

export default function AdminCertificates() {
  const [certs, setCerts] = useState<AdminCert[]>(SEED_CERTS);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as AdminCert[];
        if (Array.isArray(parsed) && parsed.length > 0) setCerts(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const persist = (next: AdminCert[]) => {
    setCerts(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  };

  const togglePortalVisibility = (id: string) => {
    persist(certs.map((c) => (c.id === id ? { ...c, visibleInPortal: !c.visibleInPortal } : c)));
    toast.success('تم تحديث ظهور الشهادة في بوابة العملاء');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.title.trim()) {
      toast.error('يرجى إدخال رمز الشهادة وعنوانها.');
      return;
    }
    const created: AdminCert = {
      id: `cert-${Date.now().toString(36)}`,
      code: form.code.trim().toUpperCase(),
      title: form.title.trim(),
      issuer: form.issuer.trim() || 'جهة اعتماد رسمية',
      scope: form.scope.trim() || 'اعتماد جودة وتوريد فحم النخلة',
      issuedAt: form.issuedAt,
      expiresAt: form.expiresAt,
      status: 'active',
      visibleInPortal: true,
    };
    persist([created, ...certs]);
    setForm(EMPTY_FORM);
    setModalOpen(false);
    toast.success(`تمت إضافة الشهادة ${created.code}`);
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>إدارة الشهادات والاعتمادات الرسمية</h1>
          <p>تحكم في شهادات الجودة والمختبر والسلامة البحرية المعروضة للعملاء والمستوردين وتواريخ تجديدها.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => window.print()} className="a-btn a-btn-ghost">
            <Printer className="w-4 h-4" />
            طباعة السجل
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className="a-btn">
            <Plus className="w-4 h-4" />
            إضافة شهادة جديدة
          </button>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-metric">
          <div className="a-metric-label">الشهادات السارية</div>
          <div className="a-metric-value" style={{ color: 'var(--a-palm)' }}>
            {certs.filter((c) => c.status === 'active').length}
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            من إجمالي {certs.length} شهادة
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">منشورة في بوابة العملاء</div>
          <div className="a-metric-value">{certs.filter((c) => c.visibleInPortal).length}</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            متاحة للتحميل المباشر
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">الامتثال الضريبي والتجاري</div>
          <div className="a-metric-value text-lg">مكتمل 100%</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            CR 7011423162 · ZATCA
          </div>
        </div>
      </div>

      {/* Certificates Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {certs.map((c) => {
          const st = STATUS_META[c.status];
          return (
            <article key={c.id} className="a-card a-card-hover p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                      style={{ background: 'var(--a-soft)', color: 'var(--a-palm)' }}
                    >
                      <BadgeCheck className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-semibold" dir="ltr" style={{ color: 'var(--a-palm)' }}>
                        {c.code}
                      </div>
                      <h2 className="font-semibold text-sm sm:text-base">{c.title}</h2>
                    </div>
                  </div>
                  <span className={`a-pill shrink-0 ${st.cls}`}>{st.label}</span>
                </div>

                <div className="text-xs space-y-1.5" style={{ color: 'var(--a-text-muted)' }}>
                  <p>
                    <strong style={{ color: 'var(--a-text)' }}>الجهة المصدرة:</strong> {c.issuer}
                  </p>
                  <p>
                    <strong style={{ color: 'var(--a-text)' }}>النطاق:</strong> {c.scope}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>
                      الإصدار: <span dir="ltr">{c.issuedAt}</span> · الانتهاء: <span dir="ltr">{c.expiresAt}</span>
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--a-border)' }}>
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={c.visibleInPortal}
                    onChange={() => togglePortalVisibility(c.id)}
                  />
                  <span>إظهار للعملاء في البوابة</span>
                </label>
                <span className="inline-flex items-center gap-1 text-xs font-medium" style={{ color: 'var(--a-palm)' }}>
                  {c.visibleInPortal ? <CheckCircle2 className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                  {c.visibleInPortal ? 'منشورة' : 'داخلية فقط'}
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleAdd}
            className="a-card w-full max-w-lg p-5 sm:p-6 space-y-4 my-auto pb-safe"
            role="dialog"
            aria-modal="true"
            aria-label="إضافة شهادة معتمدة جديدة"
          >
            <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-2">
                <FileBadge className="w-5 h-5" style={{ color: 'var(--a-palm)' }} />
                <h2 className="a-display text-lg">إضافة شهادة جديدة</h2>
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="a-icon-btn" aria-label="إغلاق">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">رمز الشهادة</label>
                <input
                  className="a-input"
                  dir="ltr"
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="PC-SASO-2026-03"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">الجهة المصدرة</label>
                <input
                  className="a-input"
                  value={form.issuer}
                  onChange={(e) => setForm((f) => ({ ...f, issuer: e.target.value }))}
                  placeholder="مختبر / هيئة معتمدة"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">اسم الشهادة</label>
                <input
                  className="a-input"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">النطاق / التفاصيل</label>
                <input
                  className="a-input"
                  value={form.scope}
                  onChange={(e) => setForm((f) => ({ ...f, scope: e.target.value }))}
                  placeholder="وصف معايير الفحص أو الاعتماد"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">تاريخ الإصدار</label>
                <input
                  type="date"
                  className="a-input"
                  dir="ltr"
                  value={form.issuedAt}
                  onChange={(e) => setForm((f) => ({ ...f, issuedAt: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">تاريخ الانتهاء</label>
                <input
                  type="date"
                  className="a-input"
                  dir="ltr"
                  value={form.expiresAt}
                  onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="a-btn a-btn-ghost">
                إلغاء
              </button>
              <button type="submit" className="a-btn">
                حفظ الشهادة
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
