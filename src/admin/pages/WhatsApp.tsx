import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Clock,
  Copy,
  FileText,
  Loader2,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import WhatsAppTemplateComposer, {
  type SendFeedback,
  type SendWhatsAppPayload,
} from '@/admin/components/WhatsAppTemplateComposer';
import WhatsAppTemplateManagerModal from '@/admin/components/WhatsAppTemplateManagerModal';
import { useAdminModuleState } from '@/admin/hooks/useAdminModuleState';
import {
  PRESET_WHATSAPP_TEMPLATES,
  type TemplateSyncSummary,
  type TemplateVariableCustomization,
  type WhatsAppTemplateDef,
  buildTemplateDefFromMeta,
  compute24HourWindow,
  computeTemplateSyncSummary,
  formatPhoneDisplay,
  getTemplateKey,
  mergeSyncedAndPresetTemplates,
} from '@/admin/data/whatsappTemplates';

type ConvStatus = 'open' | 'pending' | 'resolved' | 'archived';

interface Conv {
  id: string;
  customer_phone: string;
  status: ConvStatus;
  last_message_at: string | null;
  last_message_preview: string | null;
  unread_count: number;
}

interface Msg {
  id: string;
  conversation_id?: string;
  direction: 'inbound' | 'outbound';
  body: string | null;
  template_name: string | null;
  status: 'queued' | 'sent' | 'delivered' | 'read' | 'failed';
  error?: string | null;
  wa_message_id?: string | null;
  created_at: string;
}

interface ParsedFnError {
  message: string;
  errorCode?: string;
  metaCode?: number | null;
  savedMessage?: Msg | null;
  savedConv?: Conv | null;
}

const STATUS_LABELS: Record<ConvStatus, string> = {
  open: 'مفتوحة',
  pending: 'قيد المتابعة',
  resolved: 'مكتملة',
  archived: 'مؤرشفة',
};

const MSG_STATUS_LABELS: Record<Msg['status'], string> = {
  queued: 'قيد الإرسال',
  sent: 'تم الإرسال',
  delivered: 'تم التسليم',
  read: 'تمت القراءة',
  failed: 'فشل الإرسال',
};

async function extractInvokeError(err: unknown): Promise<ParsedFnError> {
  const fallback =
    err instanceof Error ? err.message : 'تعذر الاتصال بخدمة إرسال واتساب.';

  if (err && typeof err === 'object' && 'context' in err) {
    const ctx = (err as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const body = (await ctx.clone().json()) as Record<string, unknown>;
        return {
          message:
            typeof body.error === 'string' && body.error
              ? body.error
              : fallback,
          errorCode: typeof body.error_code === 'string' ? body.error_code : undefined,
          metaCode: typeof body.meta_code === 'number' ? body.meta_code : null,
          savedMessage: (body.message as Msg | null) ?? null,
          savedConv: (body.conversation as Conv | null) ?? null,
        };
      } catch {
        // Ignore body parse errors and fall back to err.message
      }
    }
  }
  return { message: fallback };
}

function DeliveryStatusIcon({ status }: { status: Msg['status'] }) {
  if (status === 'read') return <CheckCheck className="w-3.5 h-3.5 text-sky-300" />;
  if (status === 'delivered') return <CheckCheck className="w-3.5 h-3.5 opacity-85" />;
  if (status === 'sent') return <Check className="w-3.5 h-3.5 opacity-85" />;
  if (status === 'failed') return <AlertTriangle className="w-3.5 h-3.5 text-amber-200" />;
  return <Clock className="w-3 h-3 opacity-75" />;
}

export default function AdminWhatsApp() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);

  // Filters & UI controls
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'open' | 'unread'>('all');
  const [newDispatchOpen, setNewDispatchOpen] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Meta API status & synced approved templates (persisted in Supabase admin_module_state)
  const [metaConfigured, setMetaConfigured] = useState<boolean | null>(null);
  const [syncAvailable, setSyncAvailable] = useState(false);
  const [syncingTemplates, setSyncingTemplates] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncSummary, setSyncSummary] = useState<TemplateSyncSummary | null>(null);
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerFocusKey, setManagerFocusKey] = useState<string | null>(null);

  const syncedState = useAdminModuleState<WhatsAppTemplateDef>('whatsapp_synced_templates');
  const overridesState = useAdminModuleState<TemplateVariableCustomization>('whatsapp_template_overrides');
  const syncedRowsRef = useRef<WhatsAppTemplateDef[]>([]);
  syncedRowsRef.current = syncedState.rows;

  // Send state
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<SendFeedback | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  const allTemplates = useMemo(
    () =>
      mergeSyncedAndPresetTemplates(
        syncedState.rows,
        PRESET_WHATSAPP_TEMPLATES,
        overridesState.rows,
      ),
    [syncedState.rows, overridesState.rows],
  );

  const effectiveLastSyncedAt = useMemo(() => {
    if (lastSyncedAt) return lastSyncedAt;
    const latestFromRows = syncedState.rows.reduce<string | null>((latest, t) => {
      if (!t.lastSyncedAt) return latest;
      if (!latest || t.lastSyncedAt > latest) return t.lastSyncedAt;
      return latest;
    }, null);
    return latestFromRows ?? syncedState.updatedAt;
  }, [lastSyncedAt, syncedState.rows, syncedState.updatedAt]);

  const activeConv = useMemo(
    () => convs.find((c) => c.id === activeId) ?? null,
    [convs, activeId],
  );

  const sessionWindow = useMemo(() => compute24HourWindow(msgs), [msgs]);

  const loadConversations = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('whatsapp_conversations')
      .select('id, customer_phone, status, last_message_at, last_message_preview, unread_count')
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .limit(100);
    setConvs((data ?? []) as Conv[]);
    setLoading(false);
  }, []);

  const loadMessages = useCallback(async (conversationId: string) => {
    setLoadingMsgs(true);
    const { data } = await supabase
      .from('whatsapp_messages')
      .select('id, conversation_id, direction, body, template_name, status, error, wa_message_id, created_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    setMsgs((data ?? []) as Msg[]);
    setLoadingMsgs(false);
  }, []);

  const checkMetaStatus = useCallback(
    async (includeTemplates = false, isManual = false) => {
      if (includeTemplates) setSyncingTemplates(true);
      try {
        const { data, error } = await supabase.functions.invoke('whatsapp-send', {
          body: { action: 'status', include_templates: includeTemplates },
        });
        if (error || !data) {
          setMetaConfigured(false);
          setSyncAvailable(false);
          if (isManual) {
            setFeedback({
              kind: 'config',
              message:
                'تعذر الاتصال بوظيفة whatsapp-send لمزامنة قوالب Meta. تأكد من نشر الوظيفة وضبط META_WABA_TOKEN و META_WABA_ID.',
            });
          }
          return;
        }
        const configured = Boolean(data.configured);
        const canSync = Boolean(data.templates_sync_available);
        setMetaConfigured(configured);
        setSyncAvailable(canSync);

        if (isManual && !canSync) {
          setFeedback({
            kind: 'config',
            message: configured
              ? 'مزامنة القوالب غير مفعلة بعد: أضف متغير META_WABA_ID على الخادم لجلب القوالب المعتمدة تلقائياً.'
              : 'مفاتيح Meta Cloud API غير مضبوطة على الخادم (META_WABA_TOKEN و META_WABA_ID و META_PHONE_NUMBER_ID).',
          });
          return;
        }

        if (data.templates_error) {
          if (isManual) {
            setFeedback({
              kind: 'config',
              message: `تعذر جلب القوالب من Meta: ${data.templates_error}`,
            });
          }
          return;
        }

        if (includeTemplates && Array.isArray(data.templates)) {
          const syncedAt =
            typeof data.synced_at === 'string' && data.synced_at
              ? data.synced_at
              : new Date().toISOString();
          const mapped = data.templates.map((raw: Parameters<typeof buildTemplateDefFromMeta>[0]) =>
            buildTemplateDefFromMeta(raw, syncedAt),
          );
          const summary = computeTemplateSyncSummary(syncedRowsRef.current, mapped);
          setSyncSummary(summary);
          setLastSyncedAt(syncedAt);

          const hasChanges =
            summary.added > 0 || summary.updated > 0 || summary.removed > 0;
          if (mapped.length > 0 || syncedRowsRef.current.length > 0) {
            if (isManual || (syncedState.isConfigured && hasChanges)) {
              await syncedState.persist(
                mapped,
                isManual
                  ? `تمت مزامنة ${mapped.length} قالب معتمد وحفظها في قاعدة البيانات.`
                  : undefined,
              );
            }
          }

          if (isManual) {
            if (mapped.length === 0) {
              setFeedback({
                kind: 'config',
                message:
                  'لا توجد قوالب معتمدة في حساب Meta المربوط حالياً. يمكنك الاستمرار باستخدام القوالب الجاهزة وتخصيص متغيراتها.',
              });
            } else {
              const removedText = summary.removed > 0 ? `، ${summary.removed} مُزال` : '';
              setFeedback({
                kind: 'success',
                message: `تمت مزامنة ${mapped.length} قالب معتمد (+${summary.added} جديد، ${summary.updated} محدّث، ${summary.unchanged} بدون تغيير${removedText}).`,
              });
            }
          }
        }
      } catch {
        setMetaConfigured(false);
        setSyncAvailable(false);
        if (isManual) {
          setFeedback({
            kind: 'error',
            message: 'حدث خطأ غير متوقع أثناء مزامنة قوالب Meta.',
          });
        }
      } finally {
        if (includeTemplates) setSyncingTemplates(false);
      }
    },
    [syncedState],
  );

  useEffect(() => {
    loadConversations();
    checkMetaStatus(true, false);
  }, [loadConversations]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!activeId) {
      setMsgs([]);
      return;
    }
    loadMessages(activeId);

    // Clear unread count when admin opens the conversation
    const current = convs.find((c) => c.id === activeId);
    if (current && current.unread_count > 0) {
      setConvs((prev) =>
        prev.map((c) => (c.id === activeId ? { ...c, unread_count: 0 } : c)),
      );
      supabase
        .from('whatsapp_conversations')
        .update({ unread_count: 0 })
        .eq('id', activeId)
        .then(() => undefined);
    }
  }, [activeId, loadMessages]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll to latest message
  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [msgs.length]);

  const filteredConvs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return convs.filter((c) => {
      if (filterTab === 'open' && c.status !== 'open') return false;
      if (filterTab === 'unread' && c.unread_count <= 0) return false;
      if (!q) return true;
      return (
        c.customer_phone.toLowerCase().includes(q) ||
        (c.last_message_preview ?? '').toLowerCase().includes(q)
      );
    });
  }, [convs, search, filterTab]);

  const totalUnread = useMemo(
    () => convs.reduce((sum, c) => sum + (c.unread_count || 0), 0),
    [convs],
  );

  const handleStatusChange = async (nextStatus: ConvStatus) => {
    if (!activeId) return;
    setConvs((prev) =>
      prev.map((c) => (c.id === activeId ? { ...c, status: nextStatus } : c)),
    );
    await supabase
      .from('whatsapp_conversations')
      .update({ status: nextStatus })
      .eq('id', activeId);
  };

  const handleCopyPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(`+${phone}`);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleSend = async (payload: SendWhatsAppPayload): Promise<boolean> => {
    setSending(true);
    setFeedback(null);
    try {
      const { data, error } = await supabase.functions.invoke('whatsapp-send', {
        body: { action: 'send', ...payload },
      });

      if (error) {
        const parsed = await extractInvokeError(error);
        if (parsed.savedConv) {
          setConvs((prev) => {
            const exists = prev.some((c) => c.id === parsed.savedConv!.id);
            return exists
              ? prev.map((c) => (c.id === parsed.savedConv!.id ? parsed.savedConv! : c))
              : [parsed.savedConv!, ...prev];
          });
          setActiveId(parsed.savedConv.id);
        }
        if (parsed.savedMessage && parsed.savedConv?.id === activeId) {
          setMsgs((prev) => [...prev, parsed.savedMessage!]);
        }

        if (parsed.errorCode === 'meta_not_configured') {
          setMetaConfigured(false);
          setFeedback({ kind: 'config', message: parsed.message });
        } else {
          setFeedback({
            kind: 'error',
            message: parsed.metaCode
              ? `رفضت Meta الطلب (كود ${parsed.metaCode}): ${parsed.message}`
              : parsed.message,
            metaCode: parsed.metaCode,
          });
        }
        return false;
      }

      if (!data?.ok) {
        setFeedback({
          kind: 'error',
          message: data?.error ?? 'تعذر إرسال الرسالة عبر Meta Cloud API.',
        });
        return false;
      }

      setMetaConfigured(true);

      const savedConv = data.conversation as Conv | null;
      const savedMsg = data.message as Msg | null;

      if (savedConv) {
        setConvs((prev) => {
          const rest = prev.filter((c) => c.id !== savedConv.id);
          return [savedConv, ...rest];
        });
        if (newDispatchOpen || activeId !== savedConv.id) {
          setActiveId(savedConv.id);
          setNewDispatchOpen(false);
          await loadMessages(savedConv.id);
        } else if (savedMsg) {
          setMsgs((prev) => [...prev, savedMsg]);
        } else {
          await loadMessages(savedConv.id);
        }
      }

      setFeedback({
        kind: 'success',
        message: payload.template
          ? `تم إرسال قالب "${payload.template}" بنجاح عبر Meta Cloud API.`
          : 'تم إرسال الرسالة النصية بنجاح عبر Meta Cloud API.',
      });
      return true;
    } catch (err) {
      setFeedback({
        kind: 'error',
        message: err instanceof Error ? err.message : 'حدث خطأ غير متوقع أثناء الإرسال.',
      });
      return false;
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="a-container py-6 space-y-4">
      {/* Header */}
      <div className="a-page-header flex-wrap">
        <div>
          <h1 className="a-display flex items-center gap-2">
            <MessageCircle className="w-6 h-6 text-[var(--a-palm)]" />
            صندوق محادثات واتساب (Meta Cloud API)
          </h1>
          <p>
            إرسال قوالب رسائل Meta المعتمدة مباشرة للعملاء ومتابعة حالة التسليم والقراءة الفورية.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live Meta API Status */}
          {metaConfigured === null ? (
            <span className="a-pill">
              <Loader2 className="w-3 h-3 animate-spin" />
              جارٍ التحقق من ربط Meta...
            </span>
          ) : metaConfigured ? (
            <span className="a-pill a-pill-green">متصل بـ Meta Cloud API</span>
          ) : (
            <span className="a-pill a-pill-amber">بانتظار مفاتيح Meta على الخادم</span>
          )}

          <button
            type="button"
            onClick={() => {
              setManagerFocusKey(allTemplates[0] ? getTemplateKey(allTemplates[0].name, allTemplates[0].language) : null);
              setManagerOpen(true);
            }}
            className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[var(--a-palm)]" />
            تخصيص القوالب والمتغيرات
          </button>

          <button
            type="button"
            onClick={() => checkMetaStatus(true, true)}
            disabled={syncingTemplates}
            className="a-btn a-btn-ghost a-btn-sm border border-[var(--a-border)]"
            title={
              syncAvailable
                ? 'جلب أحدث القوالب المعتمدة من Meta Business Manager'
                : 'مزامنة قوالب Meta (تتطلب META_WABA_ID على الخادم)'
            }
          >
            {syncingTemplates ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[var(--a-palm)]" />
            )}
            مزامنة قوالب Meta
          </button>

          <button
            type="button"
            onClick={() => {
              setNewDispatchOpen((v) => !v);
              setFeedback(null);
            }}
            className="a-btn a-btn-sm"
          >
            {newDispatchOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {newDispatchOpen ? 'إغلاق الإرسال الجديد' : 'إرسال قالب لعميل جديد'}
          </button>

          <button
            type="button"
            onClick={() => {
              loadConversations();
              if (activeId) loadMessages(activeId);
            }}
            className="a-icon-btn"
            title="تحديث المحادثات"
            aria-label="تحديث المحادثات"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Sync Summary Strip (shown after manual sync or when last sync timestamp exists) */}
      {(effectiveLastSyncedAt || syncSummary) && (
        <div className="a-card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--a-text-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span>
              القوالب الجاهزة للاستخدام:{' '}
              <strong className="text-[var(--a-text)]">{allTemplates.length}</strong>
            </span>
            {overridesState.rows.length > 0 && (
              <span className="a-pill a-pill-palm">{overridesState.rows.length} مخصّص</span>
            )}
            {syncSummary && (
              <>
                <span className="a-pill a-pill-green">+{syncSummary.added} جديد</span>
                <span className="a-pill a-pill-amber">{syncSummary.updated} محدّث</span>
                {syncSummary.removed > 0 && (
                  <span className="a-pill">{syncSummary.removed} مُزال</span>
                )}
              </>
            )}
          </div>
          {effectiveLastSyncedAt && (
            <span>
              آخر مزامنة:{' '}
              {new Date(effectiveLastSyncedAt).toLocaleString('ar-SA', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
          )}
        </div>
      )}

      {/* New Outbound Template Dispatch Panel */}
      {newDispatchOpen && (
        <div className="a-card overflow-hidden a-fade-up">
          <div className="px-4 py-3 border-b border-[var(--a-border)] bg-[var(--a-surface-2)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--a-palm)]" />
              <span className="text-sm font-semibold text-[var(--a-text)]">
                إرسال قالب Meta معتمد إلى رقم عميل جديد
              </span>
            </div>
            <button
              type="button"
              onClick={() => setNewDispatchOpen(false)}
              className="a-icon-btn w-7 h-7"
              aria-label="إغلاق"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <WhatsAppTemplateComposer
            allowPhoneInput
            templates={allTemplates}
            sessionWindow={{ open: false, hoursRemaining: 0, lastInboundAt: null }}
            metaConfigured={metaConfigured}
            sending={sending}
            feedback={feedback}
            onClearFeedback={() => setFeedback(null)}
            onCustomizeTemplate={(key) => {
              setManagerFocusKey(key);
              setManagerOpen(true);
            }}
            onSend={handleSend}
          />
        </div>
      )}

      {/* Main Split Inbox */}
      <div className="grid lg:grid-cols-[340px_1fr] gap-4 items-start">
        {/* Conversations Sidebar */}
        <div className="a-card overflow-hidden flex flex-col max-h-[76vh]">
          <div className="p-3 border-b border-[var(--a-border)] space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--a-text-muted)] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث برقم العميل أو نص الرسالة..."
                className="a-input ps-9 text-sm"
              />
            </div>

            <div className="a-segmented w-full grid grid-cols-3">
              <button
                type="button"
                aria-pressed={filterTab === 'all'}
                onClick={() => setFilterTab('all')}
              >
                الكل ({convs.length})
              </button>
              <button
                type="button"
                aria-pressed={filterTab === 'open'}
                onClick={() => setFilterTab('open')}
              >
                مفتوحة
              </button>
              <button
                type="button"
                aria-pressed={filterTab === 'unread'}
                onClick={() => setFilterTab('unread')}
              >
                غير مقروءة {totalUnread > 0 ? `(${totalUnread})` : ''}
              </button>
            </div>
          </div>

          <div className="p-2 overflow-y-auto a-scroll flex-1">
            {loading ? (
              <div className="p-8 text-center text-[var(--a-text-muted)]">
                <Loader2 className="w-5 h-5 animate-spin inline" />
              </div>
            ) : filteredConvs.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--a-text-muted)] space-y-2">
                <p>لا توجد محادثات مطابقة.</p>
                <button
                  type="button"
                  onClick={() => setNewDispatchOpen(true)}
                  className="a-btn a-btn-sm"
                >
                  <Plus className="w-3.5 h-3.5" />
                  ابدأ بإرسال قالب معتمد
                </button>
              </div>
            ) : (
              filteredConvs.map((c) => {
                const selected = activeId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveId(c.id);
                      setFeedback(null);
                    }}
                    className={`w-full text-start p-3 rounded-lg mb-1 transition border ${
                      selected
                        ? 'bg-[var(--a-surface-2)] border-[var(--a-palm)]'
                        : 'border-transparent hover:bg-[var(--a-surface-2)]'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--a-text)]" dir="ltr">
                        {formatPhoneDisplay(c.customer_phone)}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {c.unread_count > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold bg-[var(--a-ember)] text-white">
                            {c.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs mt-1 truncate text-[var(--a-text-muted)]">
                      {c.last_message_preview ?? '—'}
                    </div>
                    <div className="flex items-center justify-between mt-1.5 text-[11px] text-[var(--a-text-muted)]">
                      <span>{STATUS_LABELS[c.status] ?? c.status}</span>
                      <span>
                        {c.last_message_at
                          ? new Date(c.last_message_at).toLocaleDateString('ar-SA', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : ''}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Active Conversation Thread + Template Composer */}
        <div className="a-card overflow-hidden flex flex-col min-h-[620px] max-h-[76vh]">
          {!activeConv ? (
            <div className="m-auto p-8 text-center max-w-md space-y-3">
              <div className="w-12 h-12 rounded-xl bg-[var(--a-surface-2)] border border-[var(--a-border)] mx-auto flex items-center justify-center text-[var(--a-palm)]">
                <MessageCircle className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-[var(--a-text)]">
                اختر محادثة أو أرسل قالب Meta معتمد مباشرة
              </h2>
              <p className="text-sm text-[var(--a-text-muted)] leading-relaxed">
                يمكنك اختيار أي محادثة من القائمة لعرض سجل الرسائل والرد بقالب Meta معتمد أو رد نصي ضمن نافذة 24 ساعة، أو بدء محادثة جديدة مع أي عميل.
              </p>
              <button
                type="button"
                onClick={() => setNewDispatchOpen(true)}
                className="a-btn"
              >
                <Plus className="w-4 h-4" />
                إرسال قالب لعميل جديد
              </button>
            </div>
          ) : (
            <>
              {/* Thread Top Bar */}
              <div className="px-4 py-3 border-b border-[var(--a-border)] bg-[var(--a-surface-2)] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--a-text)]" dir="ltr">
                        {formatPhoneDisplay(activeConv.customer_phone)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(activeConv.customer_phone)}
                        className="a-icon-btn w-7 h-7"
                        title="نسخ الرقم"
                        aria-label="نسخ الرقم"
                      >
                        {copiedPhone ? (
                          <Check className="w-3.5 h-3.5 text-[var(--a-palm)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                    <div className="text-[11px] text-[var(--a-text-muted)]">
                      {msgs.length} رسالة مسجلة في هذه المحادثة
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    value={activeConv.status}
                    onChange={(e) => handleStatusChange(e.target.value as ConvStatus)}
                    aria-label="حالة المحادثة"
                    className="a-input py-1.5 text-xs w-auto"
                  >
                    <option value="open">مفتوحة</option>
                    <option value="pending">قيد المتابعة</option>
                    <option value="resolved">مكتملة</option>
                    <option value="archived">مؤرشفة</option>
                  </select>
                </div>
              </div>

              {/* Message Timeline */}
              <div className="flex-1 overflow-y-auto a-scroll p-4 space-y-3 bg-[var(--a-ivory)]">
                {loadingMsgs ? (
                  <div className="p-8 text-center text-[var(--a-text-muted)]">
                    <Loader2 className="w-5 h-5 animate-spin inline" />
                  </div>
                ) : msgs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[var(--a-text-muted)]">
                    لا توجد رسائل في هذه المحادثة بعد. أرسل أول قالب معتمد من الأسفل.
                  </div>
                ) : (
                  msgs.map((m) => {
                    const outbound = m.direction === 'outbound';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${outbound ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 shadow-sm border ${
                            outbound
                              ? 'bg-[var(--a-palm)] text-[var(--a-on-palm)] border-[var(--a-palm)]'
                              : 'bg-[var(--a-surface)] text-[var(--a-text)] border-[var(--a-border)]'
                          }`}
                        >
                          {m.template_name && (
                            <div
                              className={`inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full mb-1.5 ${
                                outbound
                                  ? 'bg-white/15 text-white'
                                  : 'bg-[var(--a-surface-2)] text-[var(--a-text-muted)]'
                              }`}
                              dir="ltr"
                            >
                              <FileText className="w-2.5 h-2.5" />
                              {m.template_name}
                            </div>
                          )}

                          <div className="whitespace-pre-wrap text-sm leading-relaxed">
                            {m.body ?? (m.template_name ? `[قالب: ${m.template_name}]` : '—')}
                          </div>

                          {m.status === 'failed' && m.error && (
                            <div className="mt-2 text-[11px] rounded-md bg-black/20 px-2 py-1 text-amber-100">
                              سبب الفشل: {m.error}
                            </div>
                          )}

                          <div
                            className={`flex items-center justify-end gap-1.5 text-[10px] mt-1.5 ${
                              outbound ? 'opacity-80' : 'text-[var(--a-text-muted)]'
                            }`}
                          >
                            <span>{new Date(m.created_at).toLocaleString('ar-SA')}</span>
                            {outbound && (
                              <span
                                className="inline-flex items-center gap-0.5"
                                title={MSG_STATUS_LABELS[m.status]}
                              >
                                <DeliveryStatusIcon status={m.status} />
                                {MSG_STATUS_LABELS[m.status]}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={threadEndRef} />
              </div>

              {/* Meta Template & Session Reply Composer */}
              <WhatsAppTemplateComposer
                recipientPhone={activeConv.customer_phone}
                templates={allTemplates}
                sessionWindow={sessionWindow}
                metaConfigured={metaConfigured}
                sending={sending}
                feedback={feedback}
                onClearFeedback={() => setFeedback(null)}
                onCustomizeTemplate={(key) => {
                  setManagerFocusKey(key);
                  setManagerOpen(true);
                }}
                onSend={handleSend}
              />
            </>
          )}
        </div>
      </div>

      {/* Admin Template Sync & Variable Customization Modal */}
      <WhatsAppTemplateManagerModal
        open={managerOpen}
        onClose={() => setManagerOpen(false)}
        templates={allTemplates}
        customizations={overridesState.rows}
        initialTemplateKey={managerFocusKey}
        syncingTemplates={syncingTemplates}
        syncAvailable={syncAvailable}
        lastSyncedAt={effectiveLastSyncedAt}
        syncSummary={syncSummary}
        onSyncNow={() => checkMetaStatus(true, true)}
        overridesConfigured={overridesState.isConfigured}
        overridesLoading={overridesState.loading}
        overridesSaving={overridesState.saving}
        overridesError={overridesState.error}
        overridesConflict={overridesState.conflict}
        overridesVersion={overridesState.version}
        overridesUpdatedAt={overridesState.updatedAt}
        onReloadOverrides={() => {
          void overridesState.reload();
        }}
        onSaveCustomizations={overridesState.persist}
      />
    </div>
  );
}
