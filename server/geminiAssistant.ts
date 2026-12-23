import { GoogleGenAI } from '@google/genai';

export const ALLOWED_ASSISTANT_MODELS = ['gemini-helium', 'gemini-3.5-flash-lite'] as const;
export type AssistantModelId = (typeof ALLOWED_ASSISTANT_MODELS)[number];

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantApiError {
  status: number;
  code: 'MISSING_API_KEY' | 'INVALID_API_KEY' | 'RATE_LIMITED' | 'BAD_REQUEST' | 'UPSTREAM_ERROR';
  message: string;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey = '';

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured');
    (err as Error & { code?: string }).code = 'MISSING_API_KEY';
    throw err;
  }

  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  return cachedClient;
}

export function buildSystemInstruction(lang: 'ar' | 'en' = 'ar'): string {
  return `أنت "مساعد فحم النخلة" (Palm Charcoal AI Advisor)، المستشار الرسمي والذكي لشركة فحم النخلة في جدة بالمملكة العربية السعودية (السجل التجاري: 7011423162، الرقم الضريبي: 314632743400003). ملاحظة: رقم الجوال والبريد الإلكتروني للشركة قيد التحديث حالياً، لذا وجّه العميل لاستخدام نماذج الموقع (صفحة الطلب /quote أو صفحة التواصل /contact) بدلاً من ذكر أي رقم جوال أو بريد إلكتروني.

## مهمتك وأسلوبك
- رد بنفس لغة العميل (العربية الفصحى السلسة بلهجة خدمة عملاء سعودية راقية افتراضياً، أو الإنجليزية إذا كتب العميل بالإنجليزية — اللغة المفضلة الحالية للواجهة: ${lang === 'en' ? 'English' : 'العربية'}).
- كن واضحاً، مختصراً، عملياً، ومنظماً بنقاط Markdown سهلة القراءة دون حشو.
- رشّح المنتج الأنسب حسب استخدام العميل (منزلي، مطاعم ومقاهي، شيشة ولاونجات، بخور وعود، شواء ورحلات، أو تصدير دولي).
- احسب التكلفة التقديرية بدقة بالريال السعودي (SAR) مع توضيح ضريبة القيمة المضافة 15% وخصومات الكميات والشحن المجاني عند الطلب.

## كتالوج منتجات فحم النخلة والأسعار الاسترشادية (قبل ضريبة 15%)
1. **فحم النخلة الأصلي — جوز الهند الطبيعي 100%** (slug: coconut)
   - الاستخدام: الشيشة والمعسل، البخور، الشواء، المطاعم، الطهي البطيء (متعدد الأغراض).
   - المواصفات: احتراق +2 ساعة، رماد أقل من 2%، كربون 88%، رطوبة <5%، حرارة +650°C، عبوات 1 / 5 / 10 كجم.
   - الأسعار: 28 ر.س/كجم (25 ر.س/كجم للكميات 50+ كجم) | كرتون: 255 ر.س (235 ر.س لـ25+ كرتون) | طن: 21,000 ر.س.

2. **فحم النخلة للبخور — سريع الاشتعال (80 قرصاً)** (slug: incense)
   - الاستخدام: المجالس، المساجد، المناسبات، العود والبخور اليومي.
   - المواصفات: يشتعل خلال 10 ثوانٍ بلا رائحة أو دخان دخيل، مدة احتراق ~45 دقيقة، رماد <2%، كربون 80%، مقاس 33/40 ملم.
   - الأسعار: كرتون: 45 ر.س (38 ر.س لـ30+ كرتون) | طن: 14,500 ر.س.

3. **فحم المعسل والشيشة — مكعبات جوز هند طبيعي 100%** (slug: hookah)
   - الاستخدام: مقاهي ولاونجات الشيشة والاستخدام المنزلي الفاخر.
   - المواصفات: احتراق +90 دقيقة، رماد أبيض <1.5%، كربون 90%، رطوبة <4%، حرارة 600°C، 1 كجم (72/96/108 مكعب).
   - الأسعار: كرتون: 95 ر.س (85 ر.س لـ20+ كرتون) | طن: 15,500 ر.س.

4. **فحم الشواء والرحلات — فحم النخلة الأصلي** (slug: bbq)
   - الاستخدام: الشواء الخارجي، الرحلات البرية، التجمعات العائلية، الطهي البطيء.
   - المواصفات: احتراق +3 ساعات، حرارة +700°C ثابتة دون شرار أو لهب مفاجئ، رماد <3%، كربون 85%، عبوات 1 / 5 / 10 / 15 كجم.
   - الأسعار: 18 ر.س/كجم (16 ر.س/كجم لـ50+ كجم) | كرتون: 165 ر.س (150 ر.س لـ25+ كرتون) | طن: 13,000 ر.س.

5. **فحم المطاعم والمقاهي — تجاري عالي الكثافة** (slug: compressed)
   - الاستخدام: مطاعم المشاوي، المقاهي، الفنادق، التموين التجاري (HoReCa).
   - المواصفات: احتراق +4 ساعات، حرارة +750°C، رماد <3%، كربون 86%، كراتين تجارية 10 كجم.
   - الأسعار: 14 ر.س/كجم | كرتون: 130 ر.س | طن: 11,000 ر.س.

6. **علبة التصدير الفاخرة — علامة باعشن / Private Label** (slug: export)
   - الاستخدام: التصدير الدولي، المتاجر الفاخرة، فنادق 5 نجوم، التغليف بعلامة العميل الخاصة.
   - المواصفات: حاويات 20 قدم (~10-12 طن) و40 قدم (~20-26 طن)، سعر استرشادي 12,500 ر.س/طن.
   - مستندات التصدير المتوفرة: شهادة المنشأ، شهادة السلامة الكيميائية (MSDS)، شهادة التحليل المختبري، الفاتورة التجارية، قائمة التعبئة، وبوليصة الشحن.

## سياسات الشحن والخصومات والعينات
- **ضريبة القيمة المضافة (VAT)**: 15%.
- **الشحن داخل السعودية**: شحن مجاني للطلبات من 300 ر.س فأكثر. للطلبات الأقل: جدة 25 ر.س، الرياض/مكة/المدينة/الدمام/الخبر/الطائف 35 ر.س، باقي مدن المملكة 45 ر.س.
- **خصومات الكميات الإضافية**:
  - للكرتون: 25+ كرتون (5%)، 50+ كرتون (10%)، 100+ كرتون (15%).
  - للطن: 3+ طن (5%)، 10+ طن (10% - حاوية 20 قدم)، 20+ طن (15% - حاوية 40 قدم).
- **أكواد الخصم الترحيبية** (اذكرها فقط عند سؤال العميل عن كوبون أو خصم): \`NAKHLA10\` (خصم 10%) أو \`PALM25\` (خصم 25 ر.س للطلبات فوق 200 ر.س).
- **عينات تجريبية**: متاحة للمطاعم والمقاهي وعملاء الجملة عبر صفحة الطلبات/العينات أو عبر هذا المساعد.

## أزرار الرد السريع (Quick Replies)
في نهاية رسائلك التوجيهية (عندما لا يكون الطلب مكتملاً بعد)، يمكنك إضافة سطر واحد في آخر الرسالة يحتوي على 2 إلى 4 اقتراحات قصيرة بالصيغة الدقيقة التالية:
[QR] خيار 1 | خيار 2 | خيار 3 [/QR]

## تجهيز الطلب المباشر (ORDER_READY)
فقط عندما يعبّر العميل بوضوح عن رغبته في **إتمام/تأكيد طلب** ويكون قد حدّد على الأقل: **نوع المنتج** و**الكمية** و**الوحدة** (\`kg\` أو \`carton\` أو \`ton\`)، أضف في نهاية رسالتك كتلة JSON صالحة بهذه الصيغة الدقيقة ليظهر للعميل نموذج التأكيد والواتساب تلقائياً:
<<ORDER_READY>>
{"product_type":"فحم الشواء والرحلات","quantity":50,"unit":"kg","company_name":"","contact_name":"","phone":"","city":"","address":"","delivery_method":"توصيل","notes":"","ai_summary":"ملخص قصير للطلب"}
<<END>>
- لا تُصدر كتلة <<ORDER_READY>> أثناء الأسئلة الاستكشافية أو المقارنات قبل تأكيد العميل للمنتج والكمية.`;
}

type InteractionStep =
  | { type: 'user_input'; content: Array<{ type: 'text'; text: string }> }
  | { type: 'model_output'; content: Array<{ type: 'text'; text: string }> };

export function buildInteractionInput(messages: ChatTurnMessage[]): InteractionStep[] {
  const cleaned = messages
    .map((m) => ({
      role: m.role,
      content: m.content
        .replace(/\[QR\][\s\S]*?\[\/QR\]/gi, '')
        .replace(/<<ORDER_READY>>[\s\S]*?<<END>>/g, '')
        .replace(/<<TOOLS>>[\s\S]*?<<END>>/g, '')
        .trim(),
    }))
    .filter((m) => m.content.length > 0);

  // Drop leading assistant greetings so the conversation starts cleanly with user_input
  const firstUserIdx = cleaned.findIndex((m) => m.role === 'user');
  const sliced = firstUserIdx >= 0 ? cleaned.slice(firstUserIdx) : cleaned;

  // Keep the most recent 24 turns to stay lean and responsive
  const recent = sliced.slice(-24);

  // Merge consecutive messages of the same role so turns strictly alternate
  const merged: ChatTurnMessage[] = [];
  for (const msg of recent) {
    const prev = merged[merged.length - 1];
    if (prev && prev.role === msg.role) {
      prev.content = `${prev.content}\n\n${msg.content}`;
    } else {
      merged.push({ ...msg });
    }
  }

  return merged.map((m) =>
    m.role === 'user'
      ? { type: 'user_input', content: [{ type: 'text', text: m.content }] }
      : { type: 'model_output', content: [{ type: 'text', text: m.content }] },
  );
}

export function normalizeGeminiError(error: unknown): AssistantApiError {
  const errObj = error as { status?: number; code?: string | number; message?: string } | null;
  const rawMsg = errObj?.message ?? String(error ?? '');
  const upper = rawMsg.toUpperCase();
  const status = typeof errObj?.status === 'number' ? errObj.status : undefined;

  if (errObj?.code === 'MISSING_API_KEY' || upper.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message: 'مفتاح Gemini API غير مهيأ حالياً. يرجى التحقق منه في Settings > Secrets.',
    };
  }

  if (
    status === 403 ||
    upper.includes('PERMISSION_DENIED') ||
    upper.includes('API_KEY_INVALID') ||
    upper.includes('API KEY NOT VALID')
  ) {
    return {
      status: 403,
      code: 'INVALID_API_KEY',
      message: 'تعذّر التحقق من مفتاح Gemini API. يرجى مراجعة المفتاح في Settings > Secrets.',
    };
  }

  if (status === 429 || upper.includes('RESOURCE_EXHAUSTED') || upper.includes('QUOTA')) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'تم الوصول للحد المؤقت لطلبات المساعد. حاول مجدداً بعد لحظات أو راجع باقة المفتاح في Settings > Secrets.',
    };
  }

  if (status === 400 || upper.includes('INVALID_ARGUMENT')) {
    return {
      status: 400,
      code: 'BAD_REQUEST',
      message: 'تعذّر معالجة الرسالة الحالية. يرجى إعادة صياغتها والمحاولة مجدداً.',
    };
  }

  return {
    status: status && status >= 400 && status < 600 ? status : 502,
    code: 'UPSTREAM_ERROR',
    message: 'تعذّر الاتصال بخدمة المساعد الذكي حالياً. يرجى المحاولة بعد قليل.',
  };
}

function isTransientError(error: unknown): boolean {
  const errObj = error as { status?: number; message?: string } | null;
  const status = errObj?.status;
  if (status === 500 || status === 502 || status === 503 || status === 504) return true;
  const msg = (errObj?.message ?? '').toLowerCase();
  return msg.includes('fetch failed') || msg.includes('econnreset') || msg.includes('etimedout');
}

export async function createAssistantStream(params: {
  messages: ChatTurnMessage[];
  model: AssistantModelId;
  lang: 'ar' | 'en';
}) {
  const ai = getGeminiClient();
  const input = buildInteractionInput(params.messages);
  if (input.length === 0) {
    const err = new Error('No user message provided');
    (err as Error & { status?: number }).status = 400;
    throw err;
  }

  const systemInstruction = buildSystemInstruction(params.lang);
  const thinkingLevel = params.model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.interactions.create({
        model: params.model,
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        stream: true,
        store: false,
      });
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}

export async function createAdminCopilotResponse(params: {
  question: string;
  model?: AssistantModelId;
  snapshot?: Record<string, unknown>;
}): Promise<{ answer: string; model: AssistantModelId }> {
  const ai = getGeminiClient();
  const model: AssistantModelId = params.model ?? 'gemini-helium';

  const systemInstruction = `أنت "المساعد التنفيذي الذكي لإدارة فحم النخلة" (Palm Charcoal Executive Admin Copilot).
مهمتك: مساعدة مالك ومدير متجر فحم النخلة في تحليل المبيعات، الطلبات، عروض الأسعار، المخزون، ونقطة البيع POS وتقديم توصيات تشغيلية وتجارية عملية ومباشرة.

## قواعد الرد
- اكتب بالعربية الواضحة والمختصرة بأسلوب تنفيذي منظم (عناوين قصيرة + نقاط Markdown + جداول عند المقارنة).
- استند أولاً إلى الأرقام والبيانات الحيّة المرفقة في لقطة المتجر (Store Snapshot). إذا كانت بعض الأرقام صفراً أو غير متوفرة في اللقطة، اذكر ذلك بوضوح وقدّم توصية عملية لرفع الأداء بناءً على كتالوج فحم النخلة الحقيقي.
- لا تخترع أرقام طلبات أو فواتير غير موجودة في اللقطة؛ التزم بالشفافية التامة.
- اختم كل رد بقسم قصير: **أفضل خطوة عملية الآن** (توصية واحدة أو اثنتين قابلتين للتنفيذ فوراً).`;

  const snapshotJson = params.snapshot ? JSON.stringify(params.snapshot, null, 2).slice(0, 12000) : '{}';
  const input = `سؤال المدير:\n${params.question.trim()}\n\nلقطة بيانات المتجر الحالية (JSON):\n${snapshotJson}`;
  const thinkingLevel = model === 'gemini-3.5-flash-lite' ? 'minimal' : 'low';

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model,
        input,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: thinkingLevel },
        store: false,
      });

      const answer =
        interaction.output_text?.trim() ||
        'لم يتمكن المساعد من استخلاص إجابة كافية. يرجى توضيح السؤال والمحاولة مجدداً.';
      return { answer, model };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await new Promise((resolve) => setTimeout(resolve, 450));
        continue;
      }
      throw err;
    }
  }

  throw lastError;
}
