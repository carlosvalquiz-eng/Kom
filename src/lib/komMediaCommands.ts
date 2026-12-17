import { useLayoutStore } from '../stores/layout';

export type MediaPlatform = 'youtube' | 'spotify' | 'apple';

export interface ParsedMediaCommand {
  platform: MediaPlatform;
  query: string;
}

const MEDIA_INTENT_REGEX =
  /^(?:reproduce|pon|poner|toca|busca|buscar|escuchar|ponme)\s+(.+?)(?:\s+en\s+(youtube|spotify|apple\s*music))?[.!?]*$/i;

export function parseMediaCommand(phrase: string): ParsedMediaCommand | null {
  const clean = phrase.trim();
  const match = clean.match(MEDIA_INTENT_REGEX);
  if (!match) return null;

  const query = (match[1] || '').trim();
  if (!query) return null;

  const rawPlat = (match[2] || '').toLowerCase().replace(/\s+/g, '');
  let platform: MediaPlatform = 'youtube';
  if (rawPlat === 'spotify') platform = 'spotify';
  else if (rawPlat === 'applemusic') platform = 'apple';

  return { platform, query };
}

async function searchYouTubeVideoId(query: string, apiKey?: string): Promise<string | null> {
  // 1. Optional YouTube Data API v3
  if (apiKey && apiKey.trim()) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=1&q=${encodeURIComponent(query)}&key=${encodeURIComponent(apiKey.trim())}`,
      );
      const data = await res.json();
      const id = data?.items?.[0]?.id?.videoId;
      if (id) return id;
    } catch {
      // fall through to public Piped/Invidious fallback
    }
  }

  // 2. Public Piped / Invidious APIs (no API key required)
  const endpoints = [
    `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(query)}&filter=videos`,
    `https://api.piped.private.coffee/search?q=${encodeURIComponent(query)}&filter=videos`,
  ];
  for (const url of endpoints) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const firstUrl: string | undefined = data?.items?.[0]?.url;
      if (firstUrl) {
        const vMatch = firstUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
        if (vMatch) return vMatch[1];
      }
    } catch {
      // try next
    }
  }

  try {
    const res = await fetch(
      `https://inv.nadeko.net/api/v1/search?q=${encodeURIComponent(query)}&type=video`,
    );
    if (res.ok) {
      const data = await res.json();
      const id = data?.[0]?.videoId;
      if (id) return id;
    }
  } catch {
    // ignore
  }

  return null;
}

async function openUrlOnHost(url: string): Promise<void> {
  if (typeof window !== 'undefined' && (window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('open_external_link', { url });
      return;
    } catch {
      // fallback
    }
  }
  window.open(url, '_blank', 'noopener');
}

export async function executeMediaCommand(cmd: ParsedMediaCommand): Promise<string> {
  const layoutStore = useLayoutStore();
  const { platform, query } = cmd;

  if (platform === 'youtube') {
    const embedBtn = layoutStore.currentButtons.find(
      (b) => b.buttonKind === 'widget' && b.widgetType === 'embed',
    );
    const ytKey =
      layoutStore.currentButtons.find((b) => b.widgetConfig?.socialApiKey)?.widgetConfig
        ?.socialApiKey || localStorage.getItem('kom:youtube_api_key') || undefined;

    const videoId = await searchYouTubeVideoId(query, ytKey);

    if (embedBtn && videoId) {
      if (!embedBtn.widgetConfig) embedBtn.widgetConfig = {};
      embedBtn.widgetConfig.embedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&playsinline=1`;
      layoutStore.updateLayout({ ...layoutStore.layout });
      return `Listo, poniendo ${query} en YouTube`;
    }

    const targetUrl = videoId
      ? `https://www.youtube.com/watch?v=${videoId}`
      : `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    await openUrlOnHost(targetUrl);
    return `Listo, poniendo ${query} en YouTube`;
  }

  if (platform === 'spotify') {
    const isTauri = typeof window !== 'undefined' && Boolean((window as any).__TAURI_INTERNALS__);
    const targetUrl = isTauri
      ? `spotify:search:${encodeURIComponent(query)}`
      : `https://open.spotify.com/search/${encodeURIComponent(query)}`;
    await openUrlOnHost(targetUrl);
    return `Listo, poniendo ${query} en Spotify`;
  }

  // Apple Music
  await openUrlOnHost(`https://music.apple.com/search?term=${encodeURIComponent(query)}`);
  return `Listo, poniendo ${query} en Apple Music`;
}
