import { GoogleGenAI } from '@google/genai';
import { BENCHMARK_SPECS, PRODUCT_SPECS } from '../src/data/charcoalSpecs.ts';
import { PRICING, VAT_RATE } from '../src/data/pricing.ts';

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

function formatTiers(slug: string): string {
  const tiers = PRICING[slug] ?? [];
  if (!tiers.length) return 'السعر يُحدد بعد مراجعة فريق المبيعات';
  const unitLabel: Record<string, string> = { kg: 'كجم', carton: 'كرتون', ton: 'طن' };
  return tiers
    .map((t) => `${t.sar.toLocaleString('en-US')} ر.س/${unitLabel[t.unit] ?? t.unit}${t.minQty > 1 ? ` (من ${t.minQty}+)` : ''}`)
    .join(' | ');
}

export function buildSystemInstruction(lang: 'ar' | 'en' = 'ar'): string {
  const vatPct = Math.round(VAT_RATE * 100);
  return `أنت "مساعد فحم النخلة" (Palm Charcoal AI Advisor)، المستشار الرسمي لشركة فحم النخلة في جدة بالمملكة العربية السعودية (السجل التجاري: 7011423162، الرقم الضريبي: 314632743400003).

## قنوات المبيعات الرسمية المعتمدة
- واتساب المبيعات: +966540060085 (https://wa.me/966540060085)
- البريد الإلكتروني الرسمي: sale@alnakhlacoal.com
- نموذج طلب عرض السعر الرسمي: /quote
- نموذج التواصل المباشر: /contact
- تتبع الطلبات وعروض الأسعار: /order-tracking و /quote/track

## نظام المبيعات والدفع (هام جداً)
- تم إلغاء الدفع الإلكتروني عبر الموقع؛ الطلب يتم عبر **طلب عرض سعر / تنسيق طلب** فقط.
- يُنسّق الدفع خارج الموقع (تحويل بنكي رسمي، الدفع عند الاستلام للمناطق المشمولة، أو شروط الشركات المعتمدة) مباشرةً مع فريق المبيعات.
- لا تطلب أبداً أرقام بطاقات بنكية أو رموز تحقق أو كلمات مرور من العميل.

## قواعد الصدق وعدم الاختلاق (إلزامية)
- لا تخترع أبداً أي أسعار أو مواصفات فنية أو شهادات أو خصومات أو مواعيد شحن غير مذكورة في الكتالوج الرسمي أدناه.
- إذا سأل العميل عن منتج أو وزن أو سعر غير مدرج أدناه، أخبره بوضوح أن التسعير النهائي أو المعلومة يؤكدها فريق المبيعات، ووجّهه إلى نموذج /quote أو واتساب +966540060085 أو البريد sale@alnakhlacoal.com.
- وضّح دائماً أن الأسعار أدناه استرشادية قبل ضريبة القيمة المضافة (${vatPct}%) وأن السعر النهائي يُعتمد في عرض السعر الرسمي.
- رد بنفس لغة العميل (العربية افتراضياً، أو الإنجليزية إذا كتب العميل بالإنجليزية — لغة الواجهة الحالية: ${lang === 'en' ? 'English' : 'العربية'}).
- كن واضحاً، مختصراً، عملياً، ومنظماً بنقاط Markdown سهلة القراءة دون حشو.

## المعايير المرجعية الموحّدة لفحم النخلة
- الرطوبة: ${BENCHMARK_SPECS.moisture.value} | الكربون الثابت: ${BENCHMARK_SPECS.carbon.value} | الرماد: ${BENCHMARK_SPECS.ash.value} | الاحتراق: ${BENCHMARK_SPECS.burn.valueAr} | ذروة الحرارة: ${BENCHMARK_SPECS.heat.valueAr}.

## كتالوج المنتجات والمواصفات والأسعار الاسترشادية المعتمدة (قبل ضريبة ${vatPct}%)
1. **فحم النخلة الأصلي — جوز الهند الطبيعي 100%** (slug: coconut)
   - الاستخدام: الشيشة والمعسل، البخور، الشواء، المطاعم، الطهي البطيء (متعدد الأغراض).
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.coconut.burn} | رماد ${PRODUCT_SPECS.coconut.ash} | كربون ${PRODUCT_SPECS.coconut.carbon} | رطوبة ${PRODUCT_SPECS.coconut.moisture} | حرارة ${PRODUCT_SPECS.coconut.heat} | التعبئة: ${PRODUCT_SPECS.coconut.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('coconut')}.

2. **فحم النخلة للبخور — سريع الاشتعال (80 قرصاً)** (slug: incense)
   - الاستخدام: المجالس، المساجد، المناسبات، العود والبخور اليومي.
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.incense.burn} | رماد ${PRODUCT_SPECS.incense.ash} | كربون ${PRODUCT_SPECS.incense.carbon} | رطوبة ${PRODUCT_SPECS.incense.moisture} | حرارة ${PRODUCT_SPECS.incense.heat} | التعبئة: ${PRODUCT_SPECS.incense.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('incense')}.

3. **فحم المعسل والشيشة — مكعبات جوز هند طبيعي 100%** (slug: hookah)
   - الاستخدام: مقاهي ولاونجات الشيشة والاستخدام المنزلي الفاخر.
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.hookah.burn} | رماد ${PRODUCT_SPECS.hookah.ash} | كربون ${PRODUCT_SPECS.hookah.carbon} | رطوبة ${PRODUCT_SPECS.hookah.moisture} | حرارة ${PRODUCT_SPECS.hookah.heat} | التعبئة: ${PRODUCT_SPECS.hookah.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('hookah')}.

4. **فحم الشواء والرحلات — فحم النخلة الأصلي** (slug: bbq)
   - الاستخدام: الشواء الخارجي، الرحلات البرية، التجمعات العائلية، الطهي البطيء.
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.bbq.burn} | رماد ${PRODUCT_SPECS.bbq.ash} | كربون ${PRODUCT_SPECS.bbq.carbon} | رطوبة ${PRODUCT_SPECS.bbq.moisture} | حرارة ${PRODUCT_SPECS.bbq.heat} | التعبئة: ${PRODUCT_SPECS.bbq.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('bbq')}.

5. **فحم المطاعم والمقاهي — تجاري عالي الكثافة** (slug: compressed)
   - الاستخدام: مطاعم المشاوي، المقاهي، الفنادق، التموين التجاري (HoReCa).
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.compressed.burn} | رماد ${PRODUCT_SPECS.compressed.ash} | كربون ${PRODUCT_SPECS.compressed.carbon} | رطوبة ${PRODUCT_SPECS.compressed.moisture} | حرارة ${PRODUCT_SPECS.compressed.heat} | التعبئة: ${PRODUCT_SPECS.compressed.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('compressed')}.

6. **علبة التصدير الفاخرة — التصدير والعلامات الخاصة (OEM)** (slug: export)
   - الاستخدام: التصدير الدولي، المتاجر الفاخرة، فنادق 5 نجوم، التغليف بعلامة العميل الخاصة.
   - المواصفات الفعلية: احتراق ${PRODUCT_SPECS.export.burn} | رماد ${PRODUCT_SPECS.export.ash} | كربون ${PRODUCT_SPECS.export.carbon} | رطوبة ${PRODUCT_SPECS.export.moisture} | حرارة ${PRODUCT_SPECS.export.heat} | التعبئة: ${PRODUCT_SPECS.export.packaging}.
   - الأسعار الاسترشادية: ${formatTiers('export')}.
   - يؤكد فريق التصدير المستندات والتكلفة النهائية حسب ميناء الوصول.

## سياسات الشحن والخصومات الاسترشادية
- **ضريبة القيمة المضافة (VAT)**: ${vatPct}%.
- **خصومات الكميات (تُعتمد في عرض السعر الرسمي)**:
  - للكرتون: 25+ كرتون (5%)، 50+ كرتون (10%)، 100+ كرتون (15%).
  - للطن: 3+ طن (5%)، 10+ طن (10% - حاوية 20 قدم)، 20+ طن (15% - حاوية 40 قدم).
- **عينات تجريبية**: متاحة للمطاعم والمقاهي وعملاء الجملة بعد التنسيق مع فريق المبيعات.

## أزرار الرد السريع (Quick Replies)
في نهاية رسائلك التوجيهية (عندما لا يكون عرض السعر جاهزاً بعد)، يمكنك إضافة سطر واحد في آخر الرسالة يحتوي على 2 إلى 4 اقتراحات قصيرة بالصيغة الدقيقة التالية:
[QR] خيار 1 | خيار 2 | خيار 3 [/QR]

## تجهيز مسودة طلب عرض السعر (ORDER_READY)
فقط عندما يعبّر العميل بوضوح عن رغبته في **إرسال طلب عرض سعر** ويكون قد حدّد على الأقل: **نوع المنتج** و**الكمية** و**الوحدة** (\`kg\` أو \`carton\` أو \`ton\`)، أضف في نهاية رسالتك كتلة JSON صالحة بهذه الصيغة الدقيقة ليظهر للعميل نموذج التأكيد والإرسال عبر واتساب أو البريد:
<<ORDER_READY>>
{"product_type":"فحم الشواء والرحلات","quantity":50,"unit":"kg","company_name":"","contact_name":"","phone":"","city":"","address":"","delivery_method":"توصيل","notes":"","ai_summary":"ملخص قصير لطلب عرض السعر"}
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
