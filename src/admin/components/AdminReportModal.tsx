import { Download, FileSpreadsheet, Printer, X } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { toast } from 'sonner';

export interface AdminReportOrder {
  id: string;
  created_at?: string;
  company_name?: string;
  contact_name?: string;
  product_type?: string;
  quantity?: number;
  unit?: string;
  city?: string;
  status?: string;
  revenueSar: number;
}

export interface AdminReportLowStock {
  id: string;
  name: string;
  inStockKg: number;
  thresholdKg: number;
}

export interface AdminReportPayload {
  periodLabel: string;
  generatedAt: string;
  totalOrders: number;
  todaysOrders: number;
  pendingOrders: number;
  totalRevenueSar: number;
  totalStockKg: number;
  pendingQuotesCount: number;
  byStatus: Record<string, number>;
  topProducts: { name: string; kg: number }[];
  lowStockItems: AdminReportLowStock[];
  orders: AdminReportOrder[];
}

const STATUS_AR: Record<string, string> = {
  new: 'جديد',
  contacted: 'تم التواصل',
  confirmed: 'مؤكد',
  shipped: 'تم الشحن',
  completed: 'مكتمل',
  cancelled: 'ملغي',
};

/** Escapes CSV cell values and neutralizes spreadsheet formula injection. */
function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = value == null ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadAdminCsvReport(payload: AdminReportPayload): void {
  const headers = [
    'رقم الطلب',
    'التاريخ',
    'العميل / المنشأة',
    'المنتج',
    'الكمية',
    'الوحدة',
    'المدينة',
    'الحالة',
    'القيمة التقديرية (ر.س)',
  ];

  const rows = payload.orders.map((o) => [
    o.id.slice(0, 8).toUpperCase(),
    o.created_at ? new Date(o.created_at).toLocaleDateString('ar-SA') : '',
    o.company_name || o.contact_name || '—',
    o.product_type || '—',
    o.quantity ?? 0,
    o.unit || '',
    o.city || '—',
    STATUS_AR[o.status || 'new'] || o.status || '',
    Math.round(o.revenueSar),
  ]);

  const summaryBlock = [
    ['تقرير عمليات فحم النخلة', payload.periodLabel],
    ['تاريخ الإصدار', payload.generatedAt],
    ['إجمالي الطلبات', payload.totalOrders],
    ['طلبات اليوم', payload.todaysOrders],
    ['طلبات معلقة', payload.pendingOrders],
    ['إجمالي الإيرادات التقديرية (ر.س)', Math.round(payload.totalRevenueSar)],
    ['إجمالي المخزون (كجم)', Math.round(payload.totalStockKg)],
    ['عروض سعر بانتظار المراجعة', payload.pendingQuotesCount],
    [],
    headers,
    ...rows,
  ];

  const csvBody = summaryBlock.map((line) => line.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([`\uFEFF${csvBody}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const dateTag = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `palm-charcoal-report-${dateTag}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  toast.success('تم تحميل ملف التقرير (CSV) بنجاح');
}

interface AdminReportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  payload: AdminReportPayload;
}

export function AdminReportModal({ open, onOpenChange, payload }: AdminReportModalProps) {
  const fmt = (n: number) => Math.round(n).toLocaleString('ar-SA');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-3xl max-h-[90vh] overflow-y-auto bg-white text-slate-900 p-0 border-slate-200 print:shadow-none print:border-0"
        dir="rtl"
      >
        {/* Screen-only toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-6 py-4 text-white print:hidden">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FileSpreadsheet className="h-4 w-4 text-emerald-400" aria-hidden />
            <span>تصدير التقرير التنفيذي — {payload.periodLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadAdminCsvReport(payload)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              <span>تحميل CSV (Excel)</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-amber-400 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" aria-hidden />
              <span>طباعة / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-lg p-1.5 hover:bg-white/10"
              aria-label="إغلاق"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Executive Summary */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
            <div>
              <h2 className="text-xl font-bold text-slate-950">تقرير العمليات والمبيعات — فحم النخلة</h2>
              <p className="mt-1 text-xs text-slate-600">
                مؤسسة محمد عبدالله محمد باعشن التجارية · جدة، المملكة العربية السعودية
              </p>
            </div>
            <div className="text-end text-xs text-slate-600 space-y-0.5">
              <div className="font-semibold text-slate-900">النطاق: {payload.periodLabel}</div>
              <div>الإصدار: {payload.generatedAt}</div>
            </div>
          </div>

          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: 'إجمالي الطلبات', value: fmt(payload.totalOrders) },
              { label: 'طلبات اليوم', value: fmt(payload.todaysOrders) },
              { label: 'طلبات معلقة', value: fmt(payload.pendingOrders) },
              { label: 'الإيرادات التقديرية', value: `${fmt(payload.totalRevenueSar)} ر.س` },
              { label: 'إجمالي المخزون', value: `${fmt(payload.totalStockKg)} كجم` },
              { label: 'عروض سعر معلقة', value: fmt(payload.pendingQuotesCount) },
            ].map((kpi) => (
              <div key={kpi.label} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">{kpi.label}</div>
                <div className="mt-1 text-lg font-bold tabular-nums text-slate-950">{kpi.value}</div>
              </div>
            ))}
          </div>

          {/* Status Breakdown & Top Products */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-bold text-slate-700">توزيع حالات الطلبات</h3>
              <table className="w-full border-collapse text-xs">
                <tbody>
                  {Object.entries(STATUS_AR).map(([key, label]) => (
                    <tr key={key} className="border-b border-slate-200">
                      <td className="py-2 text-slate-600">{label}</td>
                      <td className="py-2 text-end font-mono font-semibold tabular-nums text-slate-900">
                        {fmt(payload.byStatus[key] || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="mb-2 text-xs font-bold text-slate-700">أعلى المنتجات طلباً (كجم)</h3>
              {payload.topProducts.length === 0 ? (
                <p className="text-xs text-slate-500">لا توجد بيانات طلبات كافية بعد.</p>
              ) : (
                <table className="w-full border-collapse text-xs">
                  <tbody>
                    {payload.topProducts.map((p) => (
                      <tr key={p.name} className="border-b border-slate-200">
                        <td className="py-2 text-slate-700">{p.name}</td>
                        <td className="py-2 text-end font-mono font-semibold tabular-nums text-slate-900">
                          {fmt(p.kg)} كجم
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Low Stock Table */}
          {payload.lowStockItems.length > 0 && (
            <div>
              <h3 className="mb-2 text-xs font-bold text-rose-700">
                تنبيهات انخفاض المخزون ({payload.lowStockItems.length})
              </h3>
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-slate-700">
                    <th className="border border-slate-200 p-2 text-start">الصنف</th>
                    <th className="border border-slate-200 p-2 text-end">المتوفر (كجم)</th>
                    <th className="border border-slate-200 p-2 text-end">حد إعادة الطلب</th>
                  </tr>
                </thead>
                <tbody>
                  {payload.lowStockItems.map((item) => (
                    <tr key={item.id}>
                      <td className="border border-slate-200 p-2 font-medium text-slate-900">
                        {item.name}
                      </td>
                      <td className="border border-slate-200 p-2 text-end font-mono font-semibold tabular-nums text-rose-700">
                        {fmt(item.inStockKg)}
                      </td>
                      <td className="border border-slate-200 p-2 text-end font-mono tabular-nums text-slate-600">
                        {fmt(item.thresholdKg)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Latest Orders Preview */}
          <div>
            <h3 className="mb-2 text-xs font-bold text-slate-700">
              أحدث الطلبات المسجلة (أول 10 طلبات)
            </h3>
            {payload.orders.length === 0 ? (
              <p className="text-xs text-slate-500">لا توجد طلبات مسجلة حالياً.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="border border-slate-200 p-2 text-start">المرجع</th>
                      <th className="border border-slate-200 p-2 text-start">العميل</th>
                      <th className="border border-slate-200 p-2 text-start">المنتج</th>
                      <th className="border border-slate-200 p-2 text-center">الكمية</th>
                      <th className="border border-slate-200 p-2 text-end">الحالة</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payload.orders.slice(0, 10).map((o) => (
                      <tr key={o.id}>
                        <td className="border border-slate-200 p-2 font-mono" dir="ltr">
                          {o.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="border border-slate-200 p-2">
                          {o.company_name || o.contact_name || '—'}
                        </td>
                        <td className="border border-slate-200 p-2">{o.product_type || '—'}</td>
                        <td className="border border-slate-200 p-2 text-center font-mono tabular-nums">
                          {o.quantity ?? 0} {o.unit || ''}
                        </td>
                        <td className="border border-slate-200 p-2 text-end">
                          {STATUS_AR[o.status || 'new'] || o.status || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
