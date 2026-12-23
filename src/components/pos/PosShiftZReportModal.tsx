import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, History, Printer, X } from 'lucide-react';
import type { PosSaleRecord } from '@/pages/Pos';
import { BrandLogo } from '@/components/BrandLogo';

interface ClosedShiftRecord {
  id: string;
  shiftNo: string;
  openedAt: string;
  closedAt: string;
  openingFloat: number;
  expectedCash: number;
  countedCash: number;
  variance: number;
  salesCount: number;
  grossTotal: number;
  vatTotal: number;
  discountTotal: number;
  byMethod: Record<string, { count: number; total: number }>;
  notes?: string;
}

const SHIFT_START_KEY = 'palm-pos-shift-start-v1';
const SHIFT_FLOAT_KEY = 'palm-pos-shift-float-v1';
const CLOSED_SHIFTS_KEY = 'palm-pos-closed-shifts-v1';

const METHOD_LABELS: Record<string, string> = {
  mada: 'مدى (Mada)',
  cash: 'نقدي (Cash)',
  card: 'بطاقة ائتمان',
  stcpay: 'STC Pay',
};

interface PosShiftZReportModalProps {
  open: boolean;
  onClose: () => void;
  salesHistory: PosSaleRecord[];
  cashierEmail?: string;
}

export function PosShiftZReportModal({
  open,
  onClose,
  salesHistory,
  cashierEmail,
}: PosShiftZReportModalProps) {
  const [shiftStart, setShiftStart] = useState<string>(() => {
    const saved = localStorage.getItem(SHIFT_START_KEY);
    if (saved) return saved;
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    return todayStart.toISOString();
  });
  const [openingFloat, setOpeningFloat] = useState<string>(() => {
    return localStorage.getItem(SHIFT_FLOAT_KEY) || '500';
  });
  const [countedCash, setCountedCash] = useState<string>('');
  const [shiftNotes, setShiftNotes] = useState<string>('');
  const [tab, setTab] = useState<'current' | 'history'>('current');
  const [closedShifts, setClosedShifts] = useState<ClosedShiftRecord[]>(() => {
    try {
      const raw = localStorage.getItem(CLOSED_SHIFTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ClosedShiftRecord[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      /* ignore */
    }
    return [];
  });
  const [justClosed, setJustClosed] = useState<ClosedShiftRecord | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(SHIFT_FLOAT_KEY, openingFloat);
    } catch {
      /* ignore */
    }
  }, [openingFloat]);

  const currentSales = useMemo(() => {
    const startTs = new Date(shiftStart).getTime();
    return salesHistory.filter((s) => new Date(s.createdAt).getTime() >= startTs);
  }, [salesHistory, shiftStart]);

  const summary = useMemo(() => {
    const byMethod: Record<string, { count: number; total: number }> = {
      mada: { count: 0, total: 0 },
      cash: { count: 0, total: 0 },
      card: { count: 0, total: 0 },
      stcpay: { count: 0, total: 0 },
    };
    const skuMap = new Map<string, { name: string; qty: number; revenue: number }>();

    let grossTotal = 0;
    let vatTotal = 0;
    let discountTotal = 0;

    for (const s of currentSales) {
      grossTotal += s.total;
      vatTotal += s.vat;
      discountTotal += s.discountAmount;
      if (!byMethod[s.payMethod]) byMethod[s.payMethod] = { count: 0, total: 0 };
      byMethod[s.payMethod].count += 1;
      byMethod[s.payMethod].total += s.total;

      for (const it of s.items) {
        const prev = skuMap.get(it.sku) ?? { name: it.name, qty: 0, revenue: 0 };
        prev.qty += it.qty;
        prev.revenue += it.qty * it.price;
        skuMap.set(it.sku, prev);
      }
    }

    const topItems = Array.from(skuMap.entries())
      .map(([sku, v]) => ({ sku, ...v }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    const floatNum = Number(openingFloat) || 0;
    const expectedCash = Math.round((floatNum + (byMethod.cash?.total ?? 0)) * 100) / 100;
    const countedNum = countedCash.trim() === '' ? expectedCash : Number(countedCash) || 0;
    const variance = Math.round((countedNum - expectedCash) * 100) / 100;

    return {
      grossTotal: Math.round(grossTotal * 100) / 100,
      vatTotal: Math.round(vatTotal * 100) / 100,
      discountTotal: Math.round(discountTotal * 100) / 100,
      netExclVat: Math.round((grossTotal - vatTotal) * 100) / 100,
      byMethod,
      topItems,
      floatNum,
      expectedCash,
      countedNum,
      variance,
    };
  }, [currentSales, openingFloat, countedCash]);

  if (!open) return null;

  const closeShift = () => {
    const nowIso = new Date().toISOString();
    const record: ClosedShiftRecord = {
      id: `z-${Date.now()}`,
      shiftNo: `Z-${nowIso.slice(0, 10).replace(/-/g, '')}-${String(closedShifts.length + 1).padStart(2, '0')}`,
      openedAt: shiftStart,
      closedAt: nowIso,
      openingFloat: summary.floatNum,
      expectedCash: summary.expectedCash,
      countedCash: summary.countedNum,
      variance: summary.variance,
      salesCount: currentSales.length,
      grossTotal: summary.grossTotal,
      vatTotal: summary.vatTotal,
      discountTotal: summary.discountTotal,
      byMethod: summary.byMethod,
      notes: shiftNotes.trim() || undefined,
    };

    const nextClosed = [record, ...closedShifts].slice(0, 60);
    setClosedShifts(nextClosed);
    setJustClosed(record);
    setShiftStart(nowIso);
    setCountedCash('');
    setShiftNotes('');
    try {
      localStorage.setItem(CLOSED_SHIFTS_KEY, JSON.stringify(nextClosed));
      localStorage.setItem(SHIFT_START_KEY, nowIso);
    } catch {
      /* ignore */
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="a-card w-full max-w-2xl max-h-[92dvh] overflow-y-auto a-scroll print:max-h-none print:shadow-none print:border-0"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2 print:hidden"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <div className="flex items-center gap-2 font-bold text-sm">
            <ClipboardCheck className="w-4 h-4" style={{ color: 'var(--a-palm)' }} />
            <span>تقرير إغلاق الوردية (Z-Report)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="a-segmented">
              <button
                type="button"
                aria-pressed={tab === 'current'}
                onClick={() => {
                  setTab('current');
                  setJustClosed(null);
                }}
              >
                الوردية الحالية
              </button>
              <button
                type="button"
                aria-pressed={tab === 'history'}
                onClick={() => setTab('history')}
              >
                <History className="w-3.5 h-3.5 inline me-1" />
                السجل ({closedShifts.length})
              </button>
            </div>
            <button type="button" className="a-icon-btn" onClick={onClose} aria-label="إغلاق">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-5">
          {tab === 'current' ? (
            <>
              {/* Printable Z-Report Header */}
              <div className="flex items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--a-border)' }}>
                <div className="flex items-center gap-3">
                  <BrandLogo variant="badge" width={44} height={44} className="w-11 h-11" />
                  <div>
                    <div className="font-bold text-base">تقرير إغلاق وردية نقطة البيع — فحم النخلة</div>
                    <div className="text-xs font-mono tabular-nums" style={{ color: 'var(--a-text-muted)' }}>
                      بداية الوردية: {new Date(shiftStart).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' })}
                      {cashierEmail ? ` · الكاشير: ${cashierEmail}` : ''}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="a-btn a-btn-ghost a-btn-sm print:hidden"
                >
                  <Printer className="w-4 h-4" /> طباعة التقرير
                </button>
              </div>

              {justClosed && (
                <div
                  className="rounded-xl border p-4 flex items-center justify-between gap-3 print:hidden"
                  style={{ borderColor: 'var(--a-palm)', background: 'var(--a-soft)' }}
                >
                  <div className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--a-palm)' }}>
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span>
                      تم إغلاق الوردية {justClosed.shiftNo} وأرشفتها بنجاح — بدأت وردية جديدة الآن.
                    </span>
                  </div>
                </div>
              )}

              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                  <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>عدد الفواتير</div>
                  <div className="text-xl font-bold font-mono tabular-nums mt-0.5">{currentSales.length}</div>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                  <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>إجمالي المبيعات</div>
                  <div className="text-xl font-bold font-mono tabular-nums mt-0.5" style={{ color: 'var(--a-palm)' }}>
                    {summary.grossTotal.toFixed(2)} <span className="text-xs">ر.س</span>
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                  <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>ضريبة القيمة المضافة</div>
                  <div className="text-xl font-bold font-mono tabular-nums mt-0.5">
                    {summary.vatTotal.toFixed(2)} <span className="text-xs">ر.س</span>
                  </div>
                </div>
                <div className="rounded-xl border p-3" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                  <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>إجمالي الخصومات</div>
                  <div className="text-xl font-bold font-mono tabular-nums mt-0.5">
                    {summary.discountTotal.toFixed(2)} <span className="text-xs">ر.س</span>
                  </div>
                </div>
              </div>

              {/* Payment method breakdown */}
              <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--a-border)' }}>
                <div className="px-4 py-2.5 text-xs font-bold border-b" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                  توزيع المبيعات حسب وسيلة الدفع
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {Object.entries(summary.byMethod).map(([method, stats]) => (
                      <tr key={method} className="border-b last:border-0" style={{ borderColor: 'var(--a-border)' }}>
                        <td className="px-4 py-2.5 font-medium">{METHOD_LABELS[method] ?? method}</td>
                        <td className="px-4 py-2.5 text-center font-mono text-xs tabular-nums" style={{ color: 'var(--a-text-muted)' }}>
                          {stats.count} عملية
                        </td>
                        <td className="px-4 py-2.5 text-end font-mono font-semibold tabular-nums">
                          {stats.total.toFixed(2)} ر.س
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Cash drawer reconciliation */}
              <div className="rounded-xl border p-4 space-y-3" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                <div className="text-xs font-bold">جرد ومطابقة صندوق النقدية</div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <label className="block">
                    <div className="text-[11px] mb-1" style={{ color: 'var(--a-text-muted)' }}>عهدة الصندوق الافتتاحية (ر.س)</div>
                    <input
                      type="number"
                      className="a-input font-mono tabular-nums"
                      value={openingFloat}
                      onChange={(e) => setOpeningFloat(e.target.value)}
                    />
                  </label>
                  <div className="block">
                    <div className="text-[11px] mb-1" style={{ color: 'var(--a-text-muted)' }}>النقد المتوقع بالصندوق</div>
                    <div className="a-input font-mono font-bold tabular-nums flex items-center">
                      {summary.expectedCash.toFixed(2)} ر.س
                    </div>
                  </div>
                  <label className="block">
                    <div className="text-[11px] mb-1" style={{ color: 'var(--a-text-muted)' }}>النقد الفعلي المعدود (ر.س)</div>
                    <input
                      type="number"
                      className="a-input font-mono tabular-nums"
                      placeholder={summary.expectedCash.toFixed(2)}
                      value={countedCash}
                      onChange={(e) => setCountedCash(e.target.value)}
                    />
                  </label>
                </div>

                <div className="flex items-center justify-between text-sm pt-2 border-t" style={{ borderColor: 'var(--a-border)' }}>
                  <span>فرق المطابقة (عجز / زيادة):</span>
                  <span
                    className="font-mono font-bold tabular-nums"
                    style={{
                      color:
                        summary.variance === 0
                          ? 'var(--a-palm)'
                          : summary.variance < 0
                            ? 'var(--a-ember)'
                            : 'var(--a-gold)',
                    }}
                  >
                    {summary.variance === 0
                      ? '0.00 ر.س (مطابق تماماً)'
                      : `${summary.variance > 0 ? '+' : ''}${summary.variance.toFixed(2)} ر.س`}
                  </span>
                </div>
              </div>

              {/* Top selling items */}
              {summary.topItems.length > 0 && (
                <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'var(--a-border)' }}>
                  <div className="px-4 py-2.5 text-xs font-bold border-b" style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}>
                    الأصناف الأكثر مبيعاً في الوردية
                  </div>
                  <div className="divide-y" style={{ borderColor: 'var(--a-border)' }}>
                    {summary.topItems.map((it) => (
                      <div key={it.sku} className="px-4 py-2 flex items-center justify-between text-xs">
                        <span className="font-medium truncate">{it.name}</span>
                        <span className="font-mono tabular-nums shrink-0 ms-3">
                          {it.qty} وحدة · <strong>{it.revenue.toFixed(0)} ر.س</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3 print:hidden">
                <input
                  className="a-input text-xs"
                  placeholder="ملاحظات تسليم الوردية (اختياري)..."
                  value={shiftNotes}
                  onChange={(e) => setShiftNotes(e.target.value)}
                />
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className="a-btn a-btn-ghost" onClick={onClose}>
                    إغلاق النافذة
                  </button>
                  <button type="button" className="a-btn a-btn-palm" onClick={closeShift}>
                    <ClipboardCheck className="w-4 h-4" /> إغلاق الوردية وأرشفة التقرير
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              {closedShifts.length === 0 ? (
                <div className="py-12 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
                  لا توجد ورديات مغلقة في السجل بعد.
                </div>
              ) : (
                closedShifts.map((sh) => (
                  <div
                    key={sh.id}
                    className="rounded-xl border p-4 space-y-2"
                    style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono font-bold text-sm tabular-nums">{sh.shiftNo}</div>
                      <div className="text-xs font-mono tabular-nums" style={{ color: 'var(--a-text-muted)' }}>
                        أُغلقت في {new Date(sh.closedAt).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' })}
                      </div>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div>
                        الفواتير: <strong className="font-mono">{sh.salesCount}</strong>
                      </div>
                      <div>
                        المبيعات: <strong className="font-mono">{sh.grossTotal.toFixed(2)} ر.س</strong>
                      </div>
                      <div>
                        النقد الفعلي: <strong className="font-mono">{sh.countedCash.toFixed(2)} ر.س</strong>
                      </div>
                      <div>
                        الفرق:{' '}
                        <strong
                          className="font-mono"
                          style={{ color: sh.variance === 0 ? 'var(--a-palm)' : 'var(--a-ember)' }}
                        >
                          {sh.variance.toFixed(2)} ر.س
                        </strong>
                      </div>
                    </div>
                    {sh.notes && (
                      <div className="text-xs" style={{ color: 'var(--a-text-muted)' }}>
                        ملاحظة: {sh.notes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
