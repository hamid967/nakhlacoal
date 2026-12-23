import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Plus,
  Send,
  Trash2,
  MessageSquarePlus,
  Loader2,
  Sparkles,
  CheckCircle2,
  MessageCircle,
  Square,
  Zap,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { BrandLogo } from '@/components/BrandLogo';
import { SEO } from '@/components/SEO';
import {
  ASSISTANT_MODEL_OPTIONS,
  AssistantModelId,
  AssistantOrderPayload,
  extractOrder,
  extractQuickReplies,
  streamAssistantChat,
} from '@/lib/assistantClient';

type Role = 'user' | 'assistant';
type Msg = { id: string; role: Role; content: string; orderLinks?: { waUrl: string; mailUrl: string; orderId?: string } };
type Thread = { id: string; title: string; messages: Msg[]; updatedAt: number };

const STORAGE_KEY = 'palm-assistant-threads-v2';
const WHATSAPP_NUMBER = '966540060085';
const ORDER_EMAIL = 'nakhlacoal@gmail.com';

const STARTER_PROMPTS = [
  'ما الفرق بين فحم جوز الهند وفحم الشواء من حيث مدة الاحتراق والسعر؟',
  'أريد تسعيرة 30 كرتون فحم مطاعم ومقاهي شاملة الشحن والضريبة',
  'أرغب بطلب فحم بخور سريع الاشتعال — 10 كراتين للرياض',
  'ما هي متطلبات ومستندات التصدير لحاوية 20 قدم؟',
];

function loadThreads(): Thread[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem('palm-assistant-threads-v1');
    return raw ? (JSON.parse(raw) as Thread[]) : [];
  } catch {
    return [];
  }
}

function saveThreads(t: Thread[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(t.slice(0, 20)));
  } catch {
    /* ignore storage quota */
  }
}

function makeId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function newThread(): Thread {
  return {
    id: makeId(),
    title: 'محادثة جديدة',
    updatedAt: Date.now(),
    messages: [
      {
        id: makeId(),
        role: 'assistant',
        content:
          'أهلاً بك في **مساعد فحم النخلة الذكي** 🌴\n\nيمكنني مساعدتك في اختيار نوع الفحم الأنسب لاستخدامك، حساب الأسعار وخصومات الجملة والتصدير، أو تجهيز طلبك مباشرة خطوة بخطوة.\n\n**كيف يمكنني مساعدتك اليوم؟**\n\n[QR] فحم شواء | فحم معسل وشيشة | فحم بخور | أسعار المطاعم والجملة | التصدير [/QR]',
      },
    ],
  };
}

function strVal(val: unknown): string {
  return typeof val === 'string' ? val.trim() : typeof val === 'number' ? String(val) : '';
}

function buildWhatsAppMsg(o: AssistantOrderPayload): string {
  return [
    '🌴 *طلب جديد — فحم النخلة*',
    '',
    `*المنتج:* ${strVal(o.product_type) || 'فحم النخلة'}`,
    `*الكمية:* ${strVal(o.quantity) || '1'} ${strVal(o.unit) || 'kg'}`,
    strVal(o.company_name) ? `*المنشأة:* ${strVal(o.company_name)}` : null,
    strVal(o.contact_name) ? `*المسؤول:* ${strVal(o.contact_name)}` : null,
    strVal(o.phone) ? `*الجوال:* ${strVal(o.phone)}` : null,
    strVal(o.email) ? `*البريد:* ${strVal(o.email)}` : null,
    strVal(o.city) ? `*المدينة:* ${strVal(o.city)}` : null,
    strVal(o.address) ? `*العنوان:* ${strVal(o.address)}` : null,
    strVal(o.business_type) ? `*النشاط:* ${strVal(o.business_type)}` : null,
    strVal(o.commercial_register) ? `*س.ت:* ${strVal(o.commercial_register)}` : null,
    strVal(o.delivery_date) ? `*التسليم:* ${strVal(o.delivery_date)}` : null,
    strVal(o.notes) ? `*ملاحظات:* ${strVal(o.notes)}` : null,
  ]
    .filter(Boolean)
    .join('\n');
}

function buildEmailBody(o: AssistantOrderPayload): string {
  return buildWhatsAppMsg(o).replace(/\*/g, '');
}

export default function Assistant() {
  const navigate = useNavigate();
  const { threadId } = useParams<{ threadId?: string }>();
  const [threads, setThreads] = useState<Thread[]>(() => loadThreads());
  const [input, setInput] = useState('');
  const [model, setModel] = useState<AssistantModelId>('gemini-helium');
  const [streaming, setStreaming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [threadsDrawerOpen, setThreadsDrawerOpen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);
  useEffect(() => {
    setThreadsDrawerOpen(false);
  }, [threadId]);
  useEffect(() => {
    if (!threadsDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setThreadsDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [threadsDrawerOpen]);

  useEffect(() => {
    let current = threads;
    if (current.length === 0) {
      const t = newThread();
      current = [t];
      setThreads(current);
      saveThreads(current);
      navigate(`/assistant/${t.id}`, { replace: true });
      return;
    }
    if (!threadId || !current.find((t) => t.id === threadId)) {
      navigate(`/assistant/${current[0].id}`, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId]);

  useEffect(() => {
    saveThreads(threads);
  }, [threads]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [threadId, threads]);

  useEffect(() => {
    textareaRef.current?.focus();
  }, [threadId]);

  const active = threads.find((t) => t.id === threadId) ?? threads[0];

  const updateActive = (updater: (t: Thread) => Thread) => {
    setThreads((prev) => prev.map((t) => (t.id === active?.id ? updater(t) : t)));
  };

  const handleCreate = () => {
    abortRef.current?.abort();
    const t = newThread();
    setThreads((prev) => [t, ...prev]);
    navigate(`/assistant/${t.id}`);
  };

  const handleDelete = (id: string) => {
    setThreads((prev) => {
      const filtered = prev.filter((t) => t.id !== id);
      if (filtered.length === 0) {
        const t = newThread();
        navigate(`/assistant/${t.id}`, { replace: true });
        return [t];
      }
      if (id === active?.id) navigate(`/assistant/${filtered[0].id}`, { replace: true });
      return filtered;
    });
  };

  const finalizeOrder = async (order: AssistantOrderPayload) => {
    setSubmitting(true);
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppMsg(order))}`;
    const mailUrl = `mailto:${ORDER_EMAIL}?subject=${encodeURIComponent(
      `طلب فحم جديد — ${strVal(order.company_name) || strVal(order.contact_name) || 'عميل فحم النخلة'}`,
    )}&body=${encodeURIComponent(buildEmailBody(order))}`;

    let savedOrderId: string | undefined;
    try {
      const { data, error } = await supabase.functions.invoke('submit-order', { body: order });
      if (!error && data?.ok && data?.id) {
        savedOrderId = String(data.id);
      }
    } catch {
      /* Continue with direct WhatsApp / Email handoff links */
    }

    toast.success(savedOrderId ? 'تم حفظ الطلب بنجاح ✅' : 'تم تجهيز ملخص طلبك للإرسال ✅');
    updateActive((t) => ({
      ...t,
      title: (strVal(order.company_name) || strVal(order.product_type) || t.title).slice(0, 32),
      messages: [
        ...t.messages,
        {
          id: makeId(),
          role: 'assistant',
          content: savedOrderId
            ? `✅ **تم تسجيل طلبك بنجاح!**\n\nرقم الطلب: \`${savedOrderId}\`\n\nيمكنك تأكيده فوراً مع فريق المبيعات عبر واتساب أو البريد من الأزرار أدناه 🌴`
            : '✅ **تم تجهيز تفاصيل طلبك بالكامل!**\n\nاضغط على زر واتساب أو البريد أدناه لإرسال الطلب مباشرة لفريق المبيعات 🌴',
          orderLinks: { waUrl, mailUrl, orderId: savedOrderId },
        },
      ],
      updatedAt: Date.now(),
    }));
    setSubmitting(false);
  };

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming || !active) return;
    setInput('');

    const userMsg: Msg = { id: makeId(), role: 'user', content: text };
    const assistantId = makeId();
    const isFirstUserMsg = active.messages.every((m) => m.role !== 'user');
    const historyForApi = [...active.messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    updateActive((t) => ({
      ...t,
      title: isFirstUserMsg ? text.slice(0, 34) : t.title,
      messages: [...t.messages, userMsg, { id: assistantId, role: 'assistant', content: '' }],
      updatedAt: Date.now(),
    }));

    setStreaming(true);
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const acc = await streamAssistantChat({
        messages: historyForApi,
        model,
        lang: 'ar',
        signal: controller.signal,
        onChunk: (partial) => {
          const { clean } = extractOrder(partial);
          setThreads((prev) =>
            prev.map((t) =>
              t.id === active.id
                ? {
                    ...t,
                    messages: t.messages.map((m) => (m.id === assistantId ? { ...m, content: clean } : m)),
                  }
                : t,
            ),
          );
        },
      });

      const { order, clean } = extractOrder(acc);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === active.id
            ? {
                ...t,
                messages: t.messages.map((m) => (m.id === assistantId ? { ...m, content: clean } : m)),
                updatedAt: Date.now(),
              }
            : t,
        ),
      );

      if (order) {
        await finalizeOrder(order);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'تعذّر الاتصال بالمساعد الذكي.';
      toast.error(msg);
      setThreads((prev) =>
        prev.map((t) =>
          t.id === active.id
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === assistantId ? { ...m, content: `⚠️ ${msg}` } : m,
                ),
              }
            : t,
        ),
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setStreaming(false);
      textareaRef.current?.focus();
    }
  };

  const sortedThreads = [...threads].sort((a, b) => b.updatedAt - a.updatedAt);

  const renderThreadsList = (isDrawer: boolean) => (
    <>
      <button
        type="button"
        onClick={() => {
          handleCreate();
          if (isDrawer) setThreadsDrawerOpen(false);
        }}
        className="w-full min-h-[44px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition font-medium text-sm"
      >
        <Plus className="w-4 h-4" /> محادثة جديدة
      </button>
      <div className="text-xs text-muted-foreground px-1">سجل المحادثات المحفوظة</div>
      <div className="flex-1 overflow-y-auto space-y-1 -mx-1 px-1 overscroll-contain">
        {sortedThreads.length === 0 && (
          <div className="text-center text-xs text-muted-foreground py-6">
            <MessageSquarePlus className="w-6 h-6 mx-auto mb-2 opacity-50" />
            لا توجد محادثات بعد
          </div>
        )}
        {sortedThreads.map((t) => (
          <div
            key={t.id}
            className={`group flex items-center gap-2 rounded-lg px-2.5 py-2.5 min-h-[44px] cursor-pointer transition text-sm ${
              t.id === active?.id ? 'bg-primary/10 text-foreground font-medium' : 'hover:bg-muted/60 text-foreground/80'
            }`}
            onClick={() => {
              navigate(`/assistant/${t.id}`);
              if (isDrawer) setThreadsDrawerOpen(false);
            }}
          >
            <MessageCircle className="w-4 h-4 shrink-0 opacity-60" />
            <span className="flex-1 truncate">{t.title}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(t.id);
              }}
              className="opacity-100 md:opacity-0 md:group-hover:opacity-100 transition text-muted-foreground hover:text-destructive p-1.5"
              aria-label="حذف المحادثة"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );

  return (
    <>
      <SEO title="مساعد فحم النخلة الذكي" description="مساعد ذكي للاستشارات والأسعار وتجهيز طلبات فحم النخلة خطوة بخطوة" path="/assistant" noindex />
      <div className="h-[calc(100dvh-var(--nav-h))] bg-background grid md:grid-cols-[240px_1fr] lg:grid-cols-[280px_1fr] overflow-hidden">
        {/* Desktop & iPad Threads sidebar */}
        <aside className="hidden md:flex border-e border-border bg-muted/30 p-3 lg:p-4 flex-col gap-3 min-h-0 overflow-hidden">
          {renderThreadsList(false)}
        </aside>

        {/* Mobile Threads slide-over drawer */}
        {threadsDrawerOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            <button
              type="button"
              aria-label="إغلاق قائمة المحادثات"
              onClick={() => setThreadsDrawerOpen(false)}
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <aside className="relative z-10 w-[84vw] max-w-[300px] h-dvh bg-background border-e border-border p-4 pb-safe flex flex-col gap-3 shadow-2xl">
              <div className="flex items-center justify-between pb-2 border-b border-border">
                <span className="font-semibold text-sm">سجل المحادثات</span>
                <button
                  type="button"
                  onClick={() => setThreadsDrawerOpen(false)}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-muted transition"
                  aria-label="إغلاق"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {renderThreadsList(true)}
            </aside>
          </div>
        )}

        {/* Chat panel */}
        <section className="flex flex-col h-full min-h-0 min-w-0">
          {/* Header */}
          <header className="border-b border-border px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 flex flex-wrap items-center gap-2 sm:gap-3 bg-background/95 backdrop-blur shrink-0">
            <button
              type="button"
              onClick={() => setThreadsDrawerOpen(true)}
              className="md:hidden w-10 h-10 rounded-xl border border-border flex items-center justify-center hover:bg-muted transition shrink-0"
              aria-label="سجل المحادثات"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-dark flex items-center justify-center shrink-0">
              <BrandLogo alt="" className="w-6 h-6 sm:w-7 sm:h-7 object-contain" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="font-semibold text-sm md:text-base flex items-center gap-1.5 truncate">
                مساعد فحم النخلة <Sparkles className="w-4 h-4 text-gold-hi shrink-0" />
              </h1>
              <p className="hidden sm:block text-xs text-muted-foreground truncate">
                استشارات المنتجات، حساب أسعار الجملة والتصدير، وتجهيز الطلبات مباشرة
              </p>
            </div>

            {/* Model Speed Switcher */}
            <div
              className="inline-flex items-center rounded-lg border border-border bg-muted/40 p-0.5 text-xs shrink-0"
              role="group"
              aria-label="وضع استجابة المساعد"
            >
              {ASSISTANT_MODEL_OPTIONS.map((opt) => {
                const isSelected = model === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setModel(opt.id)}
                    title={opt.hintAr}
                    className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 sm:py-1 rounded-md transition font-medium ${
                      isSelected
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {opt.id === 'gemini-3.5-flash-lite' ? (
                      <Zap className="w-3 h-3" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    {opt.labelAr}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain px-3 sm:px-4 md:px-6 py-4 space-y-4">
            {active?.messages.map((m, idx) => {
              const isLast = idx === active.messages.length - 1;
              const { chips, clean } =
                m.role === 'assistant' ? extractQuickReplies(m.content) : { chips: [], clean: m.content };
              const showChips = m.role === 'assistant' && isLast && !streaming && chips.length > 0;

              return (
                <div key={m.id} className={`flex gap-2.5 sm:gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  {m.role === 'assistant' && (
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-dark flex items-center justify-center shrink-0">
                      <BrandLogo alt="" className="w-5 h-5 sm:w-6 sm:h-6 object-contain" />
                    </div>
                  )}
                  <div className={`max-w-[88%] sm:max-w-[82%] min-w-0 ${m.role === 'user' ? 'order-1' : ''}`}>
                    {m.role === 'user' ? (
                      <div className="rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-4 py-2.5 text-sm whitespace-pre-wrap">
                        {m.content}
                      </div>
                    ) : (
                      <div className="prose prose-sm max-w-none text-foreground prose-headings:text-foreground prose-strong:text-foreground prose-table:text-xs prose-th:bg-muted/50 prose-td:border-border prose-th:border-border">
                        {clean ? (
                          <>
                            <ReactMarkdown>{clean}</ReactMarkdown>
                            {isLast && streaming && (
                              <span className="inline-block w-1.5 h-3.5 align-middle bg-gold/80 ms-1 animate-pulse" aria-hidden />
                            )}
                          </>
                        ) : (
                          <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                    )}

                    {m.orderLinks && (
                      <div className="flex flex-wrap gap-2 mt-3">
                        <a
                          href={m.orderLinks.waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          إرسال وتأكيد عبر واتساب
                          <ExternalLink className="w-3 h-3 opacity-75" />
                        </a>
                        <a
                          href={m.orderLinks.mailUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-background text-foreground text-xs font-medium hover:bg-muted transition"
                        >
                          إرسال بالبريد الإلكتروني
                        </a>
                      </div>
                    )}

                    {showChips && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {chips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() => send(chip)}
                            className="px-3 py-1 rounded-full text-xs bg-gold/10 hover:bg-gold/20 border border-gold/40 text-foreground transition"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {active && active.messages.length === 1 && !streaming && (
              <div className="grid sm:grid-cols-2 gap-2 pt-2 max-w-2xl">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => send(prompt)}
                    className="text-start rounded-xl border border-border bg-muted/30 hover:bg-muted/60 hover:border-gold/40 px-3.5 py-2.5 text-xs text-foreground/90 transition"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {submitting && (
              <div className="flex items-center gap-2 text-sm text-gold-ink">
                <CheckCircle2 className="w-4 h-4 animate-pulse" /> جارٍ حفظ الطلب وتجهيز روابط التأكيد...
              </div>
            )}
          </div>

          {/* Composer */}
          <div className="border-t border-border px-3 pt-2.5 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] bg-background shrink-0">
            <div className="flex items-end gap-2 max-w-3xl mx-auto">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={1}
                placeholder="اكتب سؤالك أو تفاصيل طلبك..."
                disabled={streaming || submitting}
                className="flex-1 resize-none rounded-xl border border-border bg-muted/30 px-3.5 sm:px-4 py-3 text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 max-h-36 min-h-[48px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (streaming) {
                    abortRef.current?.abort();
                    setStreaming(false);
                  } else {
                    void send();
                  }
                }}
                disabled={!streaming && (!input.trim() || submitting)}
                className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition ${
                  streaming ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground'
                }`}
                aria-label={streaming ? 'إيقاف الرد' : 'إرسال'}
              >
                {streaming ? <Square className="w-4 h-4" fill="currentColor" /> : <Send className="w-5 h-5 rtl:rotate-180" />}
              </button>
            </div>
            <p className="hidden sm:block text-[11px] text-muted-foreground text-center mt-2">
              يمكنك مقارنة الأنواع، حساب الأسعار والضريبة، أو إتمام طلبك وتأكيده عبر واتساب مباشرة
            </p>
          </div>
        </section>
      </div>
    </>
  );
}

