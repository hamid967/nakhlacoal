import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Plus, X, Search, KeyRound, Ban, CheckCircle2, Trash2, Users, Copy } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Account = {
  id: string;
  login_id: string;
  full_name: string;
  phone: string;
  company_name: string;
  roles: string[];
  disabled: boolean;
  created_at: string;
  last_sign_in_at: string | null;
  is_self: boolean;
};

const ROLE_LABEL: Record<string, string> = {
  customer: 'عميل',
  wholesale: 'عميل جملة',
  distributor: 'موزّع',
  sales: 'مبيعات',
  warehouse: 'مستودع',
  accountant: 'محاسب',
  admin: 'مسؤول',
  super_admin: 'مسؤول أعلى',
  user: 'مستخدم',
};
const CREATABLE = ['customer', 'wholesale', 'distributor', 'sales', 'warehouse', 'accountant', 'admin'] as const;

const ERR: Record<string, string> = {
  login_id_taken: 'اسم المستخدم مستخدم مسبقاً',
  forbidden: 'ليست لديك صلاحية',
  unauthorized: 'انتهت الجلسة، سجّل الدخول مجدداً',
  invalid_input: 'تحقق من الحقول (كلمة المرور 8 أحرف على الأقل)',
  cannot_disable_self: 'لا يمكنك إيقاف حسابك',
  cannot_delete_self: 'لا يمكنك حذف حسابك',
};

async function call<T = unknown>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('admin-users', { body });
  if (error) {
    let code = error.message;
    try { code = (await (error as { context?: Response }).context?.json())?.error ?? code; } catch { /* noop */ }
    throw new Error(ERR[code] ?? code);
  }
  return data as T;
}

const genPassword = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const r = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(r, (n) => a[n % a.length]).join('') + '@' + (r[0] % 90 + 10);
};

const emptyForm = { login_id: '', full_name: '', phone: '', company_name: '', role: 'customer', password: '' };

export default function AdminAccounts() {
  const [rows, setRows] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<'customers' | 'staff'>('customers');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [issued, setIssued] = useState<{ login_id: string; password: string } | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const { users } = await call<{ users: Account[] }>({ action: 'list' });
      setRows(users);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const isStaff = (a: Account) => a.roles.some((r) => ['admin', 'super_admin', 'sales', 'warehouse', 'accountant', 'manager', 'sales_rep'].includes(r));
  const filtered = useMemo(() => rows
    .filter((a) => (tab === 'staff' ? isStaff(a) : !isStaff(a)))
    .filter((a) => !q || [a.login_id, a.full_name, a.phone, a.company_name].join(' ').toLowerCase().includes(q.toLowerCase())),
  [rows, q, tab]);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await call({ action: 'create', ...form });
      setIssued({ login_id: form.login_id.toUpperCase(), password: form.password });
      toast.success('تم إنشاء الحساب');
      setOpen(false);
      setForm(emptyForm);
      load();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const resetPassword = async (a: Account) => {
    const pw = prompt(`كلمة مرور جديدة لـ ${a.login_id} (8 أحرف على الأقل):`, genPassword());
    if (!pw) return;
    try {
      await call({ action: 'reset_password', user_id: a.id, password: pw });
      setIssued({ login_id: a.login_id, password: pw });
      toast.success('تم تغيير كلمة المرور');
    } catch (err) { toast.error((err as Error).message); }
  };

  const toggleDisabled = async (a: Account) => {
    try {
      await call({ action: 'set_disabled', user_id: a.id, disabled: !a.disabled });
      setRows((r) => r.map((x) => (x.id === a.id ? { ...x, disabled: !a.disabled } : x)));
      toast.success(a.disabled ? 'تم تفعيل الحساب' : 'تم إيقاف الحساب');
    } catch (err) { toast.error((err as Error).message); }
  };

  const remove = async (a: Account) => {
    if (!confirm(`حذف حساب ${a.login_id} نهائياً؟`)) return;
    try {
      await call({ action: 'delete', user_id: a.id });
      setRows((r) => r.filter((x) => x.id !== a.id));
      toast.success('تم حذف الحساب');
    } catch (err) { toast.error((err as Error).message); }
  };

  const set = (k: keyof typeof emptyForm, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const field = 'w-full rounded-lg border px-3 py-2 text-sm outline-none';
  const fieldStyle = { borderColor: 'var(--a-border)', background: 'var(--a-surface)' };

  return (
    <div className="space-y-5">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النظام · الحسابات</p>
          <h1>حسابات العملاء والموظفين</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>
            التسجيل الذاتي مغلق. أنشئ حسابات العملاء هنا وأرسل لهم اسم المستخدم وكلمة المرور للدخول من بوابة العملاء.
          </p>
        </div>
        <button onClick={() => { setForm({ ...emptyForm, password: genPassword() }); setOpen(true); }} className="a-btn a-btn-palm">
          <Plus className="w-4 h-4" /> حساب جديد
        </button>
      </header>

      {issued && (
        <div className="rounded-xl border p-4 text-sm" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold">بيانات الدخول — انسخها وأرسلها للعميل الآن (لن تظهر مرة أخرى)</p>
              <p className="mt-2" dir="ltr">Username: <b>{issued.login_id}</b> · Password: <b>{issued.password}</b></p>
              <p className="mt-1 text-xs" style={{ color: 'var(--a-text-muted)' }}>رابط الدخول: {window.location.origin}/portal/login</p>
            </div>
            <div className="flex gap-1">
              <button
                className="a-btn"
                onClick={async () => {
                  await navigator.clipboard.writeText(`بوابة عملاء فحم النخلة\n${window.location.origin}/portal/login\nاسم المستخدم: ${issued.login_id}\nكلمة المرور: ${issued.password}`);
                  toast.success('تم النسخ');
                }}
              ><Copy className="w-4 h-4" /> نسخ</button>
              <button className="a-btn" onClick={() => setIssued(null)} aria-label="إغلاق"><X className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(['customers', 'staff'] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`a-btn ${tab === t ? 'a-btn-palm' : ''}`}>
            {t === 'customers' ? 'العملاء' : 'الموظفون والمسؤولون'}
          </button>
        ))}
        <div className="flex flex-1 items-center gap-2 rounded-lg border px-3 py-2" style={fieldStyle}>
          <Search className="h-4 w-4 opacity-60" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث بالاسم أو اسم المستخدم أو الجوال…" className="w-full bg-transparent outline-none text-sm" />
        </div>
      </div>

      <div className="rounded-xl border overflow-x-auto" style={fieldStyle}>
        {loading ? (
          <div className="p-10 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            <Users className="h-6 w-6 mx-auto mb-2 opacity-60" /> لا توجد حسابات
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead style={{ background: 'var(--a-surface-2)' }}>
              <tr className="text-right">
                <th className="px-3 py-2 font-medium">اسم المستخدم</th>
                <th className="px-3 py-2 font-medium">الاسم</th>
                <th className="px-3 py-2 font-medium">الجوال</th>
                <th className="px-3 py-2 font-medium">الدور</th>
                <th className="px-3 py-2 font-medium">آخر دخول</th>
                <th className="px-3 py-2 font-medium">الحالة</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className="border-t" style={{ borderColor: 'var(--a-border)' }}>
                  <td className="px-3 py-2 font-mono" dir="ltr">{a.login_id}</td>
                  <td className="px-3 py-2">{a.full_name}{a.company_name ? <span className="block text-xs opacity-70">{a.company_name}</span> : null}</td>
                  <td className="px-3 py-2" dir="ltr">{a.phone}</td>
                  <td className="px-3 py-2">{a.roles.filter((r) => r !== 'user').map((r) => ROLE_LABEL[r] ?? r).join('، ') || 'مستخدم'}</td>
                  <td className="px-3 py-2 text-xs">{a.last_sign_in_at ? new Date(a.last_sign_in_at).toLocaleString('ar-SA') : '—'}</td>
                  <td className="px-3 py-2">{a.disabled ? <span className="a-pill a-pill-rose">موقوف</span> : <span className="a-pill a-pill-green">نشط</span>}</td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">
                      <button title="تغيير كلمة المرور" className="a-btn" onClick={() => resetPassword(a)}><KeyRound className="w-4 h-4" /></button>
                      {!a.is_self && (
                        <>
                          <button title={a.disabled ? 'تفعيل' : 'إيقاف'} className="a-btn" onClick={() => toggleDisabled(a)}>
                            {a.disabled ? <CheckCircle2 className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                          </button>
                          <button title="حذف" className="a-btn" onClick={() => remove(a)}><Trash2 className="w-4 h-4" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" role="dialog" aria-modal="true" aria-label="حساب جديد">
          <form onSubmit={create} className="w-full max-w-lg space-y-3 rounded-xl border p-5" style={{ ...fieldStyle, background: 'var(--a-surface)' }}>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">إنشاء حساب جديد</h2>
              <button type="button" className="a-btn" onClick={() => setOpen(false)} aria-label="إغلاق"><X className="w-4 h-4" /></button>
            </div>
            <label className="block text-sm">اسم المستخدم (أحرف إنجليزية وأرقام) أو بريد إلكتروني
              <input required dir="ltr" value={form.login_id} onChange={(e) => set('login_id', e.target.value)} className={field} style={fieldStyle} placeholder="CUST1001" />
            </label>
            <label className="block text-sm">الاسم الكامل
              <input required value={form.full_name} onChange={(e) => set('full_name', e.target.value)} className={field} style={fieldStyle} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">الجوال
                <input dir="ltr" value={form.phone} onChange={(e) => set('phone', e.target.value)} className={field} style={fieldStyle} placeholder="05xxxxxxxx" />
              </label>
              <label className="block text-sm">الشركة / المؤسسة
                <input value={form.company_name} onChange={(e) => set('company_name', e.target.value)} className={field} style={fieldStyle} />
              </label>
            </div>
            <label className="block text-sm">نوع الحساب
              <select value={form.role} onChange={(e) => set('role', e.target.value)} className={field} style={fieldStyle}>
                {CREATABLE.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </label>
            <label className="block text-sm">كلمة المرور (8 أحرف على الأقل)
              <div className="flex gap-2">
                <input required minLength={8} dir="ltr" value={form.password} onChange={(e) => set('password', e.target.value)} className={field} style={fieldStyle} />
                <button type="button" className="a-btn" onClick={() => set('password', genPassword())}>توليد</button>
              </div>
            </label>
            <button disabled={saving} className="a-btn a-btn-palm w-full justify-center">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />} إنشاء الحساب
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
