import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  Copy,
  CreditCard,
  Landmark,
  MessageCircle,
  Receipt,
  Search,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import { loadRecentOrders, type RecentOrder } from '@/lib/recentOrders';
import { waLink } from '@/lib/brand';

type PaymentRow = {
  id: string;
  ref: string;
  createdAt: string;
  method: 'cash_on_delivery' | 'bank_transfer' | 'moyasar';
  amount: number;
  status: 'paid' | 'pending' | 'cod';
  city: string;
  source: 'cloud' | 'local';
};

type FilterTab = 'all' | 'paid' | 'pending' | 'cod';

const METHOD_LABEL: Record<PaymentRow['method'], string> = {
  cash_on_delivery: 'الدفع عند الاستلام',
  bank_transfer: 'تحويل بنكي',
  moyasar: 'مدى / بطاقة إلكترونية',
};

const STATUS_META: Record<PaymentRow['status'], { label: string; cls: string }> = {
  paid: { label: 'مدفوع', cls: 'a-pill-green' },
  pending: { label: 'بانتظار تأكيد التحويل', cls: 'a-pill-gold' },
  cod: { label: 'عند الاستلام', cls: 'a-pill' },
};

const BANK_DETAILS = {
  beneficiary: 'شركة فحم النخلة التجارية',
  bank: 'البنك الأهلي السعودي (SNB)',
  cr: '7011423162',
  vat: '314632743400003',
  ibanDisplay: 'SA03 1000 0000 0000 0000 0000',
  city: 'جدة — المملكة العربية السعودية',
};

const fmtSAR = new Intl.NumberFormat('ar-SA', { maximumFractionDigits: 2 });

function mapRecentOrderToPayment(o: RecentOrder): PaymentRow {
  const method = o.paymentMethod ?? 'cash_on_delivery';
  const status: PaymentRow['status'] =
    method === 'moyasar' ? 'paid' : method === 'bank_transfer' ? 'pending' : 'cod';
  return {
    id: `local-${o.ref}`,
    ref: o.ref,
    createdAt: o.createdAt,
    method,
    amount: Number(o.total || 0),
    status,
    city: o.city || 'جدة',
    source: 'local',
  };
}

export default function PortalPayments() {
  const { user } = useAuth();
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const localRows = loadRecentOrders().map(mapRecentOrderToPayment);

    async function load() {
      if (!isSupabaseConfigured || !user?.id) {
        if (active) {
          setRows(localRows);
          setLoading(false);
        }
        return;
      }

      try {
        const { data } = await supabase
          .from('orders')
          .select('id, created_at, grand_total_sar, status, payment_method, city')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(50);

        const cloudRows: PaymentRow[] = ((data ?? []) as Array<{
          id: string;
          created_at: string;
          grand_total_sar: number | null;
          status: string | null;
          payment_method?: string | null;
          city?: string | null;
        }>).map((o) => {
          const method =
            o.payment_method === 'bank_transfer' || o.payment_method === 'moyasar'
              ? o.payment_method
              : 'cash_on_delivery';
          const isPaid = o.status === 'delivered' || o.status === 'paid' || o.status === 'completed';
          const status: PaymentRow['status'] = isPaid
            ? 'paid'
            : method === 'bank_transfer'
              ? 'pending'
              : 'cod';
          return {
            id: o.id,
            ref: o.id.slice(0, 8).toUpperCase(),
            createdAt: o.created_at,
            method,
            amount: Number(o.grand_total_sar ?? 0),
            status,
            city: o.city || 'جدة',
            source: 'cloud',
          };
        });

        const seen = new Set(cloudRows.map((r) => r.ref));
        const merged = [...cloudRows, ...localRows.filter((r) => !seen.has(r.ref))];
        if (active) setRows(merged);
      } catch {
        if (active) setRows(localRows);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== 'all' && r.status !== filter) return false;
      if (!q) return true;
      return (
        r.ref.toLowerCase().includes(q) ||
        r.city.toLowerCase().includes(q) ||
        METHOD_LABEL[r.method].toLowerCase().includes(q)
      );
    });
  }, [rows, filter, query]);

  const totals = useMemo(() => {
    const paid = rows.filter((r) => r.status === 'paid').reduce((s, r) => s + r.amount, 0);
    const pending = rows.filter((r) => r.status === 'pending').reduce((s, r) => s + r.amount, 0);
    const cod = rows.filter((r) => r.status === 'cod').reduce((s, r) => s + r.amount, 0);
    return { paid, pending, cod, count: rows.length };
  }, [rows]);

  const copyValue = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(key);
      toast.success(`تم نسخ ${label}`);
      setTimeout(() => setCopiedField((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      toast.error('تعذر النسخ التلقائي');
    }
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>المدفوعات والتحويلات البنكية</h1>
          <p>تابع سجل مدفوعاتك وحالة الحوالات البنكية وأرسل إيصال التحويل لتأكيد الشحن فوراً.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/portal/invoices" className="a-btn a-btn-ghost">
            <Receipt className="w-4 h-4" />
            الفواتير الضريبية
          </Link>
          <a
            href={waLink('مرحباً فحم النخلة، أرغب بإرسال إيصال تحويل بنكي لتأكيد طلبي.')}
            target="_blank"
            rel="noopener noreferrer"
            className="a-btn"
          >
            <MessageCircle className="w-4 h-4" />
            تأكيد حوالة عبر واتساب
          </a>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="a-metric">
          <div className="a-metric-label">إجمالي المدفوعات المؤكدة</div>
          <div className="a-metric-value" style={{ color: 'var(--a-palm)' }}>
            {fmtSAR.format(totals.paid)} ر.س
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            {totals.count} عملية مسجلة
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">حوالات بانتظار التأكيد</div>
          <div className="a-metric-value" style={{ color: 'var(--a-gold-2)' }}>
            {fmtSAR.format(totals.pending)} ر.س
          </div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            تُفعّل خلال 15 دقيقة بعد الإيصال
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">مستحقات الدفع عند الاستلام</div>
          <div className="a-metric-value">{fmtSAR.format(totals.cod)} ر.س</div>
          <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
            نقداً أو عبر شبكة مدى مع المندوب
          </div>
        </div>
      </div>

      {/* Official Bank Transfer Card */}
      <section className="a-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
              style={{ background: 'var(--a-soft)', color: 'var(--a-palm)' }}
            >
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="a-display text-lg">بيانات التحويل البنكي الرسمي</h2>
              <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                لطلبات الجملة والشركات — يرجى إرفاق رقم الطلب في وصف الحوالة.
              </p>
            </div>
          </div>
          <span className="a-pill a-pill-green">حساب تجاري معتمد</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          {[
            { key: 'beneficiary', label: 'اسم المستفيد', value: BANK_DETAILS.beneficiary, dir: 'rtl' as const },
            { key: 'bank', label: 'البنك', value: BANK_DETAILS.bank, dir: 'rtl' as const },
            { key: 'cr', label: 'السجل التجاري', value: BANK_DETAILS.cr, dir: 'ltr' as const },
            { key: 'vat', label: 'الرقم الضريبي (VAT)', value: BANK_DETAILS.vat, dir: 'ltr' as const },
          ].map((item) => (
            <div
              key={item.key}
              className="rounded-xl p-3 border flex items-start justify-between gap-2"
              style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
            >
              <div className="min-w-0">
                <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                  {item.label}
                </div>
                <div className="font-semibold text-xs sm:text-sm mt-0.5 truncate" dir={item.dir}>
                  {item.value}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyValue(item.key, item.value, item.label)}
                className="a-icon-btn shrink-0"
                aria-label={`نسخ ${item.label}`}
              >
                {copiedField === item.key ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t text-xs" style={{ borderColor: 'var(--a-border)', color: 'var(--a-text-muted)' }}>
          <span>لطلب رقم الآيبان المعتمد لعقود التوريد والفواتير الضريبية، تواصل مباشرة مع قسم المالية.</span>
          <a
            href={waLink('مرحباً قسم المالية في فحم النخلة، أرجو تزويدي برقم الآيبان المعتمد للتحويل البنكي.')}
            target="_blank"
            rel="noopener noreferrer"
            className="a-btn a-btn-ghost a-btn-sm"
          >
            <Wallet className="w-3.5 h-3.5" />
            طلب رقم الآيبان الرسمي
          </a>
        </div>
      </section>

      {/* Payments Ledger */}
      <section className="a-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="a-segmented" role="tablist" aria-label="تصفية المدفوعات">
            {(
              [
                ['all', 'الكل'],
                ['paid', 'مدفوع'],
                ['pending', 'بانتظار التأكيد'],
                ['cod', 'عند الاستلام'],
              ] as [FilterTab, string][]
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
              placeholder="ابحث برقم الطلب أو المدينة..."
              className="a-input ps-9"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            جارٍ تحميل سجل المدفوعات...
          </div>
        ) : filtered.length === 0 ? (
          <div className="a-empty">
            <div className="a-empty-icon">
              <CreditCard className="w-5 h-5" />
            </div>
            <h3>لا توجد عمليات دفع مطابقة</h3>
            <p>عند إتمام أول طلب ستظهر جميع تفاصيل الدفع وإيصالات الحوالات هنا تلقائياً.</p>
            <Link to="/portal/catalog" className="a-btn">
              تصفح المنتجات
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <th>رقم المرجع</th>
                  <th>التاريخ</th>
                  <th>طريقة الدفع</th>
                  <th>المدينة</th>
                  <th>المبلغ</th>
                  <th>الحالة</th>
                  <th>إجراء</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => {
                  const st = STATUS_META[row.status];
                  return (
                    <tr key={row.id}>
                      <td className="font-mono font-semibold" dir="ltr">
                        {row.ref}
                      </td>
                      <td className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                        {new Date(row.createdAt).toLocaleDateString('ar-SA')}
                      </td>
                      <td>{METHOD_LABEL[row.method]}</td>
                      <td>{row.city}</td>
                      <td className="font-semibold tabular-nums" dir="ltr">
                        {fmtSAR.format(row.amount)} SAR
                      </td>
                      <td>
                        <span className={`a-pill ${st.cls}`}>{st.label}</span>
                      </td>
                      <td>
                        {row.status === 'pending' ? (
                          <a
                            href={waLink(`مرحباً، أرفق لكم إيصال التحويل البنكي للطلب رقم ${row.ref} بمبلغ ${fmtSAR.format(row.amount)} ر.س.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="a-btn a-btn-ghost a-btn-sm"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            إرسال الإيصال
                          </a>
                        ) : (
                          <Link to="/portal/invoices" className="a-btn a-btn-ghost a-btn-sm">
                            <Receipt className="w-3.5 h-3.5" />
                            الفاتورة
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
