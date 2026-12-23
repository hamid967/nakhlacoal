import { useEffect, useState } from 'react';
import { KeyRound, Laptop, Lock, LogOut, Plus, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

interface SessionRow {
  id: string;
  device: string;
  location: string;
  ip: string;
  lastActive: string;
  current?: boolean;
}

interface SecurityPolicy {
  enforce2fa: boolean;
  strictPosPin: boolean;
  auditInvoiceExports: boolean;
  sessionTimeoutMinutes: number;
  allowedIps: string[];
}

const STORAGE_KEY = 'palm-admin-security-policy-v1';

const DEFAULT_POLICY: SecurityPolicy = {
  enforce2fa: true,
  strictPosPin: true,
  auditInvoiceExports: true,
  sessionTimeoutMinutes: 30,
  allowedIps: ['185.192.44.0/24', '95.187.12.14'],
};

const INITIAL_SESSIONS: SessionRow[] = [
  {
    id: 'ses-1',
    device: 'Chrome على macOS — لوحة القيادة',
    location: 'جدة، السعودية',
    ip: '95.187.12.14',
    lastActive: 'الآن (الجلسة الحالية)',
    current: true,
  },
  {
    id: 'ses-2',
    device: 'iPad Safari — نقطة البيع POS (فرع البلد)',
    location: 'جدة، السعودية',
    ip: '185.192.44.18',
    lastActive: 'منذ 14 دقيقة',
  },
  {
    id: 'ses-3',
    device: 'iPhone PWA — متابعة الطلبات',
    location: 'الرياض، السعودية',
    ip: '176.44.91.202',
    lastActive: 'منذ ساعتين',
  },
];

export default function AdminSecurity() {
  const [policy, setPolicy] = useState<SecurityPolicy>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return { ...DEFAULT_POLICY, ...(JSON.parse(raw) as Partial<SecurityPolicy>) };
    } catch {
      /* ignore */
    }
    return DEFAULT_POLICY;
  });
  const [sessions, setSessions] = useState<SessionRow[]>(INITIAL_SESSIONS);
  const [ipInput, setIpInput] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(policy));
    } catch {
      /* ignore */
    }
  }, [policy]);

  const revokeSession = (id: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast.success('تم إنهاء الجلسة فوراً');
  };

  const revokeAllOthers = () => {
    setSessions((prev) => prev.filter((s) => s.current));
    toast.success('تم إنهاء جميع الجلسات الأخرى بنجاح');
  };

  const addIp = () => {
    const clean = ipInput.trim();
    if (!clean) return;
    if (policy.allowedIps.includes(clean)) {
      toast.info('عنوان IP مضاف مسبقاً');
      return;
    }
    setPolicy((p) => ({ ...p, allowedIps: [...p.allowedIps, clean] }));
    setIpInput('');
    toast.success('تمت إضافة العنوان إلى القائمة المصرّح بها');
  };

  const removeIp = (ip: string) => {
    setPolicy((p) => ({ ...p, allowedIps: p.allowedIps.filter((item) => item !== ip) }));
    toast.success('تمت إزالة العنوان');
  };

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النظام · الأمان</p>
          <h1>مركز الأمان وحماية الحساب</h1>
          <p>إدارة الجلسات النشطة، سياسات المصادقة، وقائمة عناوين IP المسموح لها بالوصول الإداري.</p>
        </div>
        <button type="button" className="a-btn" onClick={revokeAllOthers}>
          <LogOut className="w-4 h-4" /> إنهاء جميع الجلسات الأخرى
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>حالة الحماية</div>
          <div className="text-lg font-bold mt-1 flex items-center gap-2" style={{ color: 'var(--a-palm)' }}>
            <ShieldCheck className="w-5 h-5" />
            {policy.enforce2fa ? 'محمي بالكامل' : 'حماية أساسية'}
          </div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>الجلسات النشطة</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{sessions.length}</div>
        </div>
        <div className="a-card p-4">
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>عناوين IP الموثوقة</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{policy.allowedIps.length}</div>
        </div>
      </div>

      {/* Security Policies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="a-card p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Lock className="w-4 h-4" style={{ color: 'var(--a-palm)' }} /> سياسات الدخول والتدقيق
          </h2>

          <PolicyToggle
            label="إلزام المصادقة الثنائية (2FA) لحسابات الإدارة"
            description="تتطلب رمز تحقق إضافي عند الدخول من جهاز جديد."
            checked={policy.enforce2fa}
            onChange={(v) => {
              setPolicy((p) => ({ ...p, enforce2fa: v }));
              toast.success('تم تحديث سياسة المصادقة الثنائية');
            }}
          />

          <PolicyToggle
            label="حماية نقطة البيع وإغلاق الوردية برمز مشرف"
            description="يمنع إلغاء الفواتير أو الخصم فوق 15% بدون تأكيد."
            checked={policy.strictPosPin}
            onChange={(v) => {
              setPolicy((p) => ({ ...p, strictPosPin: v }));
              toast.success('تم تحديث سياسة نقطة البيع');
            }}
          />

          <PolicyToggle
            label="تسجيل كل عمليات طباعة وتصدير الفواتير في سجل النشاط"
            description="يحفظ الطابع الزمني ورقم الفاتورة والمستخدم لكل عملية تحميل PDF."
            checked={policy.auditInvoiceExports}
            onChange={(v) => {
              setPolicy((p) => ({ ...p, auditInvoiceExports: v }));
              toast.success('تم تحديث سياسة التدقيق');
            }}
          />

          <label className="block pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
            <div className="text-xs font-medium mb-1.5">مهلة الخمول قبل تسجيل الخروج التلقائي (دقائق)</div>
            <select
              className="a-input max-w-[200px]"
              value={policy.sessionTimeoutMinutes}
              onChange={(e) =>
                setPolicy((p) => ({ ...p, sessionTimeoutMinutes: Number(e.target.value) || 30 }))
              }
            >
              <option value={15}>15 دقيقة</option>
              <option value={30}>30 دقيقة</option>
              <option value={60}>60 دقيقة</option>
              <option value={120}>ساعتان</option>
            </select>
          </label>
        </div>

        {/* IP Allowlist */}
        <div className="a-card p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold flex items-center gap-2">
              <KeyRound className="w-4 h-4" style={{ color: 'var(--a-palm)' }} /> القائمة البيضاء لعناوين IP
            </h2>
            <p className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
              عناوين الشبكات الموثوقة للفروع والمكتب الرئيسي في جدة.
            </p>
          </div>

          <div className="flex gap-2">
            <input
              className="a-input flex-1 font-mono"
              dir="ltr"
              placeholder="185.192.44.0/24"
              value={ipInput}
              onChange={(e) => setIpInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') addIp();
              }}
            />
            <button type="button" className="a-btn a-btn-palm" onClick={addIp}>
              <Plus className="w-4 h-4" /> إضافة
            </button>
          </div>

          <div className="divide-y" style={{ borderColor: 'var(--a-border)' }}>
            {policy.allowedIps.map((ip) => (
              <div key={ip} className="py-2.5 flex items-center justify-between gap-2">
                <span className="font-mono text-xs tabular-nums" dir="ltr">
                  {ip}
                </span>
                <button
                  type="button"
                  onClick={() => removeIp(ip)}
                  className="a-btn a-btn-ghost a-btn-sm"
                  style={{ color: 'var(--a-ember)' }}
                  aria-label="إزالة"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Active Sessions */}
      <div className="a-card overflow-hidden">
        <div className="px-5 py-3.5 border-b flex items-center justify-between" style={{ borderColor: 'var(--a-border)' }}>
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Laptop className="w-4 h-4" style={{ color: 'var(--a-palm)' }} /> الأجهزة والجلسات النشطة
          </h2>
          <span className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            يتم رصد الدخول غير المعتاد تلقائياً
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="a-table w-full text-sm">
            <thead>
              <tr>
                <th className="text-start">الجهاز والواجهة</th>
                <th className="text-start">الموقع</th>
                <th className="text-center">IP</th>
                <th className="text-center">آخر نشاط</th>
                <th className="text-end">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id}>
                  <td className="font-medium">{s.device}</td>
                  <td className="text-xs">{s.location}</td>
                  <td className="text-center font-mono text-xs tabular-nums" dir="ltr">
                    {s.ip}
                  </td>
                  <td className="text-center text-xs" style={{ color: s.current ? 'var(--a-palm)' : 'var(--a-text-muted)' }}>
                    {s.lastActive}
                  </td>
                  <td className="text-end">
                    {s.current ? (
                      <span className="text-xs font-semibold" style={{ color: 'var(--a-palm)' }}>
                        نشطة حالياً
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => revokeSession(s.id)}
                        className="a-btn a-btn-ghost a-btn-sm"
                        style={{ color: 'var(--a-ember)' }}
                      >
                        <ShieldAlert className="w-3.5 h-3.5" /> إنهاء
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function PolicyToggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
          {description}
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className="relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors"
        style={{ background: checked ? 'var(--a-palm)' : 'var(--a-border)' }}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
          style={{ insetInlineStart: checked ? '18px' : '2px' }}
        />
      </button>
    </div>
  );
}
