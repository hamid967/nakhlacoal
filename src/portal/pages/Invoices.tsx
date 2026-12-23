import { useEffect, useMemo, useState } from 'react';
import { Receipt, Printer, Search, MessageCircle, X, FileCheck2, Calendar, Building2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { BrandLogo } from '@/components/BrandLogo';

type InvoiceLine = {
  description: string;
  qty: number;
  unitPrice: number;
};

type PortalInvoice = {
  id: string;
  invoiceNo: string;
  orderNo: string;
  date: string;
  customerName: string;
  city: string;
  status: 'paid' | 'pending' | 'issued';
  subtotal: number;
  vat: number;
  total: number;
  lines: InvoiceLine[];
};

const SELLER_INFO = {
  name: 'شركة فحم النخلة التجارية',
  nameEn: 'Palm Charcoal Trading Co.',
  cr: '7011423162',
  vat: '314632743400003',
  city: 'جدة — المملكة العربية السعودية',
  phone: '+966 54 006 0085',
  email: 'nakhlacoal@gmail.com',
};

const STATUS_META: Record<PortalInvoice['status'], { label: string; cls: string }> = {
  paid: { label: 'مدفوعة', cls: 'a-pill-green' },
  issued: { label: 'صادرة', cls: 'a-pill-blue' },
  pending: { label: 'بانتظار السداد', cls: 'a-pill-amber' },
};

function readLocalOrderInvoices(customerName: string): PortalInvoice[] {
  try {
    const raw = localStorage.getItem('palm-recent-orders-v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Array<{
      id?: string;
      orderNumber?: string;
      createdAt?: string;
      total?: number;
      city?: string;
      status?: string;
      items?: Array<{ name?: string; qty?: number; price?: number }>;
    }>;
    if (!Array.isArray(parsed)) return [];
    return parsed.map((o, idx) => {
      const total = Number(o.total) || 0;
      const subtotal = +(total / 1.15).toFixed(2);
      const vat = +(total - subtotal).toFixed(2);
      const orderNo = o.orderNumber || o.id || `ORD-${1000 + idx}`;
      const lines: InvoiceLine[] =
        Array.isArray(o.items) && o.items.length > 0
          ? o.items.map((it) => ({
              description: it.name || 'منتج فحم النخلة',
              qty: Number(it.qty) || 1,
              unitPrice: Number(it.price) || subtotal,
            }))
          : [{ description: 'طلب منتجات فحم النخلة', qty: 1, unitPrice: subtotal }];
      return {
        id: `local-${orderNo}`,
        invoiceNo: `INV-${orderNo.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`,
        orderNo,
        date: o.createdAt || new Date().toISOString(),
        customerName,
        city: o.city || 'جدة',
        status: o.status === 'delivered' || o.status === 'paid' ? 'paid' : 'issued',
        subtotal,
        vat,
        total,
        lines,
      };
    });
  } catch {
    return [];
  }
}

export default function PortalInvoices() {
  const { user } = useAuth();
  const [invoices, setInvoices] = useState<PortalInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PortalInvoice['status']>('all');
  const [selected, setSelected] = useState<PortalInvoice | null>(null);

  const displayName = user?.email?.split('@')[0] || 'عميل فحم النخلة';

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const localList = readLocalOrderInvoices(displayName);
      const merged: PortalInvoice[] = [...localList];

      if (user?.id) {
        try {
          const { data } = await supabase
            .from('orders')
            .select('id, order_number, created_at, total_sar, status, customer_name, city, product_type, quantity, unit')
            .or(`user_id.eq.${user.id}${user.email ? `,email.eq.${user.email}` : ''}`)
            .order('created_at', { ascending: false })
            .limit(40);

          if (data && Array.isArray(data)) {
            for (const row of data as Array<Record<string, unknown>>) {
              const total = Number(row.total_sar) || 0;
              const subtotal = +(total / 1.15).toFixed(2);
              const vat = +(total - subtotal).toFixed(2);
              const orderNo = String(row.order_number || row.id || '').slice(0, 14);
              const qty = Number(row.quantity) || 1;
              const unitPrice = qty > 0 ? +(subtotal / qty).toFixed(2) : subtotal;
              const rowStatus = String(row.status || 'issued').toLowerCase();
              const status: PortalInvoice['status'] =
                rowStatus === 'paid' || rowStatus === 'delivered' || rowStatus === 'completed'
                  ? 'paid'
                  : rowStatus === 'pending'
                    ? 'pending'
                    : 'issued';
              merged.push({
                id: String(row.id),
                invoiceNo: `ZATCA-${orderNo.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`,
                orderNo,
                date: String(row.created_at || new Date().toISOString()),
                customerName: String(row.customer_name || displayName),
                city: String(row.city || 'جدة'),
                status,
                subtotal,
                vat,
                total,
                lines: [
                  {
                    description: `${String(row.product_type || 'فحم النخلة الفاخر')} (${String(row.unit || 'كرتون')})`,
                    qty,
                    unitPrice,
                  },
                ],
              });
            }
          }
        } catch {
          /* Keep local invoices when Supabase orders are unavailable */
        }
      }

      if (active) {
        setInvoices(merged);
        setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user?.id, user?.email, displayName]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNo.toLowerCase().includes(q) ||
        inv.orderNo.toLowerCase().includes(q) ||
        inv.city.toLowerCase().includes(q)
      );
    });
  }, [invoices, query, statusFilter]);

  const totals = useMemo(() => {
    const totalSum = invoices.reduce((s, i) => s + i.total, 0);
    const vatSum = invoices.reduce((s, i) => s + i.vat, 0);
    const paidCount = invoices.filter((i) => i.status === 'paid').length;
    return { totalSum, vatSum, paidCount };
  }, [invoices]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header print:hidden">
        <div>
          <h1>الفواتير الضريبية (ZATCA)</h1>
          <p>استعرض واطبع فواتيرك الضريبية المعتمدة بنسبة 15% أو شاركها مباشرة مع فريق المحاسبة.</p>
        </div>
        <a
          href={`https://wa.me/966540060085?text=${encodeURIComponent('مرحباً فحم النخلة، أرغب بطلب نسخة مختومة من فواتيري الضريبية.')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="a-btn"
        >
          <MessageCircle className="w-4 h-4" />
          طلب فاتورة مختومة
        </a>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 print:hidden">
        <div className="a-metric">
          <div className="a-metric-label">إجمالي الفواتير</div>
          <div className="a-metric-value">{invoices.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
            مدفوعة: {totals.paidCount}
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">إجمالي المبالغ (شامل الضريبة)</div>
          <div className="a-metric-value">{totals.totalSum.toLocaleString('ar-SA', { maximumFractionDigits: 2 })} ر.س</div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">ضريبة القيمة المضافة (15%)</div>
          <div className="a-metric-value">{totals.vatSum.toLocaleString('ar-SA', { maximumFractionDigits: 2 })} ر.س</div>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between print:hidden">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" style={{ color: 'var(--a-text-muted)' }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم الفاتورة أو رقم الطلب…"
            className="a-input ps-9"
          />
        </div>
        <div className="a-segmented">
          {([
            { id: 'all', label: 'الكل' },
            { id: 'paid', label: 'مدفوعة' },
            { id: 'issued', label: 'صادرة' },
            { id: 'pending', label: 'معلّقة' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table / Empty state */}
      {loading ? (
        <div className="a-card p-6 space-y-3 print:hidden">
          <div className="a-skeleton h-8 w-full" />
          <div className="a-skeleton h-12 w-full" />
          <div className="a-skeleton h-12 w-full" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="a-empty print:hidden">
          <div className="a-empty-icon">
            <Receipt className="w-5 h-5" />
          </div>
          <h3>لا توجد فواتير مطابقة حالياً</h3>
          <p>تصدر الفواتير الضريبية تلقائياً فور تأكيد أي طلب من المتجر أو بوابة الجملة.</p>
          <a href="/products" className="a-btn">
            تصفح المنتجات وإنشاء طلب
          </a>
        </div>
      ) : (
        <div className="a-card overflow-x-auto print:hidden">
          <table className="a-table">
            <thead>
              <tr>
                <th>رقم الفاتورة</th>
                <th>رقم الطلب</th>
                <th>التاريخ</th>
                <th>الإجمالي</th>
                <th>الحالة</th>
                <th className="text-end">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inv) => {
                const st = STATUS_META[inv.status];
                return (
                  <tr key={inv.id}>
                    <td className="font-mono font-semibold">{inv.invoiceNo}</td>
                    <td className="font-mono text-xs" style={{ color: 'var(--a-text-muted)' }}>
                      {inv.orderNo}
                    </td>
                    <td className="whitespace-nowrap">
                      {new Date(inv.date).toLocaleDateString('ar-SA', { dateStyle: 'medium' })}
                    </td>
                    <td className="font-semibold whitespace-nowrap">{inv.total.toFixed(2)} ر.س</td>
                    <td>
                      <span className={`a-pill ${st.cls}`}>{st.label}</span>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        onClick={() => setSelected(inv)}
                        className="a-btn a-btn-ghost a-btn-sm"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        معاينة وطباعة
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Printable Tax Invoice Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 overflow-y-auto print:static print:bg-transparent print:p-0">
          <div
            className="a-card w-full max-w-2xl p-5 sm:p-7 space-y-5 my-auto print:border-0 print:shadow-none print:max-w-none"
            role="dialog"
            aria-modal="true"
            aria-label={`فاتورة ضريبية ${selected.invoiceNo}`}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--a-border)' }}>
              <div className="flex items-center gap-3">
                <BrandLogo alt="فحم النخلة" className="w-12 h-12 rounded-xl object-contain" />
                <div>
                  <h2 className="a-display text-lg">{SELLER_INFO.name}</h2>
                  <p className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                    {SELLER_INFO.nameEn} · {SELLER_INFO.city}
                  </p>
                  <p className="text-[11px] font-mono mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                    س.ت: {SELLER_INFO.cr} · الرقم الضريبي: {SELLER_INFO.vat}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="a-icon-btn print:hidden"
                aria-label="إغلاق المعاينة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs p-3.5 rounded-xl" style={{ background: 'var(--a-surface-2)' }}>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <FileCheck2 className="w-3.5 h-3.5" style={{ color: 'var(--a-palm)' }} />
                  فاتورة ضريبية مبسطة
                </div>
                <div>رقم الفاتورة: <strong className="font-mono">{selected.invoiceNo}</strong></div>
                <div>رقم الطلب: <strong className="font-mono">{selected.orderNo}</strong></div>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Building2 className="w-3.5 h-3.5" style={{ color: 'var(--a-palm)' }} />
                  بيانات العميل
                </div>
                <div>العميل: <strong>{selected.customerName}</strong></div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {new Date(selected.date).toLocaleDateString('ar-SA', { dateStyle: 'long' })} · {selected.city}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto border rounded-xl" style={{ borderColor: 'var(--a-border)' }}>
              <table className="a-table">
                <thead>
                  <tr>
                    <th>البيان</th>
                    <th>الكمية</th>
                    <th>سعر الوحدة</th>
                    <th className="text-end">الإجمالي</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.lines.map((line, i) => (
                    <tr key={i}>
                      <td>{line.description}</td>
                      <td className="font-mono">{line.qty}</td>
                      <td className="font-mono">{line.unitPrice.toFixed(2)} ر.س</td>
                      <td className="text-end font-mono font-semibold">
                        {(line.qty * line.unitPrice).toFixed(2)} ر.س
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="ms-auto w-full sm:w-72 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span style={{ color: 'var(--a-text-muted)' }}>الإجمالي قبل الضريبة</span>
                <span className="font-mono">{selected.subtotal.toFixed(2)} ر.س</span>
              </div>
              <div className="flex justify-between">
                <span style={{ color: 'var(--a-text-muted)' }}>ضريبة القيمة المضافة (15%)</span>
                <span className="font-mono">{selected.vat.toFixed(2)} ر.س</span>
              </div>
              <div className="flex justify-between text-base font-bold pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
                <span>الإجمالي المستحق</span>
                <span className="font-mono" style={{ color: 'var(--a-palm)' }}>
                  {selected.total.toFixed(2)} ر.س
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t print:hidden" style={{ borderColor: 'var(--a-border)' }}>
              <a
                href={`https://wa.me/966540060085?text=${encodeURIComponent(
                  `مرحباً فحم النخلة، استفسار حول الفاتورة الضريبية رقم ${selected.invoiceNo} بقيمة ${selected.total.toFixed(2)} ر.س`,
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="a-btn a-btn-ghost"
              >
                <MessageCircle className="w-4 h-4" />
                مشاركة عبر واتساب
              </a>
              <button type="button" onClick={handlePrint} className="a-btn">
                <Printer className="w-4 h-4" />
                طباعة / حفظ PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
