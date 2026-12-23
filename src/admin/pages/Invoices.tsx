import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { FileText, Plus, Search, Eye, Loader2, X, Download, Printer, CheckCircle2, SlidersHorizontal } from 'lucide-react';
import { buildZatcaQr } from '@/lib/zatca';
import { LuxuryInvoiceTemplate } from '@/components/commerce/LuxuryInvoiceTemplate';
import { exportInvoiceElementToPdf } from '@/lib/exportInvoicePdf';

type Invoice = {
  id: string;
  invoice_no: string;
  issue_date: string;
  due_date: string | null;
  buyer_name: string;
  buyer_vat_number: string | null;
  buyer_address: string | null;
  seller_name: string;
  seller_vat_number: string;
  subtotal_sar: number;
  vat_rate: number;
  vat_amount_sar: number;
  grand_total_sar: number;
  status: 'draft' | 'issued' | 'paid' | 'void';
  qr_payload: string | null;
  notes: string | null;
  order_id: string | null;
  created_at: string;
};
type InvoiceItem = {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price_sar: number;
  line_total_sar: number;
};
type Order = {
  id: string;
  product_type: string;
  quantity: number;
  unit: string;
  unit_price_sar: number | null;
  company_name: string;
  contact_name: string;
  address: string | null;
  city: string | null;
  commercial_register: string | null;
  user_id: string | null;
  created_at: string;
};

const statusColor: Record<string, string> = {
  draft: '#9ca3af',
  issued: '#2563eb',
  paid: '#16a34a',
  void: '#dc2626',
};
const statusLabel: Record<string, string> = {
  draft: 'مسودة',
  issued: 'مُصدرة',
  paid: 'مدفوعة',
  void: 'ملغاة',
};

export default function AdminInvoices() {
  const [rows, setRows] = useState<Invoice[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [sampleOpen, setSampleOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    const [inv, ord] = await Promise.all([
      supabase.from('invoices').select('*').order('created_at', { ascending: false }),
      supabase
        .from('orders')
        .select('id,product_type,quantity,unit,unit_price_sar,company_name,contact_name,address,city,commercial_register,user_id,created_at')
        .order('created_at', { ascending: false })
        .limit(200),
    ]);
    if (inv.error) toast.error(inv.error.message);
    setRows((inv.data as Invoice[]) || []);
    setOrders((ord.data as Order[]) || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          !q ||
          r.invoice_no.toLowerCase().includes(q.toLowerCase()) ||
          r.buyer_name.toLowerCase().includes(q.toLowerCase()),
      ),
    [rows, q],
  );

  const updateStatus = async (inv: Invoice, status: Invoice['status']) => {
    const patch: Partial<Pick<Invoice, 'status' | 'qr_payload'>> = { status };
    if (status === 'issued' && !inv.qr_payload) {
      patch.qr_payload = buildZatcaQr({
        sellerName: inv.seller_name,
        vatNumber: inv.seller_vat_number,
        timestamp: new Date().toISOString(),
        total: Number(inv.grand_total_sar),
        vatAmount: Number(inv.vat_amount_sar),
      });
    }
    const { error } = await supabase.from('invoices').update(patch).eq('id', inv.id);
    if (error) return toast.error(error.message);
    toast.success('تم التحديث');
    load();
  };

  const remove = async (inv: Invoice) => {
    if (!confirm(`حذف الفاتورة ${inv.invoice_no}؟`)) return;
    const { error } = await supabase.from('invoices').delete().eq('id', inv.id);
    if (error) return toast.error(error.message);
    toast.success('تم الحذف');
    setRows((r) => r.filter((x) => x.id !== inv.id));
  };

  return (
    <div className="space-y-5">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">FINANCE</p>
          <h1>الفواتير</h1>
          <p>
            {rows.length} فاتورة · متوافقة مع ZATCA المرحلة الأولى
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/settings?tab=invoice"
            className="a-btn a-btn-ghost"
          >
            <SlidersHorizontal className="h-4 w-4" /> تخصيص القالب والمنشأة
          </Link>
          <button
            type="button"
            onClick={() => setSampleOpen(true)}
            className="a-btn a-btn-ghost"
          >
            <Eye className="h-4 w-4" /> معاينة قالب الفاتورة
          </button>
          <button
            onClick={() => setCreateOpen(true)}
            className="a-btn"
          >
            <Plus className="h-4 w-4" /> فاتورة من طلب
          </button>
        </div>
      </header>

      <div
        className="flex items-center gap-2 rounded-lg border px-3 py-2"
        style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface)' }}
      >
        <Search className="h-4 w-4 opacity-60" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث برقم الفاتورة أو اسم العميل..."
          className="w-full bg-transparent outline-none text-sm"
        />
      </div>

      <div
        className="rounded-xl border overflow-hidden"
        style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface)' }}
      >
        {loading ? (
          <div className="p-10 text-center">
            <Loader2 className="h-5 w-5 animate-spin inline" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            <FileText className="h-6 w-6 mx-auto mb-2 opacity-60" />
            لا توجد فواتير
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead style={{ background: 'var(--a-surface-2)' }}>
              <tr className="text-right">
                <th className="px-3 py-2 font-medium">رقم</th>
                <th className="px-3 py-2 font-medium">التاريخ</th>
                <th className="px-3 py-2 font-medium">العميل</th>
                <th className="px-3 py-2 font-medium">الإجمالي</th>
                <th className="px-3 py-2 font-medium">الضريبة</th>
                <th className="px-3 py-2 font-medium">الحالة</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((i) => (
                <tr key={i.id} className="border-t" style={{ borderColor: 'var(--a-border)' }}>
                  <td className="px-3 py-2 font-mono text-xs">{i.invoice_no}</td>
                  <td className="px-3 py-2">{i.issue_date}</td>
                  <td className="px-3 py-2">{i.buyer_name}</td>
                  <td className="px-3 py-2">{Number(i.grand_total_sar).toFixed(2)} ر.س</td>
                  <td className="px-3 py-2">{Number(i.vat_amount_sar).toFixed(2)}</td>
                  <td className="px-3 py-2">
                    <span
                      className="px-2 py-0.5 rounded text-xs text-white"
                      style={{ background: statusColor[i.status] }}
                    >
                      {statusLabel[i.status]}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => setPreviewId(i.id)}
                        className="p-1.5 rounded hover:bg-black/5"
                        title="معاينة"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {i.status === 'draft' && (
                        <button
                          onClick={() => updateStatus(i, 'issued')}
                          className="p-1.5 rounded hover:bg-blue-500/10 text-blue-600"
                          title="إصدار"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </button>
                      )}
                      {i.status === 'issued' && (
                        <button
                          onClick={() => updateStatus(i, 'paid')}
                          className="px-2 py-1 rounded text-[11px] bg-green-600/10 text-green-700"
                        >
                          تحديد كمدفوعة
                        </button>
                      )}
                      <button
                        onClick={() => remove(i)}
                        className="p-1.5 rounded hover:bg-red-500/10 text-red-600 text-xs"
                        title="حذف"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {createOpen && (
        <CreateFromOrderModal
          orders={orders}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            load();
          }}
        />
      )}

      {previewId && <InvoicePreview id={previewId} onClose={() => setPreviewId(null)} />}
      {sampleOpen && <SampleLuxuryInvoiceModal onClose={() => setSampleOpen(false)} />}
    </div>
  );
}

function CreateFromOrderModal({
  orders,
  onClose,
  onCreated,
}: {
  orders: Order[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [orderId, setOrderId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const order = orders.find((o) => o.id === orderId);

  const create = async () => {
    if (!order) return toast.error('اختر طلبًا');
    setSaving(true);
    const unitPrice = Number(order.unit_price_sar) || 0;
    const { data: inv, error } = await supabase
      .from('invoices')
      .insert({
        order_id: order.id,
        buyer_name: order.company_name,
        buyer_address: [order.address, order.city].filter(Boolean).join('، ') || null,
        buyer_vat_number: order.commercial_register || null,
        customer_user_id: order.user_id,
        status: 'draft',
      })
      .select()
      .single();
    if (error || !inv) {
      setSaving(false);
      return toast.error(error?.message || 'فشل الإنشاء');
    }
    const { error: itemErr } = await supabase.from('invoice_items').insert({
      invoice_id: inv.id,
      description: order.product_type,
      quantity: order.quantity,
      unit: order.unit,
      unit_price_sar: unitPrice,
    });
    setSaving(false);
    if (itemErr) return toast.error(itemErr.message);
    toast.success(`تم إنشاء الفاتورة ${inv.invoice_no}`);
    onCreated();
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl border p-5"
        style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">فاتورة من طلب</h2>
          <button onClick={onClose} className="p-1 rounded hover:bg-black/5">
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="text-xs mb-1 block" style={{ color: 'var(--a-text-muted)' }}>
          اختر الطلب
        </label>
        <select
          value={orderId}
          onChange={(e) => setOrderId(e.target.value)}
          className="w-full rounded-lg border px-3 py-2 text-sm bg-transparent outline-none"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <option value="">— اختر —</option>
          {orders.map((o) => (
            <option key={o.id} value={o.id}>
              {o.company_name} · {o.product_type} · {o.quantity}
              {o.unit}
            </option>
          ))}
        </select>
        {order && (
          <div className="mt-3 text-xs rounded-lg border p-3 space-y-1" style={{ borderColor: 'var(--a-border)' }}>
            <div>العميل: {order.company_name}</div>
            <div>المنتج: {order.product_type}</div>
            <div>
              الكمية: {order.quantity} {order.unit}
            </div>
            <div>سعر الوحدة: {Number(order.unit_price_sar || 0).toFixed(2)} ر.س</div>
            <div className="font-medium">
              الإجمالي قبل الضريبة:{' '}
              {((Number(order.unit_price_sar) || 0) * Number(order.quantity)).toFixed(2)} ر.س
            </div>
          </div>
        )}
        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm border"
            style={{ borderColor: 'var(--a-border)' }}
          >
            إلغاء
          </button>
          <button
            onClick={create}
            disabled={saving || !order}
            className="px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50"
            style={{ background: 'var(--a-accent)', color: '#fff' }}
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            إنشاء
          </button>
        </div>
      </div>
    </div>
  );
}

function SampleLuxuryInvoiceModal({ onClose }: { onClose: () => void }) {
  const [downloading, setDownloading] = useState(false);
  const sampleInvoiceNo = `INV-${new Date().getFullYear()}-0042`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 overflow-y-auto print:static print:bg-transparent print:p-0" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-xl overflow-hidden bg-[#FCFBF7] shadow-2xl max-h-[92vh] overflow-y-auto print:border-0 print:shadow-none print:max-w-none print:max-h-none"
      >
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#0E1A15] text-[#FBF7EC] border-b border-[#C8A45D]/40 print:hidden">
          <div className="text-sm font-semibold">
            معاينة قالب الفاتورة الفاخر — <span className="font-mono text-[#F3D78A]">{sampleInvoiceNo}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#C8A45D] px-3.5 py-2 text-xs font-bold text-[#0B1611] hover:bg-[#DFC17B] transition whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" /> طباعة
            </button>
            <button
              type="button"
              disabled={downloading}
              onClick={async () => {
                setDownloading(true);
                try {
                  await exportInvoiceElementToPdf('admin-sample-luxury-invoice', `${sampleInvoiceNo}.pdf`);
                } finally {
                  setDownloading(false);
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A45D]/60 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4D98E] hover:bg-white/10 disabled:opacity-60 transition whitespace-nowrap"
            >
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              تنزيل PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <LuxuryInvoiceTemplate
          containerId="admin-sample-luxury-invoice"
          invoiceNo={sampleInvoiceNo}
          orderRef="ORD-2026-1042"
          issueDate={new Date().toISOString()}
          status="paid"
          paymentMethodLabel="تحويل بنكي معتمد"
          isAr
          customer={{
            name: 'مجموعة الضيافة الفاخرة للمطاعم',
            company: 'شركة مذاق جدة للتموين التجاري',
            vatNumber: '310482910400003',
            city: 'جدة',
            address: 'طريق الملك عبدالعزيز، حي الشاطئ',
          }}
          items={[
            {
              description: 'فحم النخلة الأصلي — جوز الهند الطبيعي 100%',
              descriptionEn: 'Al-Nakhla Premium 100% Coconut Shell Charcoal',
              quantity: 20,
              unit: 'كرتون',
              unitPrice: 255,
              lineTotal: 5100,
            },
            {
              description: 'فحم النخلة للبخور — سريع الاشتعال (80 قرصاً)',
              descriptionEn: 'Al-Nakhla Quick-Light Incense Charcoal (80 Discs)',
              quantity: 10,
              unit: 'كرتون',
              unitPrice: 45,
              lineTotal: 450,
            },
          ]}
          subtotal={5550}
          shippingFee={0}
          vatRate={0.15}
          vatAmount={832.5}
          grandTotal={6382.5}
          notes="توريد معتمد مع شهادة التحليل المختبري وجودة فحم النخلة الأصلية."
        />
      </div>
    </div>
  );
}

function InvoicePreview({ id, onClose }: { id: string; onClose: () => void }) {
  const [inv, setInv] = useState<Invoice | null>(null);
  const [items, setItems] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    (async () => {
      const [i, it] = await Promise.all([
        supabase.from('invoices').select('*').eq('id', id).single(),
        supabase.from('invoice_items').select('*').eq('invoice_id', id),
      ]);
      const invoice = i.data as Invoice | null;
      setInv(invoice);
      setItems((it.data as InvoiceItem[]) || []);
      setLoading(false);
    })();
  }, [id]);

  const downloadPdf = async () => {
    if (!inv) return;
    setDownloading(true);
    try {
      await exportInvoiceElementToPdf('admin-luxury-invoice-print', `${inv.invoice_no}.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-6 overflow-y-auto print:static print:bg-transparent print:p-0"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl rounded-xl overflow-hidden bg-[#FCFBF7] shadow-2xl max-h-[92vh] overflow-y-auto print:border-0 print:shadow-none print:max-w-none print:max-h-none"
      >
        <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 bg-[#0E1A15] text-[#FBF7EC] border-b border-[#C8A45D]/40 print:hidden">
          <h2 className="text-sm font-semibold">
            معاينة الفاتورة الضريبية {inv ? `— ${inv.invoice_no}` : ''}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#C8A45D] px-3.5 py-2 text-xs font-bold text-[#0B1611] hover:bg-[#DFC17B] transition whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" /> طباعة
            </button>
            <button
              type="button"
              onClick={() => void downloadPdf()}
              disabled={downloading || !inv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#C8A45D]/60 bg-white/5 px-3.5 py-2 text-xs font-semibold text-[#F4D98E] hover:bg-white/10 disabled:opacity-60 transition whitespace-nowrap"
            >
              {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              تنزيل PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-2 hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {loading || !inv ? (
          <div className="p-12 text-center">
            <Loader2 className="h-5 w-5 animate-spin inline text-[#7D6027]" />
          </div>
        ) : (
          <LuxuryInvoiceTemplate
            containerId="admin-luxury-invoice-print"
            invoiceNo={inv.invoice_no}
            orderRef={inv.order_id ? inv.order_id.slice(0, 10).toUpperCase() : undefined}
            issueDate={inv.issue_date || inv.created_at}
            dueDate={inv.due_date}
            status={inv.status}
            isAr
            seller={{
              nameAr: inv.seller_name || 'شركة فحم النخلة التجارية',
              vatNumber: inv.seller_vat_number || '314632743400003',
            }}
            customer={{
              name: inv.buyer_name,
              vatNumber: inv.buyer_vat_number ?? undefined,
              address: inv.buyer_address ?? undefined,
            }}
            items={items.map((it) => ({
              description: it.description,
              quantity: Number(it.quantity),
              unit: it.unit,
              unitPrice: Number(it.unit_price_sar),
              lineTotal: Number(it.line_total_sar),
            }))}
            subtotal={Number(inv.subtotal_sar)}
            vatRate={Number(inv.vat_rate) || 0.15}
            vatAmount={Number(inv.vat_amount_sar)}
            grandTotal={Number(inv.grand_total_sar)}
            qrPayload={inv.qr_payload}
            notes={inv.notes}
          />
        )}
      </div>
    </div>
  );
}
