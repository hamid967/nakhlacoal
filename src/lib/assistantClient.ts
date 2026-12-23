export type AssistantModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';

export interface AssistantTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AssistantOrderPayload {
  product_type?: string;
  quantity?: number;
  unit?: string;
  company_name?: string;
  contact_name?: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  business_type?: string;
  commercial_register?: string;
  delivery_date?: string;
  delivery_method?: 'توصيل' | 'استلام من المستودع' | string;
  notes?: string;
  ai_summary?: string;
  [key: string]: unknown;
}

export interface StreamAssistantOptions {
  messages: AssistantTurnMessage[];
  model?: AssistantModelId;
  lang?: 'ar' | 'en';
  signal?: AbortSignal;
  onChunk: (accumulatedText: string) => void;
}

export const ASSISTANT_MODEL_OPTIONS: ReadonlyArray<{
  id: AssistantModelId;
  labelAr: string;
  labelEn: string;
  hintAr: string;
}> = [
  {
    id: 'gemini-helium',
    labelAr: 'متوازن',
    labelEn: 'Balanced',
    hintAr: 'مناسب للاستشارات والأسعار والطلبات',
  },
  {
    id: 'gemini-3.5-flash-lite',
    labelAr: 'سريع',
    labelEn: 'Fast',
    hintAr: 'ردود فورية للأسئلة السريعة',
  },
];

export function extractQuickReplies(text: string): { chips: string[]; clean: string } {
  const match = text.match(/\[QR\]([\s\S]*?)\[\/QR\]/i);
  if (!match) return { chips: [], clean: text };
  const chips = match[1]
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  return { chips, clean: text.replace(match[0], '').trim() };
}

export function extractOrder(text: string): { order: AssistantOrderPayload | null; clean: string } {
  const match = text.match(/<<ORDER_READY>>\s*([\s\S]*?)\s*<<END>>/);
  if (!match) return { order: null, clean: text };
  try {
    const order = JSON.parse(match[1]) as AssistantOrderPayload;
    return { order, clean: text.replace(match[0], '').trim() };
  } catch {
    return { order: null, clean: text };
  }
}

export async function streamAssistantChat({
  messages,
  model = 'gemini-helium',
  lang = 'ar',
  signal,
  onChunk,
}: StreamAssistantOptions): Promise<string> {
  const response = await fetch('/api/assistant/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      model,
      lang,
    }),
    signal,
  });

  if (!response.ok) {
    let serverMessage = 'تعذّر الاتصال بالمساعد الذكي حالياً.';
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) serverMessage = payload.error;
    } catch {
      if (response.status === 429) {
        serverMessage = 'تم تجاوز حد الطلبات مؤقتاً، يرجى المحاولة بعد قليل.';
      }
    }
    throw new Error(serverMessage);
  }

  if (!response.body) {
    throw new Error('استجابة فارغة من خادم المساعد.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let accumulated = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    accumulated += decoder.decode(value, { stream: true });
    onChunk(accumulated);
  }

  const flushed = decoder.decode();
  if (flushed) {
    accumulated += flushed;
    onChunk(accumulated);
  }

  return accumulated;
}
