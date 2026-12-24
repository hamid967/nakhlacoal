import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { INVENTORY } from '@/data/inventory';
import { ASSISTANT_MODEL_OPTIONS, AssistantModelId } from '@/lib/assistantClient';
import { Sparkles, Send, Loader2, RefreshCw, Zap, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

type Turn = {
  id: string;
  question: string;
  answer?: string;
  error?: string;
  model?: AssistantModelId;
  createdAt: string;
};

type StoreSnapshot = {
  generatedAt: string;
  ordersCount: number;
  pendingOrdersCount: number;
  ordersRevenueSar: number;
  posSalesCount: number;
  posRevenueSar: number;
  quotesCount: number;
  inventorySummary: Array<{ product: string; inStockKg: number; minOrderKg: number; basePricePerKg: number }>;
  recentOrders: Array<{ id: string; status: string; totalSar: number; city?: string; createdAt?: string }>;
};

const SAMPLES = [
  'لخّص لي وضع المبيعات والمخزون اليوم وما أول إجراء تنصح به؟',
  'ما المنتجات التي تحتاج إعادة تموين أو عرض ترويجي سريع؟',
  'اقترح باقة جملة جذابة لمطاعم المشاوي بهامش ربح ممتاز',
  'كيف نرفع متوسط قيمة السلة ومبيعات نقطة البيع POS هذا الأسبوع؟',
];

function readLocalJson<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function Copilot() {
  const { adminToken, session } = useAuth();
  const [q, setQ] = useState('');
  const [model, setModel] = useState<AssistantModelId>('gemini-helium');
  const [busy, setBusy] = useState(false);
  const [loadingSnap, setLoadingSnap] = useState(true);
  const [snapshot, setSnapshot] = useState<StoreSnapshot | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);

  const loadSnapshot = async () => {
    setLoadingSnap(true);
    const localOrders = readLocalJson<{ id?: string; orderNumber?: string; total?: number; status?: string; city?: string; createdAt?: string }>('palm-recent-orders-v1');
    const posSales = readLocalJson<{ id?: string; total?: number; createdAt?: string }>('palm-pos-sales-v1');

    let ordersCount = localOrders.length;
    let pendingOrdersCount = localOrders.filter((o) => !o.status || o.status === 'pending' || o.status === 'new').length;
    let ordersRevenueSar = localOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    let quotesCount = 0;
    let recentOrders: StoreSnapshot['recentOrders'] = localOrders.slice(0, 8).map((o, i) => ({
      id: o.orderNumber || o.id || `ORD-${i + 1}`,
      status: o.status || 'new',
      totalSar: Number(o.total) || 0,
      city: o.city,
      createdAt: o.createdAt,
    }));

    try {
      const [{ data: dbOrders }, { count: dbQuotesCount }] = await Promise.all([
        supabase
          .from('orders')
          .select('id, status, total_sar, grand_total_sar, city, created_at')
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('quote_requests').select('id', { count: 'exact', head: true }),
      ]);

      if (typeof dbQuotesCount === 'number') quotesCount = dbQuotesCount;

      if (dbOrders && dbOrders.length > 0) {
        const rows = dbOrders;
        ordersCount = rows.length + localOrders.length;
        pendingOrdersCount += rows.filter((r) => ['pending', 'new'].includes(String(r.status || '').toLowerCase())).length;
        ordersRevenueSar += rows.reduce((s, r) => s + (Number(r.grand_total_sar ?? r.total_sar) || 0), 0);
        recentOrders = [
          ...rows.slice(0, 8).map((r) => ({
            id: String(r.id || ''),
            status: String(r.status || 'pending'),
            totalSar: Number(r.grand_total_sar ?? r.total_sar) || 0,
            city: r.city ? String(r.city) : undefined,
            createdAt: r.created_at ? String(r.created_at) : undefined,
          })),
          ...recentOrders,
        ].slice(0, 10);
      }
    } catch {
      /* Continue with local snapshot if Supabase tables aren't populated */
    }

    const posRevenueSar = posSales.reduce((s, p) => s + (Number(p.total) || 0), 0);

    setSnapshot({
      generatedAt: new Date().toISOString(),
      ordersCount,
      pendingOrdersCount,
      ordersRevenueSar: Math.round(ordersRevenueSar * 100) / 100,
      posSalesCount: posSales.length,
      posRevenueSar: Math.round(posRevenueSar * 100) / 100,
      quotesCount,
      inventorySummary: INVENTORY.map((i) => ({
        product: i.label,
        inStockKg: i.inStockKg,
        minOrderKg: i.minOrderKg,
        basePricePerKg: i.tiers[0]?.pricePerKg ?? 0,
      })),
      recentOrders,
    });
    setLoadingSnap(false);
  };

  useEffect(() => {
    void loadSnapshot();
  }, []);

  const ask = async (question: string) => {
    const cleanQ = question.trim();
    if (!cleanQ || busy) return;

    const token = adminToken || session?.access_token || '';
    const turnId = `turn-${Date.now()}`;
    setBusy(true);
    setQ('');
    setTurns((prev) => [
      { id: turnId, question: cleanQ, model, createdAt: new Date().toISOString() },
      ...prev,
    ]);

    try {
      const resp = await fetch('/api/admin/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: cleanQ,
          model,
          snapshot: snapshot ?? undefined,
        }),
      });

      const payload = (await resp.json().catch(() => ({}))) as { answer?: string; error?: string };
      if (!resp.ok || !payload.answer) {
        throw new Error(payload.error || 'تعذّر الحصول على تحليل المساعد الذكي حالياً.');
      }

      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, answer: payload.answer } : t)),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'تعذّر الاتصال بالمساعد الذكي للإدارة.';
      setTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, error: msg } : t)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 a-fade-up" dir="rtl">
      <div className="a-page-header">
        <div>
          <h1 className="flex items-center gap-2">
            <Sparkles className="w-6 h-6" style={{ color: 'var(--a-palm)' }} />
            المساعد الذكي للإدارة (Gemini)
          </h1>
          <p>تحليل فوري لمبيعات المتجر، نقطة البيع POS، والمخزون مع توصيات تشغيلية مخصصة بالعربية.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="a-segmented" role="group" aria-label="وضع الذكاء">
            {ASSISTANT_MODEL_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={model === opt.id}
                onClick={() => setModel(opt.id)}
                className="inline-flex items-center gap-1"
              >
                {opt.id === 'gemini-3.5-flash-lite' ? <Zap className="w-3 h-3" /> : <Sparkles className="w-3 h-3" />}
                {opt.labelAr}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadSnapshot()}
            disabled={loadingSnap}
            className="a-btn a-btn-ghost"
            style={{ border: '1px solid var(--a-border)' }}
          >
            <RefreshCw className={`w-4 h-4 ${loadingSnap ? 'animate-spin' : ''}`} />
            تحديث البيانات
          </button>
        </div>
      </div>

      {/* Live snapshot summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="a-metric">
          <div className="a-metric-label">الطلبات المرصودة</div>
          <div className="a-metric-value">{snapshot?.ordersCount ?? '—'}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
            معلّق: {snapshot?.pendingOrdersCount ?? 0}
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">إيرادات الطلبات</div>
          <div className="a-metric-value">
            {snapshot ? `${snapshot.ordersRevenueSar.toLocaleString('ar-SA')} ر.س` : '—'}
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">مبيعات نقطة البيع POS</div>
          <div className="a-metric-value">
            {snapshot ? `${snapshot.posRevenueSar.toLocaleString('ar-SA')} ر.س` : '—'}
          </div>
          <div className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
            {snapshot?.posSalesCount ?? 0} عملية بيع
          </div>
        </div>
        <div className="a-metric">
          <div className="a-metric-label">أصناف المخزون</div>
          <div className="a-metric-value">{snapshot?.inventorySummary.length ?? INVENTORY.length}</div>
          <div className="text-xs mt-1" style={{ color: 'var(--a-text-muted)' }}>
            عروض أسعار: {snapshot?.quotesCount ?? 0}
          </div>
        </div>
      </div>

      {/* Question Composer */}
      <div className="a-card p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="a-input flex-1"
            placeholder="اسأل عن المبيعات، المخزون، التسعير، أو خطط زيادة المبيعات…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void ask(q);
            }}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => void ask(q)}
            disabled={busy || !q.trim()}
            className="a-btn justify-center sm:w-auto disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4 rtl:rotate-180" />}
            تحليل الآن
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => void ask(s)}
              disabled={busy}
              className="a-btn a-btn-ghost a-btn-sm text-start"
              style={{ border: '1px solid var(--a-border)' }}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Analysis Turns */}
      <div className="space-y-4">
        {turns.length > 0 && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTurns([])}
              className="a-btn a-btn-ghost a-btn-sm"
            >
              <Trash2 className="w-3.5 h-3.5" />
              مسح السجل
            </button>
          </div>
        )}

        {turns.map((t) => (
          <article key={t.id} className="a-card p-5 space-y-3">
            <div className="flex items-start justify-between gap-2 border-b pb-2.5" style={{ borderColor: 'var(--a-border)' }}>
              <h2 className="font-semibold text-base">{t.question}</h2>
              <span className="text-[11px] shrink-0" style={{ color: 'var(--a-text-muted)' }}>
                {new Date(t.createdAt).toLocaleTimeString('ar-SA', { timeStyle: 'short' })}
              </span>
            </div>
            {!t.answer && !t.error && (
              <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--a-text-muted)' }}>
                <Loader2 className="w-4 h-4 animate-spin" />
                جارٍ تحليل بيانات المتجر عبر Gemini…
              </div>
            )}
            {t.error && (
              <div className="text-sm font-medium" style={{ color: 'var(--a-ember)' }}>
                {t.error}
              </div>
            )}
            {t.answer && (
              <div className="prose prose-sm max-w-none dark:prose-invert leading-relaxed">
                <ReactMarkdown>{t.answer}</ReactMarkdown>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
