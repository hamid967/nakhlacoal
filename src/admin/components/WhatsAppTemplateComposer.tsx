import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  META_LANGUAGE_OPTIONS,
  type MetaLanguageCode,
  type SessionWindowInfo,
  type WhatsAppTemplateDef,
  getTemplateKey,
  isValidMetaTemplateName,
  isValidPhoneDigits,
  normalizePhoneDigits,
  renderTemplatePreview,
  resolveTemplateVariablesForContext,
} from '@/admin/data/whatsappTemplates';

export interface SendWhatsAppPayload {
  to: string;
  template?: string;
  language?: MetaLanguageCode;
  parameters?: string[];
  header_parameters?: string[];
  body?: string;
  rendered_body?: string;
}

export interface SendFeedback {
  kind: 'success' | 'error' | 'config';
  message: string;
  metaCode?: number | null;
}

interface WhatsAppTemplateComposerProps {
  /** Pre-selected recipient phone (in active conversation). Omit when composing to a new recipient. */
  recipientPhone?: string;
  /** Whether the user can type a custom recipient phone number (for new outbound dispatch). */
  allowPhoneInput?: boolean;
  /** Full list of available templates (Meta-synced + curated presets). */
  templates: WhatsAppTemplateDef[];
  /** Meta 24-hour customer service session window state for the active thread. */
  sessionWindow: SessionWindowInfo;
  /** Whether Meta Cloud API secrets are confirmed configured on the server (null = unknown/checking). */
  metaConfigured: boolean | null;
  sending: boolean;
  feedback: SendFeedback | null;
  onClearFeedback: () => void;
  onSend: (payload: SendWhatsAppPayload) => Promise<boolean>;
  /** Optional callback to open the variable customizer modal focused on a template key (`name::language`). */
  onCustomizeTemplate?: (templateKey: string) => void;
}

const CUSTOM_TEMPLATE_ID = '__custom_meta_template__';

export default function WhatsAppTemplateComposer({
  recipientPhone = '',
  allowPhoneInput = false,
  templates,
  sessionWindow,
  metaConfigured,
  sending,
  feedback,
  onClearFeedback,
  onSend,
  onCustomizeTemplate,
}: WhatsAppTemplateComposerProps) {
  const [mode, setMode] = useState<'template' | 'text'>('template');
  const [phoneInput, setPhoneInput] = useState(recipientPhone);

  // Template state
  const [selectedId, setSelectedId] = useState<string>(templates[0]?.id ?? CUSTOM_TEMPLATE_ID);
  const [language, setLanguage] = useState<MetaLanguageCode>(templates[0]?.language ?? 'ar');
  const [params, setParams] = useState<string[]>([]);
  const [headerParams, setHeaderParams] = useState<string[]>([]);
  const [customName, setCustomName] = useState('');
  const [customParamCount, setCustomParamCount] = useState(1);

  // Free-form 24h text state
  const [freeText, setFreeText] = useState('');

  // Keep phone synced when switching conversations
  useEffect(() => {
    if (!allowPhoneInput) {
      setPhoneInput(recipientPhone);
    }
  }, [recipientPhone, allowPhoneInput]);

  // Outside 24h window, enforce Meta-approved template mode automatically
  useEffect(() => {
    if (!sessionWindow.open && mode === 'text') {
      setMode('template');
    }
  }, [sessionWindow.open, mode]);

  const isCustom = selectedId === CUSTOM_TEMPLATE_ID;
  const activeTemplate = useMemo(
    () => (isCustom ? null : templates.find((t) => t.id === selectedId) ?? templates[0] ?? null),
    [isCustom, selectedId, templates],
  );

  // Reset variable fields & language when switching selected template (applying saved defaults/bindings)
  useEffect(() => {
    if (isCustom) {
      setParams((prev) => Array.from({ length: customParamCount }, (_, i) => prev[i] ?? ''));
      setHeaderParams([]);
      return;
    }
    if (activeTemplate) {
      setLanguage(activeTemplate.language);
      setParams(resolveTemplateVariablesForContext(activeTemplate.variables));
      setHeaderParams(
        activeTemplate.headerVariables
          ? resolveTemplateVariablesForContext(activeTemplate.headerVariables)
          : [],
      );
    }
  }, [activeTemplate, isCustom, customParamCount]);

  const syncedTemplates = useMemo(
    () => templates.filter((t) => t.source === 'meta_synced'),
    [templates],
  );
  const presetTemplates = useMemo(
    () => templates.filter((t) => t.source === 'preset'),
    [templates],
  );

  const normalizedPhone = normalizePhoneDigits(allowPhoneInput ? phoneInput : recipientPhone);
  const phoneValid = isValidPhoneDigits(normalizedPhone);

  const effectiveTemplateName = isCustom ? customName.trim() : activeTemplate?.name ?? '';
  const templateNameValid = isValidMetaTemplateName(effectiveTemplateName);

  const expectedParamCount = isCustom
    ? customParamCount
    : activeTemplate?.variables.length ?? 0;

  const expectedHeaderParamCount = isCustom ? 0 : activeTemplate?.headerVariables?.length ?? 0;

  const trimmedParams = useMemo(
    () => params.slice(0, expectedParamCount).map((p) => p.trim()),
    [params, expectedParamCount],
  );

  const trimmedHeaderParams = useMemo(
    () => headerParams.slice(0, expectedHeaderParamCount).map((p) => p.trim()),
    [headerParams, expectedHeaderParamCount],
  );

  const missingParamIndices = useMemo(() => {
    const missing: number[] = [];
    for (let i = 0; i < expectedParamCount; i++) {
      if (!trimmedParams[i]) missing.push(i + 1);
    }
    return missing;
  }, [expectedParamCount, trimmedParams]);

  const missingHeaderIndices = useMemo(() => {
    const missing: number[] = [];
    for (let i = 0; i < expectedHeaderParamCount; i++) {
      if (!trimmedHeaderParams[i]) missing.push(i + 1);
    }
    return missing;
  }, [expectedHeaderParamCount, trimmedHeaderParams]);

  const previewHeaderText = useMemo(() => {
    if (mode !== 'template' || isCustom || !activeTemplate?.headerText) return '';
    return renderTemplatePreview(activeTemplate.headerText, trimmedHeaderParams);
  }, [mode, isCustom, activeTemplate, trimmedHeaderParams]);

  const previewText = useMemo(() => {
    if (mode === 'text') return freeText.trim();
    if (isCustom) {
      const filled = trimmedParams.filter(Boolean);
      if (!effectiveTemplateName) return 'أدخل اسم القالب المعتمد في Meta Business Manager لعرض المعاينة.';
      return filled.length > 0
        ? `[قالب Meta: ${effectiveTemplateName}]\nالمتغيرات: ${filled.map((v, i) => `{{${i + 1}}}=${v}`).join(' · ')}`
        : `[قالب Meta: ${effectiveTemplateName}] (بدون متغيرات)`;
    }
    return renderTemplatePreview(activeTemplate?.body ?? '', trimmedParams);
  }, [mode, freeText, isCustom, trimmedParams, effectiveTemplateName, activeTemplate]);

  const hasDefaultsConfigured = useMemo(() => {
    if (isCustom || !activeTemplate) return false;
    return [...activeTemplate.variables, ...(activeTemplate.headerVariables ?? [])].some(
      (v) => Boolean(v.defaultValue?.trim()) || v.binding === 'sales_phone' || v.binding === 'sales_email',
    );
  }, [isCustom, activeTemplate]);

  const canSubmit = useMemo(() => {
    if (sending || !phoneValid) return false;
    if (mode === 'text') {
      return sessionWindow.open && freeText.trim().length > 0;
    }
    return templateNameValid && missingParamIndices.length === 0 && missingHeaderIndices.length === 0;
  }, [sending, phoneValid, mode, sessionWindow.open, freeText, templateNameValid, missingParamIndices, missingHeaderIndices]);

  const handleParamChange = (idx: number, val: string) => {
    onClearFeedback();
    setParams((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleHeaderParamChange = (idx: number, val: string) => {
    onClearFeedback();
    setHeaderParams((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    const ok =
      mode === 'template'
        ? await onSend({
            to: normalizedPhone,
            template: effectiveTemplateName,
            language,
            parameters: trimmedParams.filter(Boolean),
            ...(trimmedHeaderParams.length > 0
              ? { header_parameters: trimmedHeaderParams.filter(Boolean) }
              : {}),
            rendered_body: previewHeaderText
              ? `${previewHeaderText}\n${previewText}`
              : previewText,
          })
        : await onSend({
            to: normalizedPhone,
            body: freeText.trim(),
          });

    if (ok) {
      if (mode === 'text') {
        setFreeText('');
      } else {
        setParams(
          !isCustom && activeTemplate
            ? resolveTemplateVariablesForContext(activeTemplate.variables)
            : Array.from({ length: expectedParamCount }, () => ''),
        );
        setHeaderParams(
          !isCustom && activeTemplate?.headerVariables
            ? resolveTemplateVariablesForContext(activeTemplate.headerVariables)
            : [],
        );
        if (allowPhoneInput) setPhoneInput('');
      }
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-[var(--a-border)] bg-[var(--a-surface)] p-4 space-y-3"
    >
      {/* Mode Switch + 24h Window Rule */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="a-segmented" role="group" aria-label="وضع الإرسال">
          <button
            type="button"
            aria-pressed={mode === 'template'}
            onClick={() => {
              setMode('template');
              onClearFeedback();
            }}
            className="inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            قالب Meta معتمد
          </button>
          {!allowPhoneInput && (
            <button
              type="button"
              aria-pressed={mode === 'text'}
              disabled={!sessionWindow.open}
              onClick={() => {
                setMode('text');
                onClearFeedback();
              }}
              className="inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
              title={
                sessionWindow.open
                  ? 'يمكن إرسال رد نصي مباشر خلال نافذة 24 ساعة'
                  : 'مغلق خارج نافذة 24 ساعة — استخدم قالب Meta معتمد'
              }
            >
              <MessageSquare className="w-3.5 h-3.5" />
              رد نصي حر
            </button>
          )}
        </div>

        <span
          className={`a-pill text-[11px] ${sessionWindow.open ? 'a-pill-green' : 'a-pill-amber'}`}
        >
          <Clock className="w-3 h-3" />
          {allowPhoneInput
            ? 'بدء محادثة جديدة — قوالب Meta المعتمدة فقط'
            : sessionWindow.open
              ? `نافذة 24 ساعة مفتوحة (متبقي ~${sessionWindow.hoursRemaining} س)`
              : 'خارج نافذة 24 ساعة — الإرسال بالقوالب المعتمدة فقط'}
        </span>
      </div>

      {/* Recipient phone input for New Outbound Dispatch */}
      {allowPhoneInput && (
        <div className="space-y-1">
          <label className="block text-xs font-medium text-[var(--a-text)]">
            رقم واتساب العميل (يُقبل 05xxxxxxxx أو الصيغة الدولية 9665xxxxxxxx)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="tel"
              dir="ltr"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value);
                onClearFeedback();
              }}
              placeholder="0551234567 أو 966551234567"
              className="a-input font-mono text-start"
              required
            />
            {phoneInput.trim() && (
              <span
                className={`a-pill shrink-0 ${phoneValid ? 'a-pill-green' : 'a-pill-rose'}`}
                dir="ltr"
              >
                {phoneValid ? `+${normalizedPhone}` : 'رقم غير صالح'}
              </span>
            )}
          </div>
        </div>
      )}

      {mode === 'template' ? (
        <div className="space-y-3">
          {/* Template Selector + Language */}
          <div className="grid sm:grid-cols-[1fr_200px] gap-2.5">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--a-text-muted)]">
                اختر قالب Meta المعتمد
              </label>
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  onClearFeedback();
                }}
                className="a-input"
              >
                {syncedTemplates.length > 0 && (
                  <optgroup label="قوالب معتمدة متزامنة من Meta">
                    {syncedTemplates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.language}) — {CATEGORY_LABELS[t.category]}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="قوالب فحم النخلة المعتمدة">
                  {presetTemplates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.titleAr} ({t.name})
                    </option>
                  ))}
                </optgroup>
                <optgroup label="إدخال يدوي">
                  <option value={CUSTOM_TEMPLATE_ID}>
                    قالب Meta مخصص (إدخال اسم القالب يدوياً)
                  </option>
                </optgroup>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[var(--a-text-muted)]">
                رمز لغة القالب في Meta
              </label>
              <select
                value={language}
                onChange={(e) => {
                  setLanguage(e.target.value as MetaLanguageCode);
                  onClearFeedback();
                }}
                className="a-input"
              >
                {META_LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Custom Meta template name input */}
          {isCustom && (
            <div className="grid sm:grid-cols-[1fr_auto] gap-2.5 items-end">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[var(--a-text-muted)]">
                  اسم القالب في Meta Business Manager (أحرف إنجليزية صغيرة وشرطة سفلية فقط)
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={customName}
                  onChange={(e) => {
                    setCustomName(e.target.value.toLowerCase());
                    onClearFeedback();
                  }}
                  placeholder="order_confirmed"
                  className="a-input font-mono"
                />
                {customName.trim() && !templateNameValid && (
                  <p className="text-xs text-[var(--a-ember)]">
                    يجب أن يحتوي الاسم على أحرف إنجليزية صغيرة وأرقام و _ فقط (بدون مسافات).
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomParamCount((c) => Math.max(0, c - 1))}
                  disabled={customParamCount === 0}
                  className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)] disabled:opacity-40"
                  title="إزالة متغير"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs text-[var(--a-text-muted)] px-1">
                  {customParamCount} متغيرات
                </span>
                <button
                  type="button"
                  onClick={() => setCustomParamCount((c) => Math.min(10, c + 1))}
                  disabled={customParamCount >= 10}
                  className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)] disabled:opacity-40"
                  title="إضافة متغير"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Variable Actions Header + Header/Body variable inputs */}
          {!isCustom && activeTemplate && (onCustomizeTemplate || hasDefaultsConfigured) && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--a-text-muted)]">
                <span>متغيرات القالب ({expectedHeaderParamCount + expectedParamCount})</span>
                {activeTemplate.customized && (
                  <span className="a-pill a-pill-gold text-[10px]">مخصّص</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {hasDefaultsConfigured && (
                  <button
                    type="button"
                    onClick={() => {
                      setParams(resolveTemplateVariablesForContext(activeTemplate.variables));
                      setHeaderParams(
                        activeTemplate.headerVariables
                          ? resolveTemplateVariablesForContext(activeTemplate.headerVariables)
                          : [],
                      );
                    }}
                    className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)] text-[11px]"
                  >
                    تعبئة الافتراضي
                  </button>
                )}
                {onCustomizeTemplate && (
                  <button
                    type="button"
                    onClick={() =>
                      onCustomizeTemplate(
                        getTemplateKey(activeTemplate.name, activeTemplate.language),
                      )
                    }
                    className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)] text-[11px]"
                  >
                    <SlidersHorizontal className="w-3 h-3" style={{ color: 'var(--a-palm)' }} />
                    تخصيص المتغيرات
                  </button>
                )}
              </div>
            </div>
          )}

          {expectedHeaderParamCount > 0 && (
            <div className="grid sm:grid-cols-2 gap-2.5">
              {Array.from({ length: expectedHeaderParamCount }, (_, idx) => {
                const metaField = activeTemplate?.headerVariables?.[idx];
                return (
                  <div key={`h-${idx}`} className="space-y-1">
                    <label className="flex items-center justify-between text-xs font-medium text-[var(--a-text-muted)]">
                      <span>{metaField?.label ?? `متغير العنوان {{${idx + 1}}}`}</span>
                      <span className="font-mono text-[10px] opacity-75">{`Header {{${idx + 1}}}`}</span>
                    </label>
                    <input
                      type="text"
                      value={headerParams[idx] ?? ''}
                      onChange={(e) => handleHeaderParamChange(idx, e.target.value)}
                      placeholder={metaField?.placeholder ?? `أدخل قيمة عنوان {{${idx + 1}}}`}
                      maxLength={120}
                      className="a-input text-sm"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Dynamic {{1}}, {{2}}, ... template variable inputs */}
          {expectedParamCount > 0 && (
            <div className="grid sm:grid-cols-3 gap-2.5">
              {Array.from({ length: expectedParamCount }, (_, idx) => {
                const metaField = !isCustom ? activeTemplate?.variables[idx] : null;
                return (
                  <div key={idx} className="space-y-1">
                    <label className="flex items-center justify-between text-xs font-medium text-[var(--a-text-muted)]">
                      <span>{metaField?.label ?? `المتغير {{${idx + 1}}}`}</span>
                      <span className="font-mono text-[10px] opacity-75">{`{{${idx + 1}}}`}</span>
                    </label>
                    <input
                      type="text"
                      value={params[idx] ?? ''}
                      onChange={(e) => handleParamChange(idx, e.target.value)}
                      placeholder={metaField?.placeholder ?? `أدخل قيمة {{${idx + 1}}}`}
                      maxLength={240}
                      className="a-input text-sm"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Live WhatsApp Message Preview */}
          <div className="rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-2)] p-3 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[var(--a-palm)]">
                <Sparkles className="w-3.5 h-3.5" />
                معاينة الرسالة قبل الإرسال
              </span>
              <div className="flex items-center gap-1.5">
                {effectiveTemplateName && (
                  <span className="a-tag font-mono text-[11px]" dir="ltr">
                    {effectiveTemplateName} · {language}
                  </span>
                )}
                {!isCustom && activeTemplate && (
                  <span className="a-pill a-pill-blue text-[10px]">
                    {CATEGORY_LABELS[activeTemplate.category]}
                  </span>
                )}
              </div>
            </div>
            {previewHeaderText && (
              <p className="text-sm font-bold text-[var(--a-text)]">{previewHeaderText}</p>
            )}
            <p className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--a-text)]">
              {previewText}
            </p>
            {!isCustom && activeTemplate?.footerText && (
              <p className="text-[11px] text-[var(--a-text-muted)] pt-1 border-t border-[var(--a-border)]">
                {activeTemplate.footerText}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[var(--a-text-muted)]">
            رسالة نصية مباشرة (متاحة ضمن نافذة الرد 24 ساعة)
          </label>
          <textarea
            rows={3}
            value={freeText}
            onChange={(e) => {
              setFreeText(e.target.value);
              onClearFeedback();
            }}
            maxLength={4000}
            placeholder="اكتب ردك المباشر للعميل..."
            className="a-input resize-none"
          />
          <div className="text-[11px] text-[var(--a-text-muted)] text-end">
            {freeText.length} / 4000
          </div>
        </div>
      )}

      {/* Server Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2.5 text-xs flex items-start gap-2 ${
            feedback.kind === 'success'
              ? 'bg-[var(--a-surface-2)] border-[var(--a-palm)] text-[var(--a-palm)]'
              : feedback.kind === 'config'
                ? 'bg-[var(--a-surface-2)] border-[var(--a-border-strong)] text-[var(--a-text)]'
                : 'bg-[var(--a-surface-2)] border-[var(--a-ember)] text-[var(--a-ember)]'
          }`}
        >
          {feedback.kind === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <p className="font-medium leading-relaxed">{feedback.message}</p>
            {feedback.kind === 'config' && (
              <p className="text-[11px] text-[var(--a-text-muted)]" dir="ltr">
                Supabase Edge Function Secrets: META_WABA_TOKEN, META_WABA_PHONE_ID (optional: META_WABA_ID)
              </p>
            )}
          </div>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="text-xs text-[var(--a-text-muted)]">
          {metaConfigured === false
            ? 'يتطلب ضبط مفاتيح Meta على خادم Supabase لتفعيل الإرسال الحي.'
            : mode === 'template' && missingParamIndices.length > 0
              ? `أكمل المتغيرات المطلوبة: ${missingParamIndices.map((n) => `{{${n}}}`).join('، ')}`
              : 'الإرسال يتم مباشرة عبر Meta WhatsApp Cloud API ويوثّق في سجل المحادثة.'}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="a-btn disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {sending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              جارٍ الإرسال عبر Meta...
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              {mode === 'template' ? 'إرسال القالب عبر Meta' : 'إرسال الرد'}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
