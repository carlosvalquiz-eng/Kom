const VOICE_ENABLED_KEY = 'kom:voice_enabled';
const VOICE_URI_KEY = 'kom:voice_uri';

export interface SpeakCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onError?: () => void;
}

export function isVoiceEnabled(): boolean {
  try {
    const val = localStorage.getItem(VOICE_ENABLED_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function setVoiceEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(VOICE_ENABLED_KEY, String(enabled));
  } catch {
    // ignore
  }
  if (!enabled) stopSpeaking();
}

export function getSelectedVoiceUri(): string {
  try {
    return localStorage.getItem(VOICE_URI_KEY) ?? '';
  } catch {
    return '';
  }
}

export function setSelectedVoiceUri(uri: string): void {
  try {
    localStorage.setItem(VOICE_URI_KEY, uri);
  } catch {
    // ignore
  }
}

export function getSpanishVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  const preferredLangs = ['es-ES', 'es-MX', 'es-PE', 'es-419'];
  const spanish = voices.filter((v) => v.lang.toLowerCase().startsWith('es'));
  return spanish.sort((a, b) => {
    const idxA = preferredLangs.indexOf(a.lang);
    const idxB = preferredLangs.indexOf(b.lang);
    return (idxA === -1 ? 99 : idxA) - (idxB === -1 ? 99 : idxB);
  });
}

export function stopSpeaking(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(text: string, callbacks?: SpeakCallbacks, force = false): void {
  if (!force && !isVoiceEnabled()) {
    callbacks?.onEnd?.();
    return;
  }
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    callbacks?.onEnd?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = getSpanishVoices();
    const selectedUri = getSelectedVoiceUri();
    const chosen = voices.find((v) => v.voiceURI === selectedUri) ?? voices[0];

    if (chosen) {
      utterance.voice = chosen;
      utterance.lang = chosen.lang;
    } else {
      utterance.lang = 'es-ES';
    }

    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onstart = () => callbacks?.onStart?.();
    utterance.onend = () => callbacks?.onEnd?.();
    utterance.onerror = () => callbacks?.onError?.();

    window.speechSynthesis.speak(utterance);
  } catch {
    callbacks?.onError?.();
  }
}
