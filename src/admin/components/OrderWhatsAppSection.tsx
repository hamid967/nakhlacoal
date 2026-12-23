import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  PRESET_WHATSAPP_TEMPLATES,
  type MetaLanguageCode,
  formatPhoneDisplay,
  isValidPhoneDigits,
  normalizePhoneDigits,
  renderTemplatePreview,
} from '@/admin/data/whatsappTemplates';
import {
  ORDER_TEMPLATE_KEYS,
  type AdminOrderRecord,
  type OrderTemplateKey,
  buildDefaultParamsForOrder,
  dispatchOrderWhatsAppTemplate,
  mapOrderStatusToTemplate,
} from '@/admin/data/orderWhatsApp';

interface OrderWhatsAppSectionProps {
  order: AdminOrderRecord;
}

export default function OrderWhatsAppSection({ order }: OrderWhatsAppSectionProps) {
  const defaultTemplate: OrderTemplateKey =
    mapOrderStatusToTemplate(order.status) ?? 'order_confirmed';

  const [selectedName, setSelectedName] = useState<OrderTemplateKey>(defaultTemplate);
  const [language, setLanguage] = useState<MetaLanguageCode>('ar');
  const [params, setParams] = useState<string[]>(() =>
    buildDefaultParamsForOrder(order, defaultTemplate),
  );
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const templates = useMemo(
    () =>
      PRESET_WHATSAPP_TEMPLATES.filter((t) =>
        (ORDER_TEMPLATE_KEYS as readonly string[]).includes(t.name),
      ),
    [],
  );

  const activeTemplate = useMemo(
    () => templates.find((t) => t.name === selectedName) ?? templates[0],
    [templates, selectedName],
  );

  useEffect(() => {
    const mapped = mapOrderStatusToTemplate(order.status) ?? 'order_confirmed';
    setSelectedName(mapped);
    setParams(buildDefaultParamsForOrder(order, mapped));
    setFeedback(null);
  }, [order.id, order.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSelectTemplate = (name: OrderTemplateKey) => {
    setSelectedName(name);
    setParams(buildDefaultParamsForOrder(order, name));
    setFeedback(null);
  };

  const normalizedPhone = normalizePhoneDigits(order.phone ?? '');
  const phoneValid = isValidPhoneDigits(normalizedPhone);
  const preview = renderTemplatePreview(activeTemplate.body, params);
  const hasMissing = params.some((p) => !p.trim());

  const handleSend = async () => {
    if (!phoneValid || hasMissing || sending) return;
    setSending(true);
    setFeedback(null);
    const res = await dispatchOrderWhatsAppTemplate(order, selectedName, {
      language,
      parameters: params,
    });
    setFeedback({ kind: res.ok ? 'ok' : 'err', text: res.message });
    setSending(false);
  };

  return (
    <div className="a-card p-4 bg-[var(--a-surface-2)] space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--a-text)]">
          <MessageCircle className="w-4 h-4 text-[var(--a-palm)]" />
          إرسال قالب واتساب (Meta API)
        </div>
        <Link
          to="/admin/whatsapp"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--a-palm)] hover:underline"
        >
          صندوق المحادثات
          <ExternalLink className="w-3 h-3" />
        </Link>
      </div>

      {!phoneValid ? (
        <p className="text-xs text-[var(--a-ember)]">
          لا يوجد رقم جوال صالح على هذا الطلب للإرسال عبر واتساب.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-1.5">
            {templates.map((t) => {
              const active = t.name === selectedName;
              return (
                <button
                  key={t.name}
                  type="button"
                  onClick={() => handleSelectTemplate(t.name as OrderTemplateKey)}
                  className={`text-start px-2.5 py-2 rounded-lg border text-xs transition ${
                    active
                      ? 'bg-[var(--a-surface)] border-[var(--a-palm)] text-[var(--a-palm)] font-semibold'
                      : 'bg-transparent border-[var(--a-border)] text-[var(--a-text-muted)] hover:bg-[var(--a-surface)]'
                  }`}
                >
                  <div className="truncate">{t.titleAr}</div>
                  <div className="text-[10px] font-mono opacity-75 truncate" dir="ltr">
                    {t.name}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            {activeTemplate.variables.map((v, idx) => (
              <div key={v.index} className="space-y-1">
                <label className="flex items-center justify-between text-[11px] text-[var(--a-text-muted)]">
                  <span>{v.label}</span>
                  <span className="font-mono">{`{{${v.index}}}`}</span>
                </label>
                <input
                  type="text"
                  value={params[idx] ?? ''}
                  onChange={(e) => {
                    const next = [...params];
                    next[idx] = e.target.value;
                    setParams(next);
                    setFeedback(null);
                  }}
                  placeholder={v.placeholder}
                  className="a-input text-xs py-1.5"
                />
              </div>
            ))}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] text-[var(--a-text-muted)]">لغة القالب:</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as MetaLanguageCode)}
                className="a-input py-1 text-xs w-auto"
              >
                <option value="ar">ar</option>
                <option value="ar_SA">ar_SA</option>
                <option value="en_US">en_US</option>
              </select>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--a-border)] bg-[var(--a-surface)] p-2.5 space-y-1">
            <div className="flex items-center justify-between text-[10px] text-[var(--a-palm)] font-semibold">
              <span className="inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                معاينة الرسالة
              </span>
              <span className="font-mono text-[var(--a-text-muted)]" dir="ltr">
                {formatPhoneDisplay(normalizedPhone)}
              </span>
            </div>
            <p className="text-xs leading-relaxed whitespace-pre-wrap text-[var(--a-text)]">
              {preview}
            </p>
          </div>

          {feedback && (
            <div
              className={`rounded-lg border px-2.5 py-2 text-xs flex items-start gap-1.5 ${
                feedback.kind === 'ok'
                  ? 'border-[var(--a-palm)] text-[var(--a-palm)] bg-[var(--a-surface)]'
                  : 'border-[var(--a-ember)] text-[var(--a-ember)] bg-[var(--a-surface)]'
              }`}
            >
              {feedback.kind === 'ok' ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <button
            type="button"
            disabled={sending || hasMissing}
            onClick={handleSend}
            className="a-btn w-full justify-center text-xs disabled:opacity-50"
          >
            {sending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                جارٍ الإرسال عبر Meta...
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                إرسال القالب للعميل الآن
              </>
            )}
          </button>
        </>
      )}
    </div>
  );
}
