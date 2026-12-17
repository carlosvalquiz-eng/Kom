export type KomAiModel = 'llama-3.1-8b-instant' | 'llama-3.3-70b-versatile';

const API_KEY_STORAGE = 'kom:groq_api_key';
const MODEL_STORAGE = 'kom:groq_model';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

const KOM_SYSTEM_PROMPT =
  'Eres KOM, el asistente inteligente de un Stream Deck profesional. Responde siempre en español con una personalidad amigable, concisa y directa. Limita cada respuesta a un máximo de 2 o 3 frases cortas para que sea rápida de escuchar por voz.';

export function getGroqApiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function setGroqApiKey(key: string): void {
  try {
    localStorage.setItem(API_KEY_STORAGE, key.trim());
  } catch {
    // ignore storage errors
  }
}

export function getKomAiModel(): KomAiModel {
  try {
    const saved = localStorage.getItem(MODEL_STORAGE);
    if (saved === 'llama-3.3-70b-versatile') return saved;
  } catch {
    // ignore
  }
  return 'llama-3.1-8b-instant';
}

export function setKomAiModel(model: KomAiModel): void {
  try {
    localStorage.setItem(MODEL_STORAGE, model);
  } catch {
    // ignore
  }
}

export async function askKomAi(prompt: string): Promise<string> {
  const apiKey = getGroqApiKey();
  if (!apiKey) {
    throw new Error('Configura tu Groq API Key en Ajustes para usar a KOM.');
  }

  const response = await fetch(GROQ_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: getKomAiModel(),
      messages: [
        { role: 'system', content: KOM_SYSTEM_PROMPT },
        { role: 'user', content: prompt.trim() },
      ],
      temperature: 0.6,
      max_tokens: 180,
    }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Groq API Key inválida. Revísala en Ajustes.');
    }
    throw new Error(`Error de Groq (${response.status})`);
  }

  const data = await response.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) {
    throw new Error('KOM no recibió respuesta del servidor.');
  }
  return reply;
}
