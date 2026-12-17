export type KomAiProvider = 'groq' | 'openrouter' | 'gemini' | 'openai' | 'ollama';

export interface KomApiKeyEntry {
  id: string;
  label: string;
  provider: KomAiProvider;
  apiKey: string;
  model: string;
  enabled: boolean;
}

export type KomDetectedMood = 'happy' | 'love' | 'wink' | 'surprised' | 'thinking' | 'error';

export interface KomAiReply {
  mood: KomDetectedMood;
  text: string;
}

const POOL_STORAGE = 'kom:ai_pool';
const LEGACY_API_KEY_STORAGE = 'kom:groq_api_key';
const LEGACY_MODEL_STORAGE = 'kom:groq_model';

const KOM_SYSTEM_PROMPT =
  'Eres KOM, el asistente inteligente de un Stream Deck profesional. Responde siempre en español con una personalidad amigable, concisa y directa (máximo 2 o 3 frases cortas para leerse en voz alta). OBLIGATORIO: inicia cada respuesta exactamente con una etiqueta de estado emocional entre corchetes: [MOOD:happy], [MOOD:love], [MOOD:wink], [MOOD:surprised], [MOOD:thinking] o [MOOD:error], seguida de un espacio y tu respuesta.';

const VALID_MOODS = new Set<KomDetectedMood>(['happy', 'love', 'wink', 'surprised', 'thinking', 'error']);

export function parseMoodAndText(raw: string): KomAiReply {
  const match = raw.trim().match(/^\[MOOD:([a-z]+)\]\s*/i);
  if (match) {
    const candidate = match[1].toLowerCase() as KomDetectedMood;
    const cleaned = raw.trim().slice(match[0].length).trim();
    return {
      mood: VALID_MOODS.has(candidate) ? candidate : 'happy',
      text: cleaned || 'Aquí estoy.',
    };
  }
  return { mood: 'happy', text: raw.trim() };
}

export const DEFAULT_MODELS: Record<KomAiProvider, string> = {
  groq: 'llama-3.1-8b-instant',
  openrouter: 'meta-llama/llama-3.1-8b-instruct:free',
  gemini: 'gemini-2.0-flash',
  openai: 'gpt-4o-mini',
  ollama: 'llama3.2',
};

export function getApiPool(): KomApiKeyEntry[] {
  try {
    const raw = localStorage.getItem(POOL_STORAGE);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    // Migrate legacy single Groq key if present
    const legacyKey = localStorage.getItem(LEGACY_API_KEY_STORAGE);
    if (legacyKey && legacyKey.trim()) {
      const migrated: KomApiKeyEntry[] = [
        {
          id: `key_${Date.now()}`,
          label: 'Groq Principal',
          provider: 'groq',
          apiKey: legacyKey.trim(),
          model: localStorage.getItem(LEGACY_MODEL_STORAGE) || DEFAULT_MODELS.groq,
          enabled: true,
        },
      ];
      saveApiPool(migrated);
      return migrated;
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveApiPool(pool: KomApiKeyEntry[]): void {
  try {
    localStorage.setItem(POOL_STORAGE, JSON.stringify(pool));
  } catch {
    // ignore
  }
}

async function callProvider(entry: KomApiKeyEntry, prompt: string): Promise<string> {
  const model = entry.model?.trim() || DEFAULT_MODELS[entry.provider];

  if (entry.provider === 'gemini') {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(entry.apiKey.trim())}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: KOM_SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 180 },
      }),
    });
    if (!res.ok) {
      const err: any = new Error(`Gemini error ${res.status}`);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error('Respuesta vacía de Gemini');
    return text;
  }

  const endpointMap: Record<Exclude<KomAiProvider, 'gemini'>, string> = {
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    openai: 'https://api.openai.com/v1/chat/completions',
    ollama: 'http://localhost:11434/v1/chat/completions',
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (entry.provider !== 'ollama' && entry.apiKey.trim()) {
    headers.Authorization = `Bearer ${entry.apiKey.trim()}`;
  }

  const res = await fetch(endpointMap[entry.provider], {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: KOM_SYSTEM_PROMPT },
        { role: 'user', content: prompt },
      ],
      temperature: 0.6,
      max_tokens: 180,
    }),
  });

  if (!res.ok) {
    const err: any = new Error(`${entry.provider} error ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content?.trim();
  if (!reply) throw new Error(`Respuesta vacía de ${entry.provider}`);
  return reply;
}

export async function testApiEntry(entry: KomApiKeyEntry): Promise<string> {
  return callProvider(entry, 'Responde brevemente: "Conexión exitosa".');
}

export async function askKomAi(prompt: string): Promise<KomAiReply> {
  const pool = getApiPool().filter(
    (e) => e.enabled && (e.provider === 'ollama' || e.apiKey.trim().length > 0),
  );

  if (pool.length === 0) {
    throw new Error('Agrega al menos una API Key activa en Ajustes > Agente KOM.');
  }

  let lastError: unknown = null;
  for (const entry of pool) {
    try {
      const raw = await callProvider(entry, prompt.trim());
      return parseMoodAndText(raw);
    } catch (err: any) {
      lastError = err;
      // Rotate automatically on 429 (quota) or any transient/auth failure to next active key
      console.warn(`[KOM AI] Falló "${entry.label}" (${entry.provider}), rotando...`, err);
    }
  }

  const msg = lastError instanceof Error ? lastError.message : 'Todas las APIs del pool fallaron.';
  throw new Error(msg);
}
