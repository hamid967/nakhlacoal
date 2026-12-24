import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Plus, Eye, RotateCcw, Download } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { exportQuoteToPdf } from '@/lib/exportQuotePdf';
import { toast } from '@/hooks/use-toast';

const statusTint: Record<string, string> = {
  new: 'amber', contacted: 'blue', preparing: 'gold', shipped: 'violet',
  delivered: 'green', completed: 'green', cancelled: 'rose',
};

interface PortalOrderRow {
  id: string;
  unit_price_sar?: number | null;
  quantity?: number | null;
  subtotal_sar?: number | null;
  vat_amount_sar?: number | null;
  grand_total_sar?: number | null;
  contact_name?: string | null;
  phone?: string | null;
  email?: string | null;
  company_name?: string | null;
  city?: string | null;
  product_type?: string | null;
  unit?: string | null;
  status: string;
  created_at: string;
}

async function downloadOrderPdf(o: PortalOrderRow) {
  try {
    const unitPrice = Number(o.unit_price_sar || 0);
    const qty = Number(o.quantity || 0);
    const subtotal = Number(o.subtotal_sar ?? qty * unitPrice);
    const vat = Number(o.vat_amount_sar ?? subtotal * 0.15);
    const total = Number(o.grand_total_sar ?? subtotal + vat);
    await exportQuoteToPdf({
      customer: {
        name: o.contact_name || '',
        phone: o.phone || '',
        email: o.email || undefined,
        company: o.company_name || undefined,
        city: o.city || undefined,
      },
      items: [{
        slug: o.product_type || 'order',
        qty, unit: (o.unit as 'kg' | 'carton' | 'ton') || 'kg',
        unitPrice, lineTotal: subtotal,
      }],
      subtotal, vat, total,
      createdAt: new Date(o.created_at).getTime(),
      quoteId: o.id,
    }, `palm-charcoal-order-${String(o.id).slice(0, 8)}.pdf`);
  } catch (e) {
    toast({ title: 'تعذّر إنشاء الملف', description: String((e as Error).message || e), variant: 'destructive' });
  }
}


export default function PortalOrders() {
  const { user } = useAuth();
  const [rows, setRows] = useState<PortalOrderRow[]>([]);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<string>('');

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase.from('orders').select('*')
        .eq('user_id', user.id).order('created_at', { ascending: false });
      setRows(data || []);
    })();
  }, [user]);

  const filtered = useMemo(() => rows.filter((r) =>
    (!status || r.status === status) &&
    (!q || `${r.product_type} ${r.company_name} ${r.id}`.toLowerCase().includes(q.toLowerCase()))
  ), [rows, q, status]);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] tracking-[0.3em]" style={{ color: 'var(--a-text-muted)' }}>CUSTOMER · ORDERS</p>
          <h1 className="a-display text-4xl md:text-5xl mt-1">طلباتي</h1>
        </div>
        <Link to="/portal/orders/new" className="a-btn a-btn-palm"><Plus className="w-4 h-4" /> طلب جديد</Link>
      </header>

      <div className="a-card p-5 space-y-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3" style={{ color: 'var(--a-text-muted)' }} />
            <input className="a-input ps-9" placeholder="ابحث في طلباتي…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="a-input max-w-[200px]" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">كل الحالات</option>
            {['new','contacted','preparing','shipped','delivered','cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-start" style={{ color: 'var(--a-text-muted)' }}>
                <th className="text-start py-2">رقم الطلب</th>
                <th className="text-start py-2">التاريخ</th>
                <th className="text-start py-2">المنتج</th>
                <th className="text-start py-2">الكمية</th>
                <th className="text-start py-2">الحالة</th>
                <th className="text-start py-2">إجراء</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o, i) => (
                <motion.tr key={o.id}
                  initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
                  className="border-t" style={{ borderColor: 'var(--a-border)' }}>
                  <td className="py-3 font-mono text-xs">#{o.id.slice(0, 8)}</td>
                  <td className="py-3">{new Date(o.created_at).toLocaleDateString('ar-SA')}</td>
                  <td className="py-3">{o.product_type}</td>
                  <td className="py-3">{o.quantity} {o.unit}</td>
                  <td className="py-3"><span className={`a-pill a-pill-${statusTint[o.status] || 'amber'}`}>{o.status}</span></td>
                  <td className="py-3">
                    <div className="flex gap-2">
                      <Link to={`/portal/orders/${o.id}`} className="a-btn a-btn-ghost" title="عرض"><Eye className="w-3.5 h-3.5" /></Link>
                      <Link to="/portal/orders/new" className="a-btn a-btn-ghost" title="إعادة الطلب"><RotateCcw className="w-3.5 h-3.5" /></Link>
                      <button onClick={() => downloadOrderPdf(o)} className="a-btn a-btn-ghost" title="تحميل PDF" aria-label="تحميل الفاتورة PDF"><Download className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </motion.tr>
              ))}
              {!filtered.length && (
                <tr><td colSpan={6} className="py-10 text-center" style={{ color: 'var(--a-text-muted)' }}>لا توجد طلبات.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
