import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Headphones,
  MessageCircle,
  MessageSquare,
  Send,
  Ship,
  ShoppingBag,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { waLink } from '@/lib/brand';

type ChannelId = 'sales' | 'wholesale' | 'export' | 'support';

type ChatMessage = {
  id: string;
  sender: 'team' | 'customer';
  author: string;
  text: string;
  createdAt: string;
};

type ChannelMeta = {
  id: ChannelId;
  title: string;
  subtitle: string;
  icon: typeof MessageSquare;
  waTopic: string;
};

const CHANNELS: ChannelMeta[] = [
  {
    id: 'sales',
    title: 'المبيعات والطلبات',
    subtitle: 'استفسارات المنتجات، التوصيل، وتعديل الطلبات',
    icon: ShoppingBag,
    waTopic: 'استفسار لقسم المبيعات والطلبات في فحم النخلة',
  },
  {
    id: 'wholesale',
    title: 'توريد الجملة والمطاعم',
    subtitle: 'عقود التوريد الشهرية، العينات المجانية، وأسعار الكراتين',
    icon: Building2,
    waTopic: 'طلب توريد جملة للمطاعم والمقاهي من فحم النخلة',
  },
  {
    id: 'export',
    title: 'التصدير والشحن الدولي',
    subtitle: 'حاويات 20/40 قدم، العلامة الخاصة، وشهادات MSDS',
    icon: Ship,
    waTopic: 'استفسار لقسم التصدير والشحن الدولي في فحم النخلة',
  },
  {
    id: 'support',
    title: 'الدعم الفني والفواتير',
    subtitle: 'فواتير ZATCA، الحوالات البنكية، والاستبدال',
    icon: Headphones,
    waTopic: 'طلب دعم فني أو فاتورة ضريبية من فحم النخلة',
  },
];

function storageKey(userId?: string | null) {
  return `palm-portal-messages-v1:${userId || 'guest'}`;
}

function buildDefaultThreads(): Record<ChannelId, ChatMessage[]> {
  const now = Date.now();
  return {
    sales: [
      {
        id: 'm-sales-1',
        sender: 'team',
        author: 'فريق مبيعات فحم النخلة',
        text: 'مرحباً بك في بوابة عملاء فحم النخلة! يمكنك مراسلتنا هنا حول أي منتج أو طلب وسنرد عليك خلال دقائق.',
        createdAt: new Date(now - 1000 * 60 * 90).toISOString(),
      },
    ],
    wholesale: [
      {
        id: 'm-wholesale-1',
        sender: 'team',
        author: 'مدير حسابات المطاعم والمقاهي',
        text: 'أهلاً بك! نقدم عقود توريد أسبوعية وشهرية بأسعار جملة ثابتة مع توصيل منتظم. اكتب لنا استهلاكك الشهري وسنجهز لك أفضل عرض.',
        createdAt: new Date(now - 1000 * 60 * 180).toISOString(),
      },
    ],
    export: [
      {
        id: 'm-export-1',
        sender: 'team',
        author: 'قسم التصدير واللوجستيات',
        text: 'نوفر شحنات FOB و CIF مع جميع شهادات المنشأ والتحليل المخبري وMSDS. أخبرنا بوجهة الشحن والكمية المطلوبة.',
        createdAt: new Date(now - 1000 * 60 * 360).toISOString(),
      },
    ],
    support: [
      {
        id: 'm-support-1',
        sender: 'team',
        author: 'خدمة العملاء والمالية',
        text: 'لأي استفسار عن فاتورة ضريبية أو تأكيد حوالة بنكية، اكتب رقم الطلب هنا وسنتابعه فوراً.',
        createdAt: new Date(now - 1000 * 60 * 240).toISOString(),
      },
    ],
  };
}

export default function PortalMessages() {
  const { user } = useAuth();
  const [activeChannel, setActiveChannel] = useState<ChannelId>('sales');
  const [threads, setThreads] = useState<Record<ChannelId, ChatMessage[]>>(buildDefaultThreads);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey(user?.id));
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<ChannelId, ChatMessage[]>>;
        const defaults = buildDefaultThreads();
        setThreads({
          sales: parsed.sales?.length ? parsed.sales : defaults.sales,
          wholesale: parsed.wholesale?.length ? parsed.wholesale : defaults.wholesale,
          export: parsed.export?.length ? parsed.export : defaults.export,
          support: parsed.support?.length ? parsed.support : defaults.support,
        });
      }
    } catch {
      /* ignore */
    }
  }, [user?.id]);

  const activeMeta = useMemo(
    () => CHANNELS.find((c) => c.id === activeChannel) ?? CHANNELS[0],
    [activeChannel],
  );
  const messages = threads[activeChannel] ?? [];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;

    const msg: ChatMessage = {
      id: `msg-${Date.now().toString(36)}`,
      sender: 'customer',
      author: user?.email?.split('@')[0] || 'العميل',
      text,
      createdAt: new Date().toISOString(),
    };

    const reply: ChatMessage = {
      id: `ack-${(Date.now() + 1).toString(36)}`,
      sender: 'team',
      author: activeMeta.title,
      text: 'تم استلام رسالتك وتسجيلها في سجل حسابك. للرد الفوري المباشر يمكنك أيضاً تحويل المحادثة عبر واتساب بضغطة واحدة.',
      createdAt: new Date(Date.now() + 500).toISOString(),
    };

    const next: Record<ChannelId, ChatMessage[]> = {
      ...threads,
      [activeChannel]: [...messages, msg, reply],
    };

    setThreads(next);
    setDraft('');
    try {
      localStorage.setItem(storageKey(user?.id), JSON.stringify(next));
    } catch {
      /* ignore quota */
    }
    toast.success('تم إرسال رسالتك إلى فريق فحم النخلة');
  };

  const latestCustomerMsg = [...messages].reverse().find((m) => m.sender === 'customer');
  const waEscalationText = latestCustomerMsg
    ? `${activeMeta.waTopic}:\n${latestCustomerMsg.text}`
    : `${activeMeta.waTopic}`;

  return (
    <div className="space-y-6 a-fade-up">
      <div className="a-page-header">
        <div>
          <h1>الرسائل والتواصل المباشر</h1>
          <p>تواصل مع فرق المبيعات، الجملة، التصدير، والدعم الفني في محادثات منظمة ومرتبطة بحسابك.</p>
        </div>
        <a
          href={waLink(waEscalationText)}
          target="_blank"
          rel="noopener noreferrer"
          className="a-btn"
        >
          <MessageCircle className="w-4 h-4" />
          متابعة فورية عبر واتساب
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Channels list */}
        <aside className="lg:col-span-4 a-card p-3 space-y-1.5" aria-label="قنوات التواصل">
          {CHANNELS.map((ch) => {
            const Icon = ch.icon;
            const active = ch.id === activeChannel;
            const count = threads[ch.id]?.length ?? 0;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChannel(ch.id)}
                className="w-full text-start p-3 rounded-xl transition-all flex items-start gap-3"
                style={{
                  background: active ? 'var(--a-soft)' : 'transparent',
                  border: active ? '1px solid var(--a-palm)' : '1px solid transparent',
                }}
              >
                <div
                  className="w-9 h-9 rounded-lg grid place-items-center shrink-0"
                  style={{
                    background: active ? 'var(--a-palm)' : 'var(--a-surface-2)',
                    color: active ? '#fff' : 'var(--a-palm)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{ch.title}</span>
                    <span className="a-pill">{count}</span>
                  </div>
                  <p className="text-xs truncate mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                    {ch.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </aside>

        {/* Active thread */}
        <section className="lg:col-span-8 a-card flex flex-col min-h-[460px] max-h-[640px] overflow-hidden">
          <div
            className="p-4 border-b flex flex-wrap items-center justify-between gap-3"
            style={{ borderColor: 'var(--a-border)' }}
          >
            <div className="min-w-0">
              <h2 className="a-display text-base sm:text-lg truncate">{activeMeta.title}</h2>
              <p className="text-xs truncate" style={{ color: 'var(--a-text-muted)' }}>
                {activeMeta.subtitle}
              </p>
            </div>
            <a
              href={waLink(waEscalationText)}
              target="_blank"
              rel="noopener noreferrer"
              className="a-btn a-btn-ghost a-btn-sm shrink-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              تحويل لواتساب
            </a>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 a-scroll">
            {messages.map((m) => {
              const isCustomer = m.sender === 'customer';
              return (
                <div
                  key={m.id}
                  className={`flex flex-col max-w-[86%] ${isCustomer ? 'ms-auto items-end' : 'me-auto items-start'}`}
                >
                  <span className="text-[11px] mb-1 px-1" style={{ color: 'var(--a-text-muted)' }}>
                    {m.author}
                  </span>
                  <div
                    className="rounded-2xl px-4 py-2.5 text-sm leading-relaxed"
                    style={{
                      background: isCustomer ? 'var(--a-palm)' : 'var(--a-surface-2)',
                      color: isCustomer ? '#fff' : 'var(--a-text)',
                      border: isCustomer ? 'none' : '1px solid var(--a-border)',
                    }}
                  >
                    {m.text}
                  </div>
                  <span className="text-[10px] mt-1 px-1" style={{ color: 'var(--a-text-muted)' }}>
                    {new Date(m.createdAt).toLocaleTimeString('ar-SA', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSend}
            className="p-3 border-t flex items-center gap-2"
            style={{ borderColor: 'var(--a-border)' }}
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={`اكتب رسالتك إلى ${activeMeta.title}...`}
              className="a-input flex-1"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="a-btn shrink-0"
              aria-label="إرسال الرسالة"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">إرسال</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
