const WAKE_WORD_STORAGE = 'kom:wake_word_enabled';
const WAKE_REGEX = /\b(kom|com|con|kong)\b[,\s:.!?]*(.*)/i;

export interface WakeWordCallbacks {
  onWakeOnly: () => void;
  onCommand: (phrase: string) => void;
  onListeningChange?: (active: boolean) => void;
}

export function isWakeWordSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
}

export function isWakeWordEnabled(): boolean {
  try {
    return localStorage.getItem(WAKE_WORD_STORAGE) === 'true';
  } catch {
    return false;
  }
}

export function setWakeWordEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(WAKE_WORD_STORAGE, String(enabled));
  } catch {
    // ignore
  }
}

export function playWakeChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // ignore audio block
  }
}

let recognition: any = null;
let shouldRun = false;
let awaitingCommandUntil = 0;
let lastHandledTranscript = '';
let lastHandledAt = 0;

export function startWakeWordListener(callbacks: WakeWordCallbacks): boolean {
  if (!isWakeWordSupported()) return false;
  stopWakeWordListener();

  const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  recognition = new SpeechRec();
  recognition.lang = 'es-PE';
  recognition.continuous = true;
  recognition.interimResults = true;
  shouldRun = true;

  recognition.onstart = () => {
    callbacks.onListeningChange?.(true);
  };

  recognition.onresult = (event: any) => {
    const lastIdx = event.results.length - 1;
    if (lastIdx < 0) return;
    const result = event.results[lastIdx];
    const transcript = String(result?.[0]?.transcript || '').trim();
    if (!transcript) return;

    const now = Date.now();
    const isFinal = Boolean(result.isFinal);

    // Prevent duplicate triggers for the same phrase within 2.5s
    if (transcript === lastHandledTranscript && now - lastHandledAt < 2500) {
      return;
    }

    // Case 1: User already said "KOM" and we are in the 6s follow-up window
    if (now < awaitingCommandUntil && isFinal) {
      awaitingCommandUntil = 0;
      lastHandledTranscript = transcript;
      lastHandledAt = now;
      callbacks.onCommand(transcript);
      return;
    }

    // Case 2: Wake word detected
    const match = transcript.match(WAKE_REGEX);
    if (match && isFinal) {
      const rest = (match[2] || '').trim();
      lastHandledTranscript = transcript;
      lastHandledAt = now;
      playWakeChime();

      if (rest.length >= 2) {
        awaitingCommandUntil = 0;
        callbacks.onCommand(rest);
      } else {
        awaitingCommandUntil = now + 6000;
        callbacks.onWakeOnly();
      }
    }
  };

  recognition.onerror = () => {
    // Auto-restart on transient no-speech / network errors
  };

  recognition.onend = () => {
    callbacks.onListeningChange?.(false);
    if (shouldRun) {
      window.setTimeout(() => {
        if (shouldRun && recognition) {
          try {
            recognition.start();
          } catch {
            // ignore
          }
        }
      }, 450);
    }
  };

  try {
    recognition.start();
    return true;
  } catch {
    shouldRun = false;
    return false;
  }
}

export function stopWakeWordListener(): void {
  shouldRun = false;
  awaitingCommandUntil = 0;
  if (recognition) {
    try {
      recognition.onend = null;
      recognition.stop();
    } catch {
      // ignore
    }
    recognition = null;
  }
}

export function triggerManualListen(callbacks: WakeWordCallbacks): boolean {
  playWakeChime();
  awaitingCommandUntil = Date.now() + 6500;
  if (!recognition) {
    return startWakeWordListener(callbacks);
  }
  return true;
}
