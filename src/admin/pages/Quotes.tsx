import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { CheckCircle2, XCircle, Send, Loader2, ExternalLink, RefreshCw, Search, X, MessageCircle, Sparkles } from 'lucide-react';
import { logActivity } from '@/admin/lib/activity';
import { useAdminModuleState } from '@/admin/hooks/useAdminModuleState';
import {
  PRESET_WHATSAPP_TEMPLATES,
  type TemplateVariableContext,
  type TemplateVariableCustomization,
  type WhatsAppTemplateDef,
  formatPhoneDisplay,
  isValidPhoneDigits,
  mergeSyncedAndPresetTemplates,
  normalizePhoneDigits,
  renderTemplatePreview,
  resolveTemplateVariablesForContext,
} from '@/admin/data/whatsappTemplates';

type QR = {
  id: string;
  full_name: string;
  company_name: string;
  phone: string;
  email: string | null;
  product: string;
  quantity: number;
  unit: string;
  destination: string | null;
  notes: string | null;
  status: string;
  quoted_price_sar: number | null;
  admin_notes: string | null;
  user_id: string | null;
  order_id: string | null;
  created_at: string;
};

const STATUS: Record<string, { label: string; tint: string }> = {
  new: { label: 'جديد', tint: 'slate' },
  under_review: { label: 'قيد المراجعة', tint: 'blue' },
  priced: { label: 'مُسعّر', tint: 'amber' },
  accepted: { label: 'مقبول', tint: 'emerald' },
  rejected: { label: 'مرفوض', tint: 'rose' },
  converted_to_order: { label: 'محوّل لطلب', tint: 'violet' },
};

export default function AdminQuotes() {
  const [rows, setRows] = useState<QR[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [query, setQuery] = useState<string>('');
  const [active, setActive] = useState<QR | null>(null);
  const [busy, setBusy] = useState(false);
  const [sendingWaId, setSendingWaId] = useState<string | null>(null);
  const [autoWaOnPrice, setAutoWaOnPrice] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('palm_admin_quote_auto_wa');
      return saved === null ? true : saved === '1';
    } catch {
      return true;
    }
  });

  const toggleAutoWa = () => {
    setAutoWaOnPrice((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('palm_admin_quote_auto_wa', next ? '1' : '0');
      } catch {
        // ignore storage errors
      }
      toast.success(
        next
          ? 'تم تفعيل إرسال قالب واتساب تلقائياً عند تسعير العرض'
          : 'تم إيقاف الإرسال التلقائي — يمكنك الإرسال يدوياً من كل عرض سعر',
      );
      return next;
    });
  };

  const syncedTemplatesState = useAdminModuleState<WhatsAppTemplateDef>('whatsapp_synced_templates');
  const overridesState = useAdminModuleState<TemplateVariableCustomization>('whatsapp_template_overrides');

  const mergedTemplates = useMemo(
    () =>
      mergeSyncedAndPresetTemplates(
        syncedTemplatesState.rows,
        PRESET_WHATSAPP_TEMPLATES,
        overridesState.rows,
      ),
    [syncedTemplatesState.rows, overridesState.rows],
  );

  const buildQuoteTemplate = (q: QR) => {
    const isSample = q.unit === 'sample_kit';
    const templateName = isSample ? 'sample_dispatched' : 'wholesale_quote_ready';
    const matched = mergedTemplates.find((t) => t.name === templateName);
    const companyOrName = (q.company_name || q.full_name || 'عميلنا العزيز').trim();
    const quoteRef = `QT-${q.id.slice(0, 8).toUpperCase()}`;
    const totalStr = q.quoted_price_sar
      ? String(Math.round(Number(q.quoted_price_sar)))
      : `${q.quantity} ${q.unit}`;
    const destination = q.destination?.trim() || 'المملكة العربية السعودية';
    const context: TemplateVariableContext = {
      customer_name: (q.full_name || companyOrName).trim(),
      company_name: companyOrName,
      order_ref: quoteRef,
      total_sar: totalStr,
      city: destination,
      product_name: q.product?.trim() || 'فحم النخلة الطبيعي',
    };
    const fallbackParams = isSample
      ? [companyOrName, destination]
      : [companyOrName, quoteRef, totalStr];

    const params = matched && matched.variables.length > 0
      ? (() => {
          const resolved = resolveTemplateVariablesForContext(matched.variables, context);
          return matched.variables.map((field, idx) => {
            if (field.binding && field.binding !== 'manual') return resolved[idx];
            if (field.defaultValue?.trim()) return resolved[idx];
            return fallbackParams[idx] ?? '';
          });
        })()
      : fallbackParams;

    const headerParams = matched?.headerVariables?.length
      ? resolveTemplateVariablesForContext(matched.headerVariables, context)
      : [];
    const headerRendered = matched?.headerText
      ? renderTemplatePreview(matched.headerText, headerParams)
      : '';
    const bodyRendered = matched ? renderTemplatePreview(matched.body, params) : `[${templateName}]`;
    const rendered = headerRendered ? `${headerRendered}\n\n${bodyRendered}` : bodyRendered;

    return {
      templateName,
      language: matched?.language ?? 'ar',
      titleAr: matched?.titleAr ?? templateName,
      params,
      headerParams,
      rendered,
      customized: Boolean(matched?.customized),
    };
  };

  const sendQuoteWhatsApp = async (q: QR) => {
    const digits = normalizePhoneDigits(q.phone || '');
    if (!isValidPhoneDigits(digits)) {
      toast.error('رقم الجوال غير صالح للإرسال عبر واتساب');
      return;
    }
    const tpl = buildQuoteTemplate(q);
    setSendingWaId(q.id);
    try {
      const { data, error } = await supabase.functions.invoke('whatsapp-send', {
        body: {
          action: 'send',
          to: digits,
          template: tpl.templateName,
          language: tpl.language,
          parameters: tpl.params,
          ...(tpl.headerParams.length > 0 ? { header_parameters: tpl.headerParams } : {}),
          rendered_body: tpl.rendered,
        },
      });
      if (error) {
        let msg = error.message || 'تعذر إرسال قالب واتساب';
        let notCfg = false;
        if ('context' in error && error.context && typeof (error.context as Response).json === 'function') {
          try {
            const parsed = (await (error.context as Response).clone().json()) as Record<string, unknown>;
            if (typeof parsed.error === 'string' && parsed.error) msg = parsed.error;
            if (parsed.error_code === 'meta_not_configured') notCfg = true;
          } catch {
            // ignore parse failure
          }
        }
        if (notCfg) toast.warning('مفاتيح Meta Cloud API غير مضبوطة على الخادم بعد.');
        else toast.error(msg);
        return;
      }
      if (!data?.ok) {
        toast.error(typeof data?.error === 'string' ? data.error : 'رفضت Meta إرسال القالب');
        return;
      }
      toast.success(`تم إرسال قالب "${tpl.titleAr}" إلى ${formatPhoneDisplay(digits)}`);
    } finally {
      setSendingWaId(null);
    }
  };

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('quote_requests')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) toast.error(error.message);
    setRows((data as QR[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const normalizedQuery = query.trim();
  const digitsQuery = normalizedQuery.replace(/\D/g, '');
  const filtered = useMemo(() => {
    let list = rows;
    if (statusFilter) list = list.filter((r) => r.status === statusFilter);
    if (normalizedQuery) {
      const ql = normalizedQuery.toLowerCase();
      list = list.filter((r) => {
        const phoneDigits = (r.phone || '').replace(/\D/g, '');
        const phoneMatch = digitsQuery.length >= 3 && phoneDigits.includes(digitsQuery);
        const textMatch =
          (r.full_name || '').toLowerCase().includes(ql) ||
          (r.company_name || '').toLowerCase().includes(ql) ||
          (r.email || '').toLowerCase().includes(ql) ||
          (r.id || '').toLowerCase().startsWith(ql);
        return phoneMatch || textMatch;
      });
    }
    return list;
  }, [rows, statusFilter, normalizedQuery, digitsQuery]);

  const stats = useMemo(() => {
    const s: Record<string, number> = {};
    for (const r of rows) s[r.status] = (s[r.status] || 0) + 1;
    return s;
  }, [rows]);

  const updateStatus = async (q: QR, next: string, extra: Partial<QR> = {}) => {
    setBusy(true);
    try {
      const { error } = await supabase
        .from('quote_requests')
        .update({ status: next, ...extra })
        .eq('id', q.id);
      if (error) throw error;
      await logActivity({
        action: 'update',
        entity_table: 'quote_requests',
        entity_id: q.id,
        summary: `تحديث حالة عرض السعر إلى ${STATUS[next]?.label || next}`,
        old_data: { status: q.status },
        new_data: { status: next, ...extra },
      });
      // Send status-change email (fire-and-forget) only when the status actually changed
      if (next !== q.status && q.email) {
        supabase.functions
          .invoke('send-quote-status-email', { body: { quoteId: q.id, status: next } })
          .then(({ error: mailErr }) => {
            if (mailErr) console.warn('quote email failed:', mailErr.message);
            else toast.success('تم إرسال إشعار بريدي للعميل');
          });
      }
      // Auto-dispatch Meta WhatsApp template when quote is marked priced
      if (next === 'priced' && autoWaOnPrice && q.phone) {
        await sendQuoteWhatsApp({ ...q, status: next, ...extra } as QR);
      }
      toast.success('تم التحديث');
      await load();
      setActive((a) => (a && a.id === q.id ? { ...a, status: next, ...extra } as QR : a));
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل التحديث');
    } finally {
      setBusy(false);
    }
  };


  const convertToOrder = async (q: QR) => {
    if (q.order_id) return toast.info('تم التحويل مسبقاً');
    if (!q.quoted_price_sar) return toast.error('يرجى إدخال السعر أولاً');
    setBusy(true);
    try {
      const { data: order, error } = await supabase
        .from('orders')
        .insert({
          user_id: q.user_id,
          company_name: q.company_name,
          contact_name: q.full_name,
          phone: q.phone,
          email: q.email,
          product_type: q.product,
          quantity: q.quantity,
          unit: q.unit,
          unit_price_sar: q.quoted_price_sar,
          status: 'confirmed',
          notes: `تم التحويل من عرض سعر #${q.id.slice(0, 8)}`,
        })
        .select('id')
        .single();
      if (error) throw error;
      await supabase
        .from('quote_requests')
        .update({ status: 'converted_to_order', order_id: order.id })
        .eq('id', q.id);
      await logActivity({
        action: 'create',
        entity_table: 'orders',
        entity_id: order.id,
        summary: `تحويل عرض السعر ${q.id.slice(0, 8)} إلى طلب`,
        new_data: { quote_request_id: q.id },
      });
      toast.success('تم إنشاء الطلب بنجاح');
      await load();
      setActive(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'فشل التحويل');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="a-page-header flex-wrap">
        <div>
          <p className="a-crumbs">CRM · عروض الأسعار</p>
          <h1>طلبات عروض الأسعار</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--a-text-muted)' }}>
            متابعة، تسعير، وإرسال جاهزية عروض الأسعار عبر قوالب واتساب Meta مباشرة.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleAutoWa}
            aria-pressed={autoWaOnPrice}
            className={`a-btn a-btn-sm ${autoWaOnPrice ? 'a-btn-palm' : 'a-btn-ghost border border-[var(--a-border)]'}`}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            واتساب عند التسعير: {autoWaOnPrice ? 'مفعّل' : 'متوقف'}
          </button>
          <button onClick={load} className="a-btn a-btn-ghost">
            <RefreshCw className="w-4 h-4" /> تحديث
          </button>
        </div>
      </header>

      {/* status filter chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setStatusFilter('')}
          className={`a-pill ${!statusFilter ? 'a-pill-green' : ''}`}
        >
          الكل ({rows.length})
        </button>
        {Object.entries(STATUS).map(([k, v]) => (
          <button
            key={k}
            onClick={() => setStatusFilter(k)}
            className={`a-pill a-pill-${v.tint} ${statusFilter === k ? 'ring-2 ring-offset-1' : ''}`}
          >
            {v.label} ({stats[k] || 0})
          </button>
        ))}
      </div>

      {/* search */}
      <div className="a-card p-3 flex items-center gap-2" style={{ borderColor: 'var(--a-border)' }}>
        <Search className="w-4 h-4 opacity-60" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بالهاتف، الاسم، الشركة، البريد، أو رقم الطلب…"
          className="flex-1 bg-transparent outline-none text-sm"
          dir="rtl"
          aria-label="بحث في طلبات عروض الأسعار"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="a-btn a-btn-ghost"
            aria-label="مسح البحث"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
        {(query || statusFilter) && (
          <span className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
            {filtered.length} نتيجة
          </span>
        )}
      </div>

      <div className="a-card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            <Loader2 className="w-5 h-5 mx-auto mb-2 animate-spin" /> جارٍ التحميل…
          </div>
        ) : !filtered.length ? (
          <div className="p-12 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            لا توجد طلبات عروض أسعار.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead style={{ background: 'var(--a-surface-2)' }}>
              <tr className="text-right">
                <th className="p-3 text-xs font-semibold">العميل</th>
                <th className="p-3 text-xs font-semibold">المنتج</th>
                <th className="p-3 text-xs font-semibold">الكمية</th>
                <th className="p-3 text-xs font-semibold">السعر</th>
                <th className="p-3 text-xs font-semibold">الحالة</th>
                <th className="p-3 text-xs font-semibold">التاريخ</th>
                <th className="p-3 text-xs font-semibold w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((q) => {
                const s = STATUS[q.status] || { label: q.status, tint: 'slate' };
                return (
                  <tr key={q.id} className="border-t" style={{ borderColor: 'var(--a-border)' }}>
                    <td className="p-3">
                      <div className="font-semibold">{q.company_name}</div>
                      <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>{q.full_name} · {q.phone}</div>
                    </td>
                    <td className="p-3">{q.product}</td>
                    <td className="p-3 tabular-nums">{q.quantity} {q.unit}</td>
                    <td className="p-3 tabular-nums">{q.quoted_price_sar ? `${q.quoted_price_sar} ر.س` : '—'}</td>
                    <td className="p-3"><span className={`a-pill a-pill-${s.tint}`}>{s.label}</span></td>
                    <td className="p-3 text-[11px]" style={{ color: 'var(--a-text-muted)' }}>
                      {new Date(q.created_at).toLocaleDateString('ar-SA')}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={sendingWaId === q.id}
                          onClick={() => sendQuoteWhatsApp(q)}
                          className="a-btn a-btn-ghost py-1 px-2 text-[var(--a-palm)]"
                          title="إرسال قالب واتساب جاهزية العرض عبر Meta"
                          aria-label="إرسال قالب واتساب"
                        >
                          {sendingWaId === q.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <MessageCircle className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button onClick={() => setActive(q)} className="a-btn a-btn-ghost py-1 px-2" aria-label="عرض التفاصيل">
                          <ExternalLink className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* drawer */}
      {active && (
        <div className="fixed inset-0 z-50 flex" dir="rtl">
          <button className="flex-1 bg-black/50" onClick={() => setActive(null)} aria-label="إغلاق" />
          <aside
            className="w-full max-w-lg h-full overflow-y-auto p-6 space-y-4"
            style={{ background: 'var(--a-surface)', borderInlineStart: '1px solid var(--a-border)' }}
          >
            <header className="flex items-start justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--a-border)' }}>
              <div>
                <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>عرض سعر #{active.id.slice(0, 8)}</div>
                <h3 className="text-lg font-bold">{active.company_name}</h3>
              </div>
              <button onClick={() => setActive(null)} className="a-btn a-btn-ghost">إغلاق</button>
            </header>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>الاسم</div><div>{active.full_name}</div></div>
              <div><div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>الجوال</div><div dir="ltr">{active.phone}</div></div>
              <div><div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>البريد</div><div dir="ltr">{active.email || '—'}</div></div>
              <div><div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>الوجهة</div><div>{active.destination || '—'}</div></div>
              <div className="col-span-2"><div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>المنتج</div><div>{active.product} — {active.quantity} {active.unit}</div></div>
              {active.notes && (
                <div className="col-span-2">
                  <div className="text-[11px]" style={{ color: 'var(--a-text-muted)' }}>ملاحظات العميل</div>
                  <div className="p-2 rounded bg-black/5 text-xs">{active.notes}</div>
                </div>
              )}
            </div>

            <div className="space-y-2 pt-3 border-t" style={{ borderColor: 'var(--a-border)' }}>
              <label className="block text-xs font-semibold">السعر المقترح (ر.س)</label>
              <input
                type="number" min={0} step="0.01"
                defaultValue={active.quoted_price_sar ?? ''}
                onBlur={(e) => {
                  const v = e.target.value ? Number(e.target.value) : null;
                  if (v !== active.quoted_price_sar) {
                    updateStatus(active, active.status === 'new' ? 'priced' : active.status, { quoted_price_sar: v });
                  }
                }}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
              />
              <label className="block text-xs font-semibold mt-2">ملاحظات داخلية</label>
              <textarea
                rows={3}
                defaultValue={active.admin_notes ?? ''}
                onBlur={(e) => {
                  if (e.target.value !== (active.admin_notes ?? '')) {
                    updateStatus(active, active.status, { admin_notes: e.target.value });
                  }
                }}
                className="w-full rounded-lg border px-3 py-2 text-sm"
                style={{ borderColor: 'var(--a-border)', background: 'var(--a-surface-2)' }}
              />
            </div>

            {/* Direct Meta WhatsApp Quote Template Card */}
            {(() => {
              const tpl = buildQuoteTemplate(active);
              const digits = normalizePhoneDigits(active.phone || '');
              const validPhone = isValidPhoneDigits(digits);
              return (
                <div className="a-card p-3.5 bg-[var(--a-surface-2)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--a-text)]">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--a-palm)]" />
                      قالب واتساب Meta ({tpl.templateName})
                    </span>
                    <Link
                      to="/admin/whatsapp"
                      className="text-[11px] font-medium text-[var(--a-palm)] hover:underline"
                    >
                      صندوق واتساب
                    </Link>
                  </div>
                  <p className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] p-2.5 text-xs leading-relaxed whitespace-pre-wrap text-[var(--a-text)]">
                    {tpl.rendered}
                  </p>
                  <button
                    type="button"
                    disabled={!validPhone || sendingWaId === active.id}
                    onClick={() => sendQuoteWhatsApp(active)}
                    className="a-btn w-full justify-center text-xs disabled:opacity-50"
                  >
                    {sendingWaId === active.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        جارٍ الإرسال عبر Meta...
                      </>
                    ) : (
                      <>
                        <MessageCircle className="w-3.5 h-3.5" />
                        إرسال القالب إلى {validPhone ? formatPhoneDisplay(digits) : 'العميل'}
                      </>
                    )}
                  </button>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-2 pt-3 border-t" style={{ borderColor: 'var(--a-border)' }}>
              <button disabled={busy} onClick={() => updateStatus(active, 'under_review')} className="a-btn a-btn-ghost">
                <Send className="w-3.5 h-3.5" /> قيد المراجعة
              </button>
              <button disabled={busy} onClick={() => updateStatus(active, 'priced')} className="a-btn a-btn-gold">
                <Send className="w-3.5 h-3.5" /> إرسال السعر
              </button>
              <button disabled={busy} onClick={() => updateStatus(active, 'accepted')} className="a-btn a-btn-palm">
                <CheckCircle2 className="w-3.5 h-3.5" /> قبول العرض
              </button>
              <button disabled={busy} onClick={() => updateStatus(active, 'rejected')} className="a-btn a-btn-ghost">
                <XCircle className="w-3.5 h-3.5" /> رفض
              </button>
              <button
                disabled={busy || !!active.order_id}
                onClick={() => convertToOrder(active)}
                className="col-span-2 a-btn a-btn-palm"
              >
                {active.order_id ? 'تم التحويل لطلب' : '⇢ تحويل إلى طلب'}
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
