import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Loader2, Sparkles, X, Maximize2, CheckCircle2, MessageCircle, FileText, User, Phone, MapPin, Truck, Warehouse, History, Plus, Square, Mic, MicOff, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { QuoteBuilder } from './QuoteBuilder';
import { quoteForItems, formatSAR } from '@/data/inventory';
import { useInventory } from '@/hooks/useInventory';
import {
  ASSISTANT_MODEL_OPTIONS,
  AssistantModelId,
  extractOrder,
  extractQuickReplies,
  streamAssistantChat,
} from '@/lib/assistantClient';



import type { ComponentPropsWithoutRef } from 'react';

const mdComponents = {
  a: ({ href, children }: ComponentPropsWithoutRef<'a'>) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-gold-ink underline decoration-gold/40 underline-offset-2 hover:decoration-gold transition font-medium break-all"
    >
      {children}
    </a>
  ),
};
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { BrandLogo } from '@/components/BrandLogo';
import { waLink } from '@/lib/brand';

type Msg = { id: string; role: 'user' | 'assistant'; content: string };

const STORAGE_KEY = 'palm-assistant-widget-v1';
const ORDER_STORAGE_KEY = 'palm-assistant-pending-order-v1';


const greet: Msg = {
  id: 'greet',
  role: 'assistant',
  content: 'أهلاً بك في **مساعد فحم النخلة** 🌴\n\nأنا هنا لأساعدك بتجهيز طلبك خطوة بخطوة وأرشّح لك المنتج الأنسب لاستخدامك. كيف تنوي استخدام الفحم؟\n\n[QR] شواء عائلي | مطعم/مقهى | شيشة/معسل | بخور | تصدير [/QR]',
};

const loadMsgs = (): Msg[] => {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [greet];
  } catch { return [greet]; }
};
type PendingOrder = Record<string, unknown> & {
  product_type?: string;
  quantity?: number | string;
  unit?: string;
  company_name?: string;
  contact_name?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  delivery_method?: string;
  notes?: string;
  ai_summary?: string;
};

type SpeechRecognitionResultEventLike = {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechRecognitionResultEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

type WindowWithSpeech = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const loadPendingOrder = (): PendingOrder | null => {
  try {
    const raw = sessionStorage.getItem(ORDER_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PendingOrder) : null;
  } catch { return null; }
};
const makeId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

type ToolActivity = { name: string; args: Record<string, unknown>; result: unknown };
function extractTools(text: string): { tools: ToolActivity[]; clean: string } {
  const m = text.match(/<<TOOLS>>([\s\S]*?)<<END>>\n?/);
  if (!m) return { tools: [], clean: text };
  try { return { tools: JSON.parse(m[1]) as ToolActivity[], clean: text.replace(m[0], '') }; }
  catch { return { tools: [], clean: text.replace(m[0], '') }; }
}
const TOOL_META: Record<string, { icon: string; label: string }> = {
  check_inventory: { icon: '📦', label: 'فحص المخزون' },
  track_order: { icon: '🚚', label: 'تتبع الطلب' },
  create_quote_link: { icon: '📄', label: 'إنشاء عرض سعر' },
  remember_preference: { icon: '🧠', label: 'حفظ تفضيل' },
  recall_preferences: { icon: '💾', label: 'استرجاع التفضيلات' },
};

const buildWa = (o: PendingOrder) => [
  '🌴 *طلب جديد — فحم النخلة*', '',
  `*المنتج:* ${o.product_type}`,
  `*الكمية:* ${o.quantity} ${o.unit}`,
  `*المنشأة:* ${o.company_name || '—'}`,
  `*المسؤول:* ${o.contact_name}`,
  `*الجوال:* ${o.phone}`,
  o.email && `*البريد:* ${o.email}`,
  o.city && `*المدينة:* ${o.city}`,
  o.address && `*العنوان:* ${o.address}`,
  o.delivery_method && `*طريقة الاستلام:* ${o.delivery_method}`,
  o.notes && `*ملاحظات:* ${o.notes}`,
].filter(Boolean).join('\n');

const PHONE_RE = /^(\+?966|0)?5\d{8}$/;

export function AssistantWidget({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Msg[]>(() => loadMsgs());
  const [input, setInput] = useState('');
  const [model, setModel] = useState<AssistantModelId>('gemini-helium');
  const [streaming, setStreaming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(() => loadPendingOrder());
  const [formData, setFormData] = useState({ contact_name: '', phone: '', address: '', delivery_method: 'توصيل' as 'توصيل' | 'استلام من المستودع' });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [reviewMode, setReviewMode] = useState(false);
  const [liveStatus, setLiveStatus] = useState('');
  const announce = (msg: string, type: 'success' | 'error' = 'success') => {
    setLiveStatus(''); // reset so SR re-announces identical messages
    setTimeout(() => setLiveStatus(msg), 50);
    toast[type](msg);
  };
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [threads, setThreads] = useState<Array<{ id: string; title: string | null; preview: string | null; updated_at: string }>>([]);
  const [threadsOpen, setThreadsOpen] = useState(false);
  const [threadsLoading, setThreadsLoading] = useState(false);
  const hydratedFromCloud = useRef(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const speechCtor = typeof window !== 'undefined'
    ? ((window as WindowWithSpeech).SpeechRecognition || (window as WindowWithSpeech).webkitSpeechRecognition)
    : undefined;
  const voiceSupported = !!speechCtor;

  const toggleVoice = () => {
    if (!speechCtor) { toast.error('المتصفح لا يدعم الإدخال الصوتي'); return; }
    if (listening) { recognitionRef.current?.stop(); return; }
    const rec = new speechCtor();
    rec.lang = 'ar-SA';
    rec.interimResults = true;
    rec.continuous = false;
    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finalText += t; else interim += t;
      }
      setInput((finalText + interim).trim());
    };
    rec.onerror = (e) => { setListening(false); if (e.error !== 'aborted' && e.error !== 'no-speech') toast.error('تعذّر الاستماع'); };
    rec.onend = () => { setListening(false); recognitionRef.current = null; inputRef.current?.focus(); };
    recognitionRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  };

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => { abortRef.current?.abort(); }, []);
  const { items: inventoryItems } = useInventory();


  // Track auth + hydrate pending order from cloud (cross-device) for signed-in users
  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => { if (active) setUserId(data.user?.id ?? null); });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUserId(session?.user?.id ?? null);
      if (!session?.user) { hydratedFromCloud.current = false; setConversationId(null); }
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!userId || hydratedFromCloud.current) return;
    (async () => {
      hydratedFromCloud.current = true;
      // 1) Latest pending order (unchanged behaviour)
      const { data: pending } = await supabase
        .from('pending_orders')
        .select('data, form')
        .eq('user_id', userId)
        .maybeSingle();
      if (pending?.data && Object.keys(pending.data as object).length) {
        setPendingOrder(pending.data as PendingOrder);
      }
      if (pending?.form && Object.keys(pending.form as object).length) {
        setFormData(f => ({ ...f, ...(pending.form as typeof f) }));
      }
      // 2) Latest chat conversation → restore messages across devices
      const { data: conv } = await supabase
        .from('chat_conversations')
        .select('id')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (conv?.id) {
        setConversationId(conv.id);
        const { data: rows } = await supabase
          .from('chat_messages')
          .select('id, role, content')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: true })
          .limit(100);
        if (rows && rows.length) {
          const restored: Msg[] = rows.map(r => ({
            id: r.id as string,
            role: (r.role as 'user' | 'assistant'),
            content: r.content as string,
          }));
          setMessages([greet, ...restored]);
        }
      }
    })();
  }, [userId]);

  // Load thread list for signed-in users (refreshed when panel opens or convId changes).
  const loadThreads = async () => {
    if (!userId) return;
    setThreadsLoading(true);
    const { data } = await supabase
      .from('chat_conversations')
      .select('id, title, last_message_preview, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(30);
    setThreads((data ?? []).map((r) => ({ id: r.id, title: r.title, preview: r.last_message_preview, updated_at: r.updated_at })));
    setThreadsLoading(false);
  };
  useEffect(() => { if (threadsOpen) loadThreads(); }, [threadsOpen, userId, conversationId]);

  const switchThread = async (id: string) => {
    setThreadsOpen(false);
    if (id === conversationId) return;
    setConversationId(id);
    const { data: rows } = await supabase
      .from('chat_messages')
      .select('id, role, content')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true })
      .limit(200);
    const restored: Msg[] = (rows ?? []).map((r) => ({
      id: r.id,
      role: r.role === 'user' ? 'user' : 'assistant',
      content: r.content,
    }));
    setMessages([greet, ...restored]);
    setPendingOrder(null);
    setTimeout(() => scrollRef.current?.scrollTo({ top: 9e9 }), 60);
  };

  const startNewThread = () => {
    setThreadsOpen(false);
    setConversationId(null);
    setMessages([greet]);
    setPendingOrder(null);
    setInput('');
    inputRef.current?.focus();
  };


  useEffect(() => { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); }, [messages]);

  // Persist pending order: cloud when signed-in, sessionStorage otherwise
  useEffect(() => {
    if (userId && hydratedFromCloud.current) {
      if (pendingOrder) {
        supabase.from('pending_orders').upsert({ user_id: userId, data: pendingOrder as unknown as import('@/integrations/supabase/types').Json, form: formData }).then(() => {});
      } else {
        supabase.from('pending_orders').delete().eq('user_id', userId).then(() => {});
      }
      sessionStorage.removeItem(ORDER_STORAGE_KEY);
    } else {
      if (pendingOrder) sessionStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(pendingOrder));
      else sessionStorage.removeItem(ORDER_STORAGE_KEY);
    }
  }, [pendingOrder, formData, userId]);
  useEffect(() => {
    if (open) {
      scrollRef.current?.scrollTo({ top: 9e9, behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open, messages]);

  const finalize = async (order: PendingOrder) => {
    setSubmitting(true);
    const waText = buildWa(order);
    const waUrl = waLink(waText);
    try {
      const { data, error } = await supabase.functions.invoke('submit-order', { body: order });
      if (error || !data?.ok) throw new Error(error?.message || data?.error || 'failed');
      announce('تم حفظ الطلب وتجهيز رابط واتساب ✅', 'success');
      setMessages(m => [
        ...m,
        {
          id: makeId(),
          role: 'assistant',
          content: `✅ **تم تسجيل طلبك بنجاح!**\n\nرقم الطلب: \`${data.id}\`\n\n[إرسال وتأكيد الطلب عبر واتساب](${waUrl}) 🌴`,
        },
      ]);
    } catch (e: unknown) {
      announce('تم تجهيز رسالتك على واتساب ✅', 'success');
      setMessages(m => [
        ...m,
        {
          id: makeId(),
          role: 'assistant',
          content: `✅ **تم تجهيز تفاصيل طلبك!**\n\n[اضغط هنا لإرسال الطلب عبر واتساب](${waUrl}) وسيتواصل معك فريقنا فوراً 🌴`,
        },
      ]);
      console.warn('[assistant] order persistence skipped:', e instanceof Error ? e.message : e);
    } finally {
      setSubmitting(false);
    }
  };

  const send = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || streaming) return;
    setInput('');
    const userMsg: Msg = { id: makeId(), role: 'user', content: text };
    const aId = makeId();
    const historyForApi = [...messages, userMsg].map(m => ({ role: m.role, content: m.content }));
    setMessages([...messages, userMsg, { id: aId, role: 'assistant' as const, content: '' }]);
    setStreaming(true);

    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const acc = await streamAssistantChat({
        messages: historyForApi,
        model,
        lang: 'ar',
        signal: ac.signal,
        onChunk: (partial) => {
          const { clean } = extractOrder(partial);
          setMessages(prev => prev.map(m => (m.id === aId ? { ...m, content: clean } : m)));
        },
      });

      const { order, clean } = extractOrder(acc);
      if (order) {
        setMessages(prev =>
          prev.map(m =>
            m.id === aId
              ? { ...m, content: clean + '\n\n📋 **يرجى تأكيد بياناتك في النموذج أدناه قبل إرسال الطلب.**' }
              : m,
          ),
        );
        setFormData({
          contact_name: String(order.contact_name || ''),
          phone: String(order.phone || ''),
          address: String(order.address || ''),
          delivery_method: order.delivery_method === 'استلام من المستودع' ? 'استلام من المستودع' : 'توصيل',
        });
        setFormErrors({});
        setPendingOrder(order);
      } else {
        setMessages(prev => prev.map(m => (m.id === aId ? { ...m, content: clean } : m)));
      }
    } catch (e: unknown) {
      if (e instanceof DOMException && e.name === 'AbortError') return;
      const msg = e instanceof Error ? e.message : 'تعذّر الاتصال بالمساعد الذكي.';
      announce(msg, 'error');
      setMessages(prev =>
        prev.map(m => (m.id === aId ? { ...m, content: `⚠️ ${msg}\n\n[تواصل عبر واتساب](${waHref})` } : m)),
      );
    } finally {
      if (abortRef.current === ac) abortRef.current = null;
      setStreaming(false);
      inputRef.current?.focus();
    }
  };

  const liveQuote = pendingOrder
    ? quoteForItems(inventoryItems, pendingOrder.product_type, Number(pendingOrder.quantity) || 0, pendingOrder.unit || 'kg')
    : null;


  const confirmOrder = () => {
    const errs: Record<string, string> = {};
    if (formData.contact_name.trim().length < 2) errs.contact_name = 'الاسم مطلوب';
    if (!PHONE_RE.test(formData.phone.trim())) errs.phone = 'رقم جوال سعودي غير صحيح (05xxxxxxxx)';
    if (formData.address.trim().length < 5) errs.address = 'العنوان مطلوب';
    if (!formData.delivery_method) errs.delivery_method = 'اختر طريقة الاستلام';
    setFormErrors(errs);
    if (Object.keys(errs).length || !pendingOrder) return;
    if (liveQuote && !liveQuote.ok) {
      announce(liveQuote.issues[0] || 'تعذّر تأكيد الكمية، يرجى المراجعة.', 'error');
      return;
    }
    setReviewMode(true);
  };

  const submitFinal = async () => {
    if (!pendingOrder) return;
    const merged = {
      ...pendingOrder,
      company_name: (pendingOrder.company_name && String(pendingOrder.company_name).trim().length >= 2)
        ? pendingOrder.company_name
        : (formData.contact_name.trim() || 'عميل فحم النخلة'),
      contact_name: formData.contact_name.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim(),
      delivery_method: formData.delivery_method,
      notes: [
        pendingOrder.notes,
        `طريقة الاستلام: ${formData.delivery_method}`,
        liveQuote?.ok ? `سعر لحظي: ${liveQuote.pricePerKg} ر.س/كجم · إجمالي ${liveQuote.total} ر.س شامل الضريبة · تجهيز ${liveQuote.leadDays} يوم` : null,
      ].filter(Boolean).join(' · '),
    };
    setPendingOrder(null);
    setReviewMode(false);
    await finalize(merged);
  };




  const lastAssistantMsg = [...messages].reverse().find(m => m.role === 'assistant' && m.content.trim() && m.id !== 'greet');
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user' && m.content.trim());
  const contextSummary = lastAssistantMsg
    ? `مرحباً فحم النخلة 👋\n\nأكمل معكم من مساعد فحم النخلة:\n${lastUserMsg ? `\n• استفساري: ${lastUserMsg.content.slice(0, 200)}\n` : ''}• آخر رد المساعد:\n"${lastAssistantMsg.content.replace(/[#*`_>]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim().slice(0, 400)}"\n\nأرجو المتابعة 🙏`
    : 'مرحباً فحم النخلة 👋، أرغب بطلب فحم.';
  const waHref = waLink(contextSummary);

  const lastAssistant = [...messages].reverse().find(m => m.role === 'assistant' && m.content.trim());
  const preview = lastAssistant?.content.replace(/[#*`_>-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90);

  return (
    <>
      {/* Last-message preview pill (shown when widget is closed) */}
      {!open && preview && preview !== greet.content.replace(/[#*`_>-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90) && (
        <div
          className="fixed bottom-[calc(136px+env(safe-area-inset-bottom,0px))] lg:bottom-24 end-3.5 sm:end-5 lg:end-6 z-40 max-w-[250px] sm:max-w-[280px] rounded-2xl rounded-br-sm glass-strip !border-gold/30 px-3 py-2 text-xs text-foreground animate-fade-in font-arabic"
          role="status"
          aria-label="آخر رسالة من المساعد"
        >
          <div className="flex items-center gap-1.5 mb-1 text-[10px] text-muted-foreground">
            <BrandLogo variant="badge" alt="" className="w-4 h-4" />
            مساعد فحم النخلة
          </div>
          <p className="line-clamp-2 leading-snug">{preview}{preview && preview.length >= 90 ? '…' : ''}</p>
        </div>
      )}

      {/* Mobile bottom-sheet dim backdrop */}
      {open && (
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق نافذة المساعد"
          className="sm:hidden fixed inset-0 z-[65] bg-obsidian/45 backdrop-blur-[1px]"
        />
      )}

    <div
      className={`fixed z-[70] flex flex-col overflow-hidden origin-bottom sm:origin-bottom-right transition-all duration-300 ease-out
        bottom-0 inset-x-0 h-[86dvh] max-h-[86dvh] rounded-t-3xl rounded-b-none
        sm:bottom-[calc(76px+env(safe-area-inset-bottom,0px))] lg:bottom-24 sm:end-5 lg:end-6 sm:inset-x-auto sm:w-[400px] md:w-[420px] sm:h-[72dvh] sm:max-h-[600px] sm:rounded-2xl
        glass-card !border-gold/30 ${
        open ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto' : 'opacity-0 sm:scale-90 translate-y-6 sm:translate-y-4 pointer-events-none'
      }`}
      role="dialog"
      aria-hidden={!open}
      aria-label="مساعد فحم النخلة"
    >
      {/* Mobile sheet handle */}
      <div
        className="sm:hidden flex justify-center pt-2 pb-1 shrink-0"
        style={{ background: 'hsl(var(--dark))' }}
        aria-hidden
      >
        <span className="w-10 h-1 rounded-full bg-cream/25" />
      </div>

      {/* Header — refined luxury */}
      <header
        className="relative flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-2.5 sm:py-3 border-b border-gold/25 text-cream overflow-hidden shrink-0"
        style={{
          background:
            'linear-gradient(135deg, hsl(var(--dark)) 0%, hsl(0 0% 8%) 55%, hsl(var(--dark)) 100%)',
        }}
      >
        <span className="absolute inset-0 bg-[radial-gradient(circle_at_10%_0%,hsl(var(--gold)/0.18),transparent_55%)] pointer-events-none" aria-hidden />
        <BrandLogo
          variant="badge"
          eager
          alt="شعار فحم النخلة"
          className="relative w-10 h-10 sm:w-10 sm:h-10 shrink-0"
        />
        <div className="relative flex-1 min-w-0">
          <p className="text-sm sm:text-[13px] font-bold flex items-center gap-1.5 font-arabic tracking-wide truncate">
            <span className="bg-gradient-to-l from-gold-hi via-cream to-gold-hi bg-clip-text text-transparent truncate">
              مساعد فحم النخلة
            </span>
            <Sparkles className="w-3.5 h-3.5 text-gold-hi shrink-0" />
          </p>
          <p className="text-[11px] sm:text-[10px] opacity-80 flex items-center gap-1.5 mt-0.5 font-arabic truncate">
            {streaming ? (
              <><Loader2 className="w-3 h-3 animate-spin text-gold-hi" /> يكتب الآن…</>
            ) : submitting ? (
              <><Loader2 className="w-3 h-3 animate-spin" /> جارٍ الإرسال…</>
            ) : (
              <>استشارات وتسعير فوري · ٢٤/٧</>
            )}
          </p>
        </div>
        <a
          href={waHref}
          target="_blank"
          rel="noreferrer noopener"
          className="relative p-2 sm:p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition text-whatsapp shrink-0"
          aria-label="واتساب مباشر"
          title="واتساب مباشر"
        >
          <MessageCircle className="w-5 h-5 sm:w-4 sm:h-4" />
        </a>
        {userId && (
          <button
            onClick={() => setThreadsOpen(v => !v)}
            className="relative p-2 sm:p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition shrink-0"
            aria-label="محادثاتي السابقة"
            aria-expanded={threadsOpen}
            title="محادثاتي السابقة"
          >
            <History className="w-5 h-5 sm:w-4 sm:h-4 text-cream" />
          </button>
        )}
        <button
          onClick={startNewThread}
          className="relative p-2 sm:p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition shrink-0 hidden sm:inline-flex"
          aria-label="محادثة جديدة"
          title="بدء محادثة جديدة"
        >
          <Plus className="w-4 h-4 text-gold-hi" />
        </button>
        <button
          onClick={() => { onClose(); navigate('/assistant'); }}
          className="relative p-2 sm:p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition shrink-0"
          aria-label="تكبير"
          title="فتح في الشاشة الكاملة"
        >
          <Maximize2 className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>
        <button onClick={onClose} className="relative p-2 sm:p-1.5 rounded-lg hover:bg-white/10 active:bg-white/15 transition shrink-0" aria-label="إغلاق" title="إغلاق">
          <X className="w-5 h-5 sm:w-4 sm:h-4" />
        </button>
      </header>

      {/* Polite live region for status/error announcements (parallel to toast) */}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {liveStatus}
      </div>

      {/* Threads panel (signed-in users) */}
      {threadsOpen && userId && (
        <div className="absolute inset-x-0 top-[57px] bottom-0 z-10 bg-background/98 backdrop-blur-sm border-t border-gold/25 flex flex-col font-arabic animate-in slide-in-from-top-2 duration-200">
          <div className="flex items-center justify-between px-3 py-2 border-b border-gold/20">
            <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-gold-ink" /> محادثاتي السابقة
            </p>
            <div className="flex items-center gap-1">
              <button onClick={startNewThread} className="text-[11px] px-2 py-1 rounded-md bg-gold text-dark font-semibold hover:bg-gold/90 inline-flex items-center gap-1">
                <Plus className="w-3 h-3" /> جديدة
              </button>
              <button onClick={() => setThreadsOpen(false)} className="p-1 rounded-md hover:bg-muted" aria-label="إغلاق القائمة">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {threadsLoading ? (
              <div className="flex items-center justify-center py-6 text-xs text-muted-foreground gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> جارٍ التحميل…
              </div>
            ) : threads.length === 0 ? (
              <p className="text-center text-xs text-muted-foreground py-6">لا توجد محادثات محفوظة بعد.</p>
            ) : threads.map(t => {
              const active = t.id === conversationId;
              return (
                <button
                  key={t.id}
                  onClick={() => switchThread(t.id)}
                  className={`w-full text-right px-2.5 py-2 rounded-lg border transition ${active ? 'border-gold bg-gold/10' : 'border-border/60 hover:border-gold/40 hover:bg-muted/50'}`}
                >
                  <p className="text-[12px] font-semibold text-foreground truncate">{t.title || 'محادثة'}</p>
                  {t.preview && <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">{t.preview}</p>}
                  <p className="text-[9px] text-muted-foreground/70 mt-0.5">{new Date(t.updated_at).toLocaleString('ar-SA', { dateStyle: 'short', timeStyle: 'short' })}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}


      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-muted/20">
        {messages.map((m, idx) => {
          const isLastAssistant = m.role === 'assistant' && idx === messages.length - 1;
          const { tools, clean: afterTools } = m.role === 'assistant' ? extractTools(m.content) : { tools: [], clean: m.content };
          const showTyping = isLastAssistant && streaming && !afterTools;
          const { chips, clean } = m.role === 'assistant' ? extractQuickReplies(afterTools) : { chips: [], clean: afterTools };

          const showChips = isLastAssistant && !streaming && chips.length > 0 && !pendingOrder;
          return (
          <div key={m.id} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            {m.role === 'assistant' && (
              <BrandLogo variant="badge" alt="" className="w-7 h-7 shrink-0" />
            )}
            <div className="max-w-[85%]">
              {m.role === 'assistant' && tools.length > 0 && (
                <div className="mb-1.5 space-y-1">
                  {tools.map((t, i) => {
                    const meta = TOOL_META[t.name] ?? { icon: '🛠️', label: t.name };
                    return (
                      <details key={i} className="rounded-lg border border-gold/30 bg-gold/5 text-[11px] font-arabic">
                        <summary className="cursor-pointer select-none px-2 py-1 flex items-center gap-1.5 hover:bg-gold/10 rounded-lg">
                          <span>{meta.icon}</span>
                          <span className="font-semibold text-foreground">{meta.label}</span>
                          <CheckCircle2 className="w-3 h-3 text-gold-ink ms-auto" />
                        </summary>
                        <pre className="px-2 pb-2 pt-1 text-[10px] leading-tight overflow-x-auto text-muted-foreground whitespace-pre-wrap break-all">
{JSON.stringify(t.result, null, 2).slice(0, 800)}
                        </pre>
                      </details>
                    );
                  })}
                </div>
              )}

              {m.role === 'user' ? (
                <div className="rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-3 py-2 text-sm whitespace-pre-wrap">
                  {m.content}
                </div>
              ) : showTyping ? (
                <div className="inline-flex items-center gap-1 rounded-2xl rounded-tl-sm bg-muted px-3 py-2.5" aria-label="يكتب">
                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-gold animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              ) : (
                <div className="prose prose-sm max-w-none text-foreground text-sm leading-relaxed prose-strong:text-foreground prose-p:my-1">
                  {clean && <ReactMarkdown components={mdComponents}>{clean}</ReactMarkdown>}
                  {isLastAssistant && streaming && clean && (
                    <span className="inline-block w-1.5 h-3.5 align-middle bg-gold/80 ms-0.5 animate-pulse" aria-hidden />
                  )}
                </div>
              )}
              {showChips && (
                <div className="flex flex-wrap gap-1.5 mt-2 font-arabic">
                  {chips.map((c) => (
                    <button
                      key={c}
                      onClick={() => void send(c)}
                      className="px-2.5 py-1 rounded-full text-[11px] bg-gold/10 hover:bg-gold/20 border border-gold/40 text-foreground transition"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        );})}
        {submitting && (
          <div className="flex items-center gap-2 text-xs text-gold-ink">
            <CheckCircle2 className="w-3.5 h-3.5 animate-pulse" /> جارٍ حفظ وإرسال الطلب...
          </div>
        )}
        {messages.length === 1 && !streaming && (
          <div className="flex flex-wrap gap-1.5 pt-1 font-arabic">
            <span className="w-full text-[10px] text-muted-foreground mb-0.5">طلب سريع — اختر المنتج:</span>
            {[
              { label: '🔥 فحم شواء', q: 'أريد طلب فحم شواء، الكمية المطلوبة 100 كجم' },
              { label: '🥥 جوز الهند', q: 'أريد طلب فحم جوز الهند الطبيعي للمعسل' },
              { label: '💨 شيشة', q: 'أريد طلب فحم شيشة جوز هند' },
              { label: '🪔 بخور', q: 'أريد طلب فحم بخور سريع الاشتعال' },
            ].map((c) => (
              <button
                key={c.label}
                onClick={() => void send(c.q)}
                className="px-3 py-1.5 rounded-full text-xs bg-gold/10 hover:bg-gold/20 border border-gold/40 text-foreground transition"
              >
                {c.label}
              </button>
            ))}
            <button
              onClick={() => setQuoteOpen(true)}
              className="px-3 py-1.5 rounded-full text-xs bg-gold text-dark hover:bg-gold/90 border border-gold font-semibold transition inline-flex items-center gap-1"
            >
              <FileText className="w-3 h-3" /> احسب عرض سعر فوري
            </button>
          </div>
        )}
      </div>
      <QuoteBuilder open={quoteOpen} onOpenChange={setQuoteOpen} />


      {/* Final review screen */}
      {pendingOrder && reviewMode && (
        <div className="border-t border-gold/30 bg-gradient-to-b from-gold/10 to-gold/5 p-3 space-y-3 font-arabic max-h-[55%] overflow-y-auto">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-gold-ink" /> مراجعة نهائية للطلب
            </p>
            <button onClick={() => setReviewMode(false)} className="text-[10px] text-muted-foreground hover:text-foreground underline">تعديل</button>
          </div>
          <dl className="rounded-xl border border-gold/30 bg-background/60 backdrop-blur p-2.5 text-[11px] space-y-1.5">
            <div className="flex justify-between gap-2 border-b border-gold/15 pb-1">
              <dt className="text-muted-foreground">المنتج</dt>
              <dd className="font-semibold text-foreground text-end">{pendingOrder.product_type}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-gold/15 pb-1">
              <dt className="text-muted-foreground">الكمية</dt>
              <dd className="font-semibold text-foreground">{pendingOrder.quantity} {pendingOrder.unit}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-gold/15 pb-1">
              <dt className="text-muted-foreground">الاسم</dt>
              <dd className="font-semibold text-foreground text-end">{formData.contact_name}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-gold/15 pb-1">
              <dt className="text-muted-foreground">الجوال</dt>
              <dd dir="ltr" className="font-semibold text-foreground">{formData.phone}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-gold/15 pb-1">
              <dt className="text-muted-foreground">العنوان</dt>
              <dd className="font-semibold text-foreground text-end max-w-[60%]">{formData.address}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-muted-foreground">طريقة الاستلام</dt>
              <dd className="font-semibold text-foreground">{formData.delivery_method}</dd>
            </div>
            {liveQuote?.ok && (
              <>
                <div className="flex justify-between gap-2 border-t border-gold/15 pt-1">
                  <dt className="text-muted-foreground">السعر / كجم</dt>
                  <dd className="font-semibold text-foreground">{formatSAR(liveQuote.pricePerKg)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">الإجمالي قبل الضريبة</dt>
                  <dd className="font-semibold text-foreground">{formatSAR(liveQuote.subtotal)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">ضريبة القيمة المضافة (15%)</dt>
                  <dd className="font-semibold text-foreground">{formatSAR(liveQuote.vat)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-gold/30 pt-1 text-[12px]">
                  <dt className="text-foreground font-bold">الإجمالي شامل الضريبة</dt>
                  <dd className="font-bold text-gold-ink">{formatSAR(liveQuote.total)}</dd>
                </div>
                <div className="flex justify-between gap-2 text-[10px]">
                  <dt className="text-muted-foreground">مدة التجهيز المتوقعة</dt>
                  <dd className="text-foreground">{liveQuote.leadDays} يوم عمل</dd>
                </div>
              </>
            )}
            {pendingOrder.ai_summary && (
              <div className="border-t border-gold/15 pt-1 text-[10px] italic text-muted-foreground">
                {pendingOrder.ai_summary}
              </div>
            )}
          </dl>
          <p className="text-[10px] text-muted-foreground text-center">سيتم إرسال الطلب للنظام مباشرة وفتح واتساب للتأكيد مع المبيعات.</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setReviewMode(false)}
              disabled={submitting}
              className="py-2 rounded-lg border border-border bg-background text-xs font-semibold hover:bg-muted transition"
            >
              تعديل البيانات
            </button>
            <button
              onClick={submitFinal}
              disabled={submitting}
              className="py-2 rounded-lg bg-gold text-white text-xs font-semibold hover:bg-gold disabled:opacity-50 transition flex items-center justify-center gap-1.5"
            >
              {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
              إرسال نهائي
            </button>
          </div>
        </div>
      )}

      {/* Order confirmation form */}
      {pendingOrder && !reviewMode && (
        <div className="border-t border-gold/30 bg-gold/5 p-3 sm:p-3 space-y-2.5 font-arabic max-h-[60%] sm:max-h-[55%] overflow-y-auto">
          <div className="flex items-center justify-between">
            <p className="text-sm sm:text-xs font-semibold text-foreground flex items-center gap-1.5">
              📋 تأكيد بيانات الطلب
            </p>
            <button onClick={() => setPendingOrder(null)} className="text-[11px] sm:text-[10px] text-muted-foreground hover:text-foreground py-1 px-2 -my-1 -mx-2">إلغاء</button>
          </div>
          {/* Progress stepper */}
          <ol className="flex items-center gap-1 text-[10px] sm:text-[9px] text-muted-foreground">
            {[
              { k: 'منتج', done: !!pendingOrder.product_type },
              { k: 'كمية', done: !!pendingOrder.quantity },
              { k: 'بيانات', done: formData.contact_name.length > 1 && PHONE_RE.test(formData.phone) },
              { k: 'عنوان', done: formData.address.length > 4 },
              { k: 'تأكيد', done: false },
            ].map((s, i, arr) => (
              <li key={s.k} className="flex items-center gap-1 flex-1 min-w-0">
                <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0 ${s.done ? 'bg-sand0 text-white' : 'bg-muted text-muted-foreground border border-border'}`}>{s.done ? '✓' : i + 1}</span>
                <span className={`truncate ${s.done ? 'text-foreground font-medium' : ''}`}>{s.k}</span>
                {i < arr.length - 1 && <span className={`flex-1 h-px ${s.done ? 'bg-sand0/50' : 'bg-border'}`} />}
              </li>
            ))}
          </ol>
          <p className="text-[11px] sm:text-[10px] text-muted-foreground border-t border-gold/15 pt-1.5 leading-relaxed">
            <span className="font-semibold text-foreground">{pendingOrder.product_type}</span> · {pendingOrder.quantity} {pendingOrder.unit}
            {pendingOrder.ai_summary && <span className="block mt-0.5 italic">{pendingOrder.ai_summary}</span>}
          </p>
          {liveQuote && (
            <div className={`rounded-lg border p-2 text-[11px] sm:text-[10.5px] space-y-1 ${liveQuote.ok ? 'border-sand0/40 bg-sand0/5' : 'border-destructive/50 bg-destructive/5'}`} aria-live="polite">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="font-semibold text-foreground flex items-center gap-1">
                  {liveQuote.ok ? '✅ متوفر' : '⚠️ تحقق الكمية'}
                </span>
                {liveQuote.item && (
                  <span className="text-muted-foreground text-[10px]">
                    المخزون: {liveQuote.item.inStockKg.toLocaleString('ar-SA')} كجم · تجهيز {liveQuote.leadDays} يوم
                  </span>
                )}
              </div>
              {liveQuote.ok && (
                <div className="flex items-center justify-between font-arabic flex-wrap gap-1">
                  <span className="text-muted-foreground">السعر اللحظي</span>
                  <span className="font-semibold text-foreground text-end">
                    {formatSAR(liveQuote.pricePerKg)} / كجم · إجمالي <span className="text-gold-ink">{formatSAR(liveQuote.total)}</span>
                    <span className="block text-[9px] text-muted-foreground text-end">شامل ضريبة القيمة المضافة</span>
                  </span>
                </div>
              )}
              {liveQuote.issues.map((i, idx) => (
                <p key={idx} className="text-destructive">• {i}</p>
              ))}
              {liveQuote.notes.map((n, idx) => (
                <p key={idx} className="text-[10px] text-gold-ink">💡 {n}</p>
              ))}
            </div>
          )}
          <div className="space-y-2.5">
            <div className="relative">
              <User className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-gold/70 pointer-events-none" aria-hidden />
              <input
                aria-label="الاسم الكامل"
                value={formData.contact_name}
                onChange={(e) => setFormData(f => ({ ...f, contact_name: e.target.value }))}
                placeholder="الاسم الكامل *"
                className={`w-full rounded-lg border bg-background ps-9 pe-3 py-2.5 text-[15px] sm:text-xs font-arabic transition focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold ${formErrors.contact_name ? 'border-destructive/60' : 'border-border'}`}
              />
              {formErrors.contact_name && <p className="text-[11px] sm:text-[10px] text-destructive mt-1 ps-1">{formErrors.contact_name}</p>}
            </div>
            <div className="relative">
              <Phone className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-gold/70 pointer-events-none" aria-hidden />
              <input
                aria-label="رقم الجوال"
                value={formData.phone}
                onChange={(e) => setFormData(f => ({ ...f, phone: e.target.value }))}
                placeholder="05xxxxxxxx *"
                dir="ltr"
                inputMode="tel"
                className={`w-full rounded-lg border bg-background ps-9 pe-3 py-2.5 text-[15px] sm:text-xs transition focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold text-right ${formErrors.phone ? 'border-destructive/60' : 'border-border'}`}
              />
              {formErrors.phone && <p className="text-[11px] sm:text-[10px] text-destructive mt-1 ps-1">{formErrors.phone}</p>}
            </div>
            <div className="relative">
              <MapPin className="absolute top-3 start-3 w-4 h-4 text-gold/70 pointer-events-none" aria-hidden />
              <textarea
                aria-label="العنوان"
                value={formData.address}
                onChange={(e) => setFormData(f => ({ ...f, address: e.target.value }))}
                placeholder="العنوان (المدينة، الحي، الشارع) *"
                rows={2}
                className={`w-full rounded-lg border bg-background ps-9 pe-3 py-2.5 text-[15px] sm:text-xs font-arabic transition focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold resize-none ${formErrors.address ? 'border-destructive/60' : 'border-border'}`}
              />
              {formErrors.address && <p className="text-[11px] sm:text-[10px] text-destructive mt-1 ps-1">{formErrors.address}</p>}
            </div>
            <div>
              <label className="text-[11px] sm:text-[10px] text-muted-foreground block mb-1.5 font-arabic font-semibold tracking-wide uppercase">طريقة الاستلام *</label>
              <div className="grid grid-cols-2 gap-2 sm:gap-1.5">
                {([
                  { key: 'توصيل', icon: Truck, label: 'توصيل للعنوان' },
                  { key: 'استلام من المستودع', icon: Warehouse, label: 'استلام من المستودع' },
                ] as const).map(({ key, icon: Icon, label }) => {
                  const active = formData.delivery_method === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFormData(f => ({ ...f, delivery_method: key }))}
                      className={`px-2 py-2.5 sm:py-2 rounded-lg text-[12px] sm:text-[11px] border transition flex items-center justify-center gap-1.5 font-arabic leading-tight ${
                        active
                          ? 'bg-gradient-to-b from-gold to-[hsl(var(--gold)/0.85)] text-dark border-gold font-bold shadow-glow-gold-sm'
                          : 'bg-background border-border text-foreground hover:border-gold/50 hover:bg-gold/5'
                      }`}
                    >
                      <Icon className="w-4 h-4 sm:w-3.5 sm:h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <button
            onClick={confirmOrder}
            disabled={submitting}
            className="w-full mt-2 py-3 sm:py-2.5 rounded-lg text-sm sm:text-xs font-bold font-arabic tracking-wide text-cream transition flex items-center justify-center gap-2 disabled:opacity-50 hover:shadow-glow-gold hover:-translate-y-px active:translate-y-0"
            style={{
              background:
                'linear-gradient(135deg, hsl(var(--dark)) 0%, hsl(0 0% 10%) 100%)',
              boxShadow: '0 4px 14px -4px hsl(var(--gold) / 0.4), inset 0 1px 0 hsl(var(--gold-hi) / 0.35)',
            }}
          >
            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-gold-hi" />}
            <span className="bg-gradient-to-l from-gold-hi to-cream bg-clip-text text-transparent">
              تأكيد وإرسال الطلب
            </span>
          </button>
        </div>
      )}


      {/* Composer */}
      <div className="border-t border-gold/20 px-2.5 pt-2 pb-[max(0.65rem,env(safe-area-inset-bottom,0px))] sm:p-2 glass-strip shrink-0">
        <div className="flex items-center justify-between gap-2 px-1 pb-1.5 text-[10px] font-arabic">
          <div className="inline-flex items-center rounded-md border border-border/70 bg-muted/40 p-0.5" role="group" aria-label="وضع استجابة المساعد">
            {ASSISTANT_MODEL_OPTIONS.map((opt) => {
              const activeMode = model === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setModel(opt.id)}
                  title={opt.hintAr}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition ${
                    activeMode ? 'bg-primary text-primary-foreground font-semibold' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {opt.id === 'gemini-3.5-flash-lite' ? <Zap className="w-2.5 h-2.5" /> : <Sparkles className="w-2.5 h-2.5" />}
                  {opt.labelAr}
                </button>
              );
            })}
          </div>
          {streaming && (
            <span className="flex items-center gap-1 text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin text-gold-ink" />
              يكتب الرد…
            </span>
          )}
        </div>
        <div className="flex items-end gap-1.5">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
            rows={1}
            placeholder={listening ? '🎙️ جارٍ الاستماع…' : 'اكتب رسالتك…'}
            disabled={streaming || submitting}
            className="flex-1 resize-none rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-[16px] sm:text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 max-h-28 min-h-[44px]"
          />
          {voiceSupported && (
            <button
              type="button"
              onClick={toggleVoice}
              disabled={streaming || submitting}
              className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center border transition disabled:opacity-50 ${listening ? 'bg-destructive text-destructive-foreground border-destructive animate-pulse' : 'bg-muted/40 border-border hover:bg-muted'}`}
              aria-label={listening ? 'إيقاف التسجيل' : 'إدخال صوتي'}
              title={listening ? 'إيقاف التسجيل' : 'إدخال صوتي'}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
          <button
            onClick={() => { if (streaming) { abortRef.current?.abort(); setStreaming(false); } else void send(); }}
            disabled={!streaming && (!input.trim() || submitting)}
            className={`shrink-0 w-10 h-10 rounded-lg flex items-center justify-center hover:opacity-90 disabled:opacity-50 transition ${streaming ? 'bg-destructive text-destructive-foreground' : 'bg-primary text-primary-foreground'}`}
            aria-label={streaming ? 'إيقاف' : 'إرسال'}
          >
            {streaming ? <Square className="w-4 h-4" fill="currentColor" /> : <Send className="w-4 h-4 rtl:rotate-180" />}
          </button>

        </div>

      </div>
    </div>
    </>
  );
}

