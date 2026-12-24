import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  CATEGORY_LABELS,
  VARIABLE_BINDING_OPTIONS,
  type TemplateSyncSummary,
  type TemplateVariableCustomization,
  type TemplateVariableField,
  type VariableBindingKey,
  type WhatsAppTemplateDef,
  getTemplateKey,
  renderTemplatePreview,
  validateTemplateCustomization,
} from '@/admin/data/whatsappTemplates';
import { AdminSyncBanner } from '@/admin/components/AdminSyncBanner';

interface WhatsAppTemplateManagerModalProps {
  open: boolean;
  onClose: () => void;
  /** Merged templates (synced + preset + current overrides). */
  templates: WhatsAppTemplateDef[];
  /** Raw saved customizations from Supabase admin_module_state. */
  customizations: TemplateVariableCustomization[];
  /** Optional initial template id or key (`name::language`) to focus on open. */
  initialTemplateKey?: string | null;
  /** Meta sync controls */
  syncingTemplates: boolean;
  syncAvailable: boolean;
  lastSyncedAt: string | null;
  syncSummary: TemplateSyncSummary | null;
  onSyncNow: () => void;
  /** Supabase sync banner state for overrides persistence */
  overridesConfigured: boolean;
  overridesLoading: boolean;
  overridesSaving: boolean;
  overridesError: string | null;
  overridesConflict: boolean;
  overridesVersion: number;
  overridesUpdatedAt: string | null;
  onReloadOverrides: () => void;
  onSaveCustomizations: (
    next: TemplateVariableCustomization[],
    successMessage?: string,
  ) => Promise<boolean>;
}

type FilterMode = 'all' | 'meta_synced' | 'preset' | 'customized';

function sampleForField(field: TemplateVariableField): string {
  if (field.defaultValue?.trim()) return field.defaultValue.trim();
  const bindingOpt = VARIABLE_BINDING_OPTIONS.find((o) => o.key === (field.binding ?? 'manual'));
  if (bindingOpt?.sample) return bindingOpt.sample;
  return `{{${field.index}}}`;
}

export default function WhatsAppTemplateManagerModal({
  open,
  onClose,
  templates,
  customizations,
  initialTemplateKey,
  syncingTemplates,
  syncAvailable,
  lastSyncedAt,
  syncSummary,
  onSyncNow,
  overridesConfigured,
  overridesLoading,
  overridesSaving,
  overridesError,
  overridesConflict,
  overridesVersion,
  overridesUpdatedAt,
  onReloadOverrides,
  onSaveCustomizations,
}: WhatsAppTemplateManagerModalProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedKey, setSelectedKey] = useState<string>('');

  // Editable draft for the selected template
  const [draftTitle, setDraftTitle] = useState('');
  const [draftVars, setDraftVars] = useState<TemplateVariableField[]>([]);
  const [draftHeaderVars, setDraftHeaderVars] = useState<TemplateVariableField[]>([]);
  const [dirty, setDirty] = useState(false);

  // Pick initial template whenever modal opens
  useEffect(() => {
    if (!open) return;
    if (initialTemplateKey) {
      setSelectedKey(initialTemplateKey);
    } else if (!selectedKey && templates[0]) {
      setSelectedKey(getTemplateKey(templates[0].name, templates[0].language));
    }
  }, [open, initialTemplateKey, templates, selectedKey]);

  const activeTemplate = useMemo(
    () =>
      templates.find((t) => getTemplateKey(t.name, t.language) === selectedKey) ??
      templates[0] ??
      null,
    [templates, selectedKey],
  );

  // Hydrate draft fields when switching active template
  useEffect(() => {
    if (!open || !activeTemplate) return;
    setDraftTitle(activeTemplate.titleAr);
    setDraftVars(
      activeTemplate.variables.map((v) => ({
        index: v.index,
        label: v.label,
        placeholder: v.placeholder,
        defaultValue: v.defaultValue ?? '',
        binding: v.binding ?? 'manual',
      })),
    );
    setDraftHeaderVars(
      (activeTemplate.headerVariables ?? []).map((v) => ({
        index: v.index,
        label: v.label,
        placeholder: v.placeholder,
        defaultValue: v.defaultValue ?? '',
        binding: v.binding ?? 'manual',
      })),
    );
    setDirty(false);
  }, [open, activeTemplate]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const filteredTemplates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return templates.filter((t) => {
      if (filterMode === 'meta_synced' && t.source !== 'meta_synced') return false;
      if (filterMode === 'preset' && t.source !== 'preset') return false;
      if (filterMode === 'customized' && !t.customized) return false;
      if (!q) return true;
      return (
        t.titleAr.toLowerCase().includes(q) ||
        t.name.toLowerCase().includes(q) ||
        t.language.toLowerCase().includes(q)
      );
    });
  }, [templates, search, filterMode]);

  const stats = useMemo(
    () => ({
      total: templates.length,
      synced: templates.filter((t) => t.source === 'meta_synced').length,
      customized: templates.filter((t) => t.customized).length,
    }),
    [templates],
  );

  if (!open) return null;

  const updateField = (
    target: 'body' | 'header',
    idx: number,
    patch: Partial<TemplateVariableField>,
  ) => {
    const setter = target === 'body' ? setDraftVars : setDraftHeaderVars;
    setter((prev) => prev.map((f, i) => (i === idx ? { ...f, ...patch } : f)));
    setDirty(true);
  };

  const handleSave = async () => {
    if (!activeTemplate) return;
    const key = getTemplateKey(activeTemplate.name, activeTemplate.language);
    const payload: TemplateVariableCustomization = {
      templateKey: key,
      name: activeTemplate.name,
      language: activeTemplate.language,
      titleAr: draftTitle.trim() || activeTemplate.titleAr,
      variables: draftVars.map((v) => ({
        index: v.index,
        label: v.label.trim(),
        placeholder: v.placeholder.trim(),
        defaultValue: v.defaultValue?.trim() ?? '',
        binding: v.binding ?? 'manual',
      })),
      ...(draftHeaderVars.length > 0
        ? {
            headerVariables: draftHeaderVars.map((v) => ({
              index: v.index,
              label: v.label.trim(),
              placeholder: v.placeholder.trim(),
              defaultValue: v.defaultValue?.trim() ?? '',
              binding: v.binding ?? 'manual',
            })),
          }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    const valid = validateTemplateCustomization(payload);
    if (valid.ok === false && 'error' in valid) {
      toast.error(valid.error);
      return;
    }

    const others = customizations.filter(
      (c) => getTemplateKey(c.name, c.language) !== key,
    );
    const ok = await onSaveCustomizations(
      [payload, ...others],
      `تم حفظ تخصيص متغيرات قالب "${payload.titleAr}"`,
    );
    if (ok) setDirty(false);
  };

  const handleReset = async () => {
    if (!activeTemplate) return;
    const key = getTemplateKey(activeTemplate.name, activeTemplate.language);
    const next = customizations.filter(
      (c) => getTemplateKey(c.name, c.language) !== key,
    );
    const ok = await onSaveCustomizations(
      next,
      `تمت استعادة الإعدادات الافتراضية لقالب "${activeTemplate.name}"`,
    );
    if (ok) setDirty(false);
  };

  const previewHeader = activeTemplate?.headerText
    ? renderTemplatePreview(
        activeTemplate.headerText,
        draftHeaderVars.map(sampleForField),
      )
    : '';
  const previewBody = activeTemplate
    ? renderTemplatePreview(activeTemplate.body, draftVars.map(sampleForField))
    : '';

  const activeIsCustomized = Boolean(activeTemplate?.customized);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="إدارة ومزامنة قوالب واتساب وتخصيص المتغيرات"
    >
      <div className="a-card w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden bg-[var(--a-surface)] border border-[var(--a-border)] shadow-2xl">
        {/* Top Modal Header */}
        <header className="px-5 py-4 border-b border-[var(--a-border)] bg-[var(--a-surface-2)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl grid place-items-center shrink-0"
              style={{ background: 'var(--a-soft)', color: 'var(--a-palm)' }}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--a-text)]">
                مزامنة قوالب واتساب وتخصيص المتغيرات
              </h2>
              <p className="text-xs text-[var(--a-text-muted)]">
                خصّص تسميات المتغيرات والقيم الافتراضية والربط التلقائي مع الطلبات وعروض الأسعار ({stats.total} قالب · {stats.synced} متزامن · {stats.customized} مخصّص).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onSyncNow}
              disabled={syncingTemplates}
              className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)]"
              title={
                syncAvailable
                  ? 'جلب أحدث القوالب المعتمدة من Meta Business Manager'
                  : 'يتطلب ضبط META_WABA_ID على خادم Supabase للمزامنة الحية'
              }
            >
              {syncingTemplates ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--a-palm)' }} />
              )}
              <span>مزامنة قوالب Meta</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="a-icon-btn w-8 h-8"
              aria-label="إغلاق"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Sync Status + Persistence Banner */}
        <div className="px-5 pt-3 space-y-2">
          <AdminSyncBanner
            isConfigured={overridesConfigured}
            loading={overridesLoading}
            saving={overridesSaving}
            error={overridesError}
            conflict={overridesConflict}
            version={overridesVersion}
            updatedAt={overridesUpdatedAt}
            onReload={onReloadOverrides}
          />

          {(lastSyncedAt || syncSummary) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--a-border)] bg-[var(--a-surface-2)] px-3 py-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-[var(--a-text-muted)]">
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--a-palm)' }} />
                <span>
                  آخر مزامنة مع Meta:{' '}
                  {lastSyncedAt
                    ? new Date(lastSyncedAt).toLocaleString('ar-SA')
                    : 'لم تتم المزامنة بعد'}
                </span>
              </div>
              {syncSummary && (
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="a-pill a-pill-green">+{syncSummary.added} جديد</span>
                  <span className="a-pill a-pill-blue">{syncSummary.updated} محدّث</span>
                  {syncSummary.removed > 0 && (
                    <span className="a-pill a-pill-amber">{syncSummary.removed} مُزال</span>
                  )}
                  <span className="a-pill">{syncSummary.unchanged} بدون تغيير</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Main Split Content */}
        <div className="flex-1 min-h-0 grid md:grid-cols-[310px_1fr] gap-0 overflow-hidden mt-3 border-t border-[var(--a-border)]">
          {/* Template List Sidebar */}
          <aside className="flex flex-col border-e border-[var(--a-border)] min-h-0 bg-[var(--a-surface-2)]/40">
            <div className="p-3 space-y-2 border-b border-[var(--a-border)]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--a-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="بحث باسم القالب أو اللغة..."
                  className="a-input ps-8 py-1.5 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'meta_synced', label: 'Meta' },
                    { id: 'preset', label: 'جاهزة' },
                    { id: 'customized', label: 'مخصّصة' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFilterMode(item.id)}
                    aria-pressed={filterMode === item.id}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium border transition ${
                      filterMode === item.id
                        ? 'border-[var(--a-palm)] bg-[var(--a-soft)] text-[var(--a-palm)]'
                        : 'border-[var(--a-border)] text-[var(--a-text-muted)] hover:text-[var(--a-text)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto a-scroll p-2 space-y-1.5">
              {filteredTemplates.length === 0 ? (
                <div className="p-6 text-center text-xs text-[var(--a-text-muted)]">
                  لا توجد قوالب مطابقة للتصفية الحالية.
                </div>
              ) : (
                filteredTemplates.map((t) => {
                  const key = getTemplateKey(t.name, t.language);
                  const active = activeTemplate && getTemplateKey(activeTemplate.name, activeTemplate.language) === key;
                  const totalVars = (t.headerVariables?.length ?? 0) + t.variables.length;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedKey(key)}
                      className={`w-full text-start p-2.5 rounded-lg border transition space-y-1 ${
                        active
                          ? 'bg-[var(--a-surface)] border-[var(--a-palm)]'
                          : 'border-transparent hover:bg-[var(--a-surface)] hover:border-[var(--a-border)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--a-text)] truncate">
                          {t.titleAr}
                        </span>
                        {t.customized && (
                          <span className="a-pill a-pill-gold text-[10px] shrink-0">مخصّص</span>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--a-text-muted)]">
                        <span className="font-mono truncate" dir="ltr">
                          {t.name} ({t.language})
                        </span>
                        <span className="shrink-0">{totalVars} متغير</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            t.source === 'meta_synced'
                              ? 'a-pill-green'
                              : 'bg-[var(--a-surface-2)] text-[var(--a-text-muted)]'
                          }`}
                        >
                          {t.source === 'meta_synced' ? 'متزامن من Meta' : 'قالب جاهز'}
                        </span>
                        <span className="text-[10px] text-[var(--a-text-muted)]">
                          {CATEGORY_LABELS[t.category]}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Variable Editor Panel */}
          <section className="flex-1 min-h-0 overflow-y-auto a-scroll p-5 space-y-5">
            {!activeTemplate ? (
              <div className="py-16 text-center text-sm text-[var(--a-text-muted)]">
                اختر قالباً من القائمة لتخصيص متغيراته.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-[220px]">
                    <label className="block text-xs font-medium text-[var(--a-text-muted)]">
                      الاسم المعروض للقالب داخل لوحة الإدارة
                    </label>
                    <input
                      type="text"
                      value={draftTitle}
                      onChange={(e) => {
                        setDraftTitle(e.target.value);
                        setDirty(true);
                      }}
                      maxLength={100}
                      className="a-input text-sm font-semibold"
                    />
                  </div>
                  <div className="space-y-1 text-end">
                    <div className="text-[11px] text-[var(--a-text-muted)]">المعرّف في Meta</div>
                    <div className="a-tag font-mono text-xs" dir="ltr">
                      {activeTemplate.name} · {activeTemplate.language}
                    </div>
                  </div>
                </div>

                {/* Header Variables Editor (if present) */}
                {draftHeaderVars.length > 0 && (
                  <div className="space-y-2.5">
                    <h3 className="text-xs font-bold text-[var(--a-text)]">
                      متغيرات العنوان (Header Variables)
                    </h3>
                    {draftHeaderVars.map((field, idx) => (
                      <VariableFieldEditorCard
                        key={`h-${field.index}`}
                        field={field}
                        badge={`Header {{${field.index}}}`}
                        onChange={(patch) => updateField('header', idx, patch)}
                      />
                    ))}
                  </div>
                )}

                {/* Body Variables Editor */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold text-[var(--a-text)]">
                    متغيرات نص الرسالة (Body Variables)
                  </h3>
                  {draftVars.length === 0 ? (
                    <div className="rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-2)] p-4 text-xs text-[var(--a-text-muted)]">
                      هذا القالب لا يحتوي على متغيرات ديناميكية (`{'{{1}}'}`). يمكنك تعديل اسمه المعروض فقط.
                    </div>
                  ) : (
                    draftVars.map((field, idx) => (
                      <VariableFieldEditorCard
                        key={`b-${field.index}`}
                        field={field}
                        badge={`{{${field.index}}}`}
                        onChange={(patch) => updateField('body', idx, patch)}
                      />
                    ))
                  )}
                </div>

                {/* Live Rendered Preview */}
                <div className="rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-2)] p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--a-palm)' }}>
                      <Sparkles className="w-3.5 h-3.5" />
                      معاينة حيّة بالقيم الافتراضية ونماذج الربط
                    </span>
                    <span className="text-[10px] text-[var(--a-text-muted)]">
                      {CATEGORY_LABELS[activeTemplate.category]}
                    </span>
                  </div>
                  <div className="rounded-xl border border-[var(--a-border)] bg-[var(--a-surface)] p-3.5 space-y-1.5 max-w-xl">
                    {previewHeader && (
                      <div className="text-sm font-bold text-[var(--a-text)]">
                        {previewHeader}
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-[var(--a-text)]">
                      {previewBody}
                    </p>
                    {activeTemplate.footerText && (
                      <div className="text-[11px] text-[var(--a-text-muted)] pt-1 border-t border-[var(--a-border)]">
                        {activeTemplate.footerText}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </div>

        {/* Footer Actions */}
        <footer className="px-5 py-3 border-t border-[var(--a-border)] bg-[var(--a-surface-2)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {activeIsCustomized && (
              <button
                type="button"
                onClick={() => void handleReset()}
                disabled={overridesSaving}
                className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                استعادة الافتراضي
              </button>
            )}
            <span className="text-xs text-[var(--a-text-muted)]">
              {dirty ? 'لديك تعديلات غير محفوظة' : 'جميع التخصيصات محدثة'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)]"
            >
              إغلاق
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={!activeTemplate || overridesSaving || !dirty}
              className="a-btn a-btn-sm disabled:opacity-50"
            >
              {overridesSaving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              حفظ تخصيص المتغيرات
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

function VariableFieldEditorCard({
  field,
  badge,
  onChange,
}: {
  field: TemplateVariableField;
  badge: string;
  onChange: (patch: Partial<TemplateVariableField>) => void;
}) {
  return (
    <div className="rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-2)]/50 p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--a-text)]">
          تخصيص المتغير
        </span>
        <span className="a-tag font-mono text-[11px]" dir="ltr">
          {badge}
        </span>
      </div>

      <div className="grid sm:grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className="block text-[11px] text-[var(--a-text-muted)]">
            عنوان الحقل (Label)
          </label>
          <input
            type="text"
            value={field.label}
            onChange={(e) => onChange({ label: e.target.value })}
            maxLength={80}
            placeholder="مثال: اسم العميل"
            className="a-input text-xs py-1.5"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] text-[var(--a-text-muted)]">
            النص الإرشادي (Placeholder)
          </label>
          <input
            type="text"
            value={field.placeholder}
            onChange={(e) => onChange({ placeholder: e.target.value })}
            maxLength={120}
            placeholder="مثال: أ. خالد العتيبي"
            className="a-input text-xs py-1.5"
          />
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] text-[var(--a-text-muted)]">
            مصدر التعبئة التلقائية (Binding)
          </label>
          <select
            value={field.binding ?? 'manual'}
            onChange={(e) =>
              onChange({ binding: e.target.value as VariableBindingKey })
            }
            className="a-input text-xs py-1.5"
          >
            {VARIABLE_BINDING_OPTIONS.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-[11px] text-[var(--a-text-muted)]">
            القيمة الافتراضية / الاحتياطية (Default)
          </label>
          <input
            type="text"
            value={field.defaultValue ?? ''}
            onChange={(e) => onChange({ defaultValue: e.target.value })}
            maxLength={240}
            placeholder={
              field.binding === 'static_default'
                ? 'تُرسل هذه القيمة تلقائياً دائماً'
                : 'تُستخدم إذا كان المصدر فارغاً'
            }
            className="a-input text-xs py-1.5"
          />
        </div>
      </div>
    </div>
  );
}
