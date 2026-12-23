import { useEffect, useState } from 'react';
import { Copy, FileText, Loader2, Megaphone, Sparkles, Tag, Trash2, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { ASSISTANT_MODEL_OPTIONS, type AssistantModelId } from '@/lib/assistantClient';
import { INVENTORY } from '@/data/inventory';

type ToolId = 'product-copy' | 'wholesale-proposal' | 'campaign' | 'pricing-audit';

interface SavedRun {
  id: string;
  tool: ToolId;
  prompt: string;
  result: string;
  model: AssistantModelId;
  createdAt: string;
}

const STORAGE_KEY = 'palm-admin-ai-center-runs-v1';

const AI_TOOLS: Array<{
  id: ToolId;
  title: string;
  subtitle: string;
  icon: typeof Sparkles;
  placeholder: string;
  defaultInput: string;
  buildPrompt: (input: string) => string;
}> = [
  {
    id: 'product-copy',
    title: 'كاتب وصف المنتجات الفاخر',
    subtitle: 'صياغة وصف تسويقي ومواصفات مقنعة بالعربية والإنجليزية',
    icon: Tag,
    placeholder: 'اكتب اسم المنتج والمقاس أو الميزة الرئيسية...',
    defaultInput: 'فحم جوز الهند الطبيعي 100% — مكعبات 25مم للمقاهي والمنازل، رماد أقل من 2.3% ومدة اشتعال 90 دقيقة',
    buildPrompt: (input) =>
      `أنت خبير تسويق لعلامة "فحم النخلة" السعودية الفاخرة. اكتب وصف منتج متكامل واحترافي (عنوان جذاب، فقرة تعريفية، 5 نقاط بيعية، ومواصفات مختصرة) للمنتج التالي:\n${input}`,
  },
  {
    id: 'wholesale-proposal',
    title: 'صانع عروض أسعار الجملة (B2B)',
    subtitle: 'خطاب توريد رسمي للمطاعم والكافيهات والفنادق',
    icon: FileText,
    placeholder: 'اذكر اسم العميل أو النشاط والكمية الشهرية المتوقعة...',
    defaultInput: 'سلسلة مطاعم مشاوي في جدة تستهلك 1.5 طن شهرياً — نرغب بتقديم عرض توريد بعقد سنوي مع عينة مجانية',
    buildPrompt: (input) =>
      `اكتب خطاب عرض توريد جملة رسمي ومقنع باسم "شركة فحم النخلة التجارية" موجّه للعميل التالي، يتضمن القيمة المضافة، شرائح التوريد المقترحة، وضمان الجودة (بدون ذكر رقم هاتف أو بريد إلكتروني محدد):\n${input}`,
  },
  {
    id: 'campaign',
    title: 'حملات المواسم وواتساب',
    subtitle: 'نصوص إعلانية لرمضان والشتاء وعروض نهاية الأسبوع',
    icon: Megaphone,
    placeholder: 'حدد الموسم والمنتج المستهدف ونسبة الخصم...',
    defaultInput: 'عرض موسم الشتاء والرحلات: خصم 12% على باقة فحم الشواء 10 كجم + فحم البخور مع توصيل مجاني داخل جدة',
    buildPrompt: (input) =>
      `اقترح 3 صياغات تسويقية احترافية قصيرة (رسالة واتساب، منشور إنستغرام، وعنوان بنر للمتجر) لحملة فحم النخلة التالية:\n${input}`,
  },
  {
    id: 'pricing-audit',
    title: 'محلل التسعير وهامش الربح',
    subtitle: 'اقتراح شرائح خصم وباقات رفع متوسط السلة',
    icon: TrendingUp,
    placeholder: 'اذكر المنتج أو الفئة المستهدفة للتحليل...',
    defaultInput: 'نريد رفع متوسط قيمة الطلب في المتجر ونقطة البيع من 160 ر.س إلى 260 ر.س باستخدام باقات التوفير',
    buildPrompt: (input) =>
      `بصفتك مستشار تسعير لمتجر فحم النخلة، قدّم خطة عملية بـ 3 باقات تسعير واضحة بالأرقام لتحقيق الهدف التالي:\n${input}`,
  },
];

export default function AdminAiCenter() {
  const { adminToken, session } = useAuth();
  const [activeTool, setActiveTool] = useState<ToolId>('product-copy');
  const [model, setModel] = useState<AssistantModelId>('gemini-helium');
  const [input, setInput] = useState(AI_TOOLS[0].defaultInput);
  const [busy, setBusy] = useState(false);
  const [runs, setRuns] = useState<SavedRun[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as SavedRun[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      /* ignore */
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(runs.slice(0, 20)));
    } catch {
      /* ignore */
    }
  }, [runs]);

  const currentTool = AI_TOOLS.find((t) => t.id === activeTool) ?? AI_TOOLS[0];

  const selectTool = (id: ToolId) => {
    setActiveTool(id);
    const tool = AI_TOOLS.find((t) => t.id === id);
    if (tool) setInput(tool.defaultInput);
  };

  const generate = async () => {
    if (!input.trim() || busy) return;
    setBusy(true);
    const token = adminToken || session?.access_token || '';
    try {
      const resp = await fetch('/api/admin/copilot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          question: currentTool.buildPrompt(input.trim()),
          model,
          snapshot: {
            inventorySummary: INVENTORY.map((i) => ({
              product: i.label,
              inStockKg: i.inStockKg,
              basePricePerKg: i.tiers[0]?.pricePerKg ?? 0,
            })),
          },
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { answer?: string; error?: string };
      if (!resp.ok || !data.answer) {
        throw new Error(data.error || 'تعذر توليد المحتوى من Gemini حالياً');
      }
      const next: SavedRun = {
        id: `ai-${Date.now()}`,
        tool: activeTool,
        prompt: input.trim(),
        result: data.answer,
        model,
        createdAt: new Date().toISOString(),
      };
      setRuns((prev) => [next, ...prev].slice(0, 20));
      toast.success('تم التوليد بنجاح عبر Gemini');
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'حدث خطأ أثناء الاتصال بمركز الذكاء');
    } finally {
      setBusy(false);
    }
  };

  const copyResult = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('تم نسخ النص');
    } catch {
      toast.error('تعذر النسخ');
    }
  };

  return (
    <div className="space-y-6">
      <header className="a-page-header">
        <div>
          <p className="a-crumbs">النمو · مركز الذكاء</p>
          <h1>مركز الذكاء الاصطناعي</h1>
          <p>استوديو Gemini المتخصص لكتابة أوصاف المنتجات وعروض الجملة وحملات التسويق.</p>
        </div>
        <select
          className="a-input w-auto"
          value={model}
          onChange={(e) => setModel(e.target.value as AssistantModelId)}
          aria-label="اختيار نموذج الذكاء الاصطناعي"
        >
          {ASSISTANT_MODEL_OPTIONS.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.labelAr}
            </option>
          ))}
        </select>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {AI_TOOLS.map((tool) => {
          const active = activeTool === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => selectTool(tool.id)}
              className="a-card p-4 text-start transition-all space-y-2"
              style={{
                borderColor: active ? 'var(--a-palm)' : 'var(--a-border)',
                background: active ? 'var(--a-soft)' : 'var(--a-surface)',
              }}
            >
              <tool.icon
                className="w-5 h-5"
                style={{ color: active ? 'var(--a-palm)' : 'var(--a-text-muted)' }}
              />
              <div className="text-sm font-bold">{tool.title}</div>
              <div className="text-xs leading-relaxed" style={{ color: 'var(--a-text-muted)' }}>
                {tool.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      <div className="a-card p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold">{currentTool.title}</h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
              {currentTool.subtitle}
            </p>
          </div>
          <button
            type="button"
            disabled={busy || !input.trim()}
            onClick={() => void generate()}
            className="a-btn a-btn-palm"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {busy ? 'جاري التوليد...' : 'توليد المحتوى'}
          </button>
        </div>

        <textarea
          rows={3}
          className="a-input leading-relaxed"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={currentTool.placeholder}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">المخرجات المحفوظة ({runs.length})</h2>
          {runs.length > 0 && (
            <button
              type="button"
              className="a-btn a-btn-ghost a-btn-sm"
              onClick={() => setRuns([])}
            >
              <Trash2 className="w-3.5 h-3.5" /> مسح السجل
            </button>
          )}
        </div>

        {runs.length === 0 ? (
          <div className="a-card p-10 text-center text-sm" style={{ color: 'var(--a-text-muted)' }}>
            اختر إحدى الأدوات أعلاه واضغط «توليد المحتوى» لإنشاء مسودات جاهزة للاستخدام فوراً.
          </div>
        ) : (
          runs.map((run) => {
            const toolMeta = AI_TOOLS.find((t) => t.id === run.tool);
            return (
              <article key={run.id} className="a-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3" style={{ borderColor: 'var(--a-border)' }}>
                  <div>
                    <div className="text-sm font-bold">{toolMeta?.title ?? 'محتوى مولّد'}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--a-text-muted)' }}>
                      {run.prompt}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="a-btn a-btn-ghost a-btn-sm"
                    onClick={() => void copyResult(run.result)}
                  >
                    <Copy className="w-3.5 h-3.5" /> نسخ النتيجة
                  </button>
                </div>
                <div className="prose prose-sm max-w-none leading-relaxed text-sm">
                  <ReactMarkdown>{run.result}</ReactMarkdown>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
