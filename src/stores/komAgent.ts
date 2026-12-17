import { defineStore } from 'pinia';
import { ref } from 'vue';
import { askKomAi } from '../lib/komAi';
import {
  isVoiceEnabled,
  setVoiceEnabled as persistVoiceEnabled,
  speakText,
  stopSpeaking,
} from '../lib/komVoice';
import {
  isWakeWordEnabled,
  setWakeWordEnabled,
  startWakeWordListener,
  stopWakeWordListener,
  triggerManualListen,
} from '../lib/komWakeWord';
import { parseMediaCommand, executeMediaCommand } from '../lib/komMediaCommands';

export type KomMascotState =
  | 'idle'
  | 'happy'
  | 'love'
  | 'thinking'
  | 'speaking'
  | 'wink'
  | 'surprised'
  | 'sleepy'
  | 'music'
  | 'error';

const INACTIVITY_SLEEP_MS = 3 * 60 * 1000;

export const useKomAgentStore = defineStore('komAgent', () => {
  const state = ref<KomMascotState>('idle');
  const subtitleText = ref<string>('');
  const isBusy = ref(false);
  const voiceEnabled = ref(isVoiceEnabled());
  const wakeWordEnabled = ref(isWakeWordEnabled());
  const isListening = ref(false);

  let resetTimer: number | null = null;
  let sleepTimer: number | null = null;
  let subtitleTimer: number | null = null;

  const showSubtitle = (text: string, ms = 4000) => {
    subtitleText.value = text;
    if (subtitleTimer !== null) clearTimeout(subtitleTimer);
    subtitleTimer = window.setTimeout(() => {
      subtitleText.value = '';
      subtitleTimer = null;
    }, ms);
  };

  const scheduleSleep = () => {
    if (sleepTimer !== null) clearTimeout(sleepTimer);
    sleepTimer = window.setTimeout(() => {
      if (state.value === 'idle' && !isBusy.value) {
        state.value = 'sleepy';
      }
    }, INACTIVITY_SLEEP_MS);
  };

  const scheduleReset = (ms = 2400) => {
    if (resetTimer !== null) clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      if (state.value !== 'speaking' && !isBusy.value) {
        state.value = 'idle';
        scheduleSleep();
      }
      resetTimer = null;
    }, ms);
  };

  const setVoice = (enabled: boolean) => {
    voiceEnabled.value = enabled;
    persistVoiceEnabled(enabled);
    if (!enabled && state.value === 'speaking') {
      state.value = 'idle';
    }
  };

  const stop = () => {
    stopSpeaking();
    subtitleText.value = '';
    if (state.value === 'speaking') {
      state.value = 'idle';
      scheduleSleep();
    }
  };

  const say = (text: string, moodState: KomMascotState = 'happy') => {
    showSubtitle(text, 4800);
    scheduleSleep();
    if (!voiceEnabled.value) {
      state.value = moodState;
      scheduleReset(2600);
      return;
    }
    speakText(text, {
      onStart: () => {
        if (resetTimer !== null) clearTimeout(resetTimer);
        state.value = 'speaking';
      },
      onEnd: () => {
        state.value = moodState;
        scheduleReset(2600);
      },
      onError: () => {
        state.value = moodState;
        scheduleReset(2000);
      },
    });
  };

  const pulse = (nextState: KomMascotState, ms = 1600) => {
    if (state.value === 'speaking') return;
    state.value = nextState;
    scheduleReset(ms);
  };

  const ask = async (prompt: string) => {
    const clean = prompt.trim();
    if (!clean || isBusy.value) return;

    stopSpeaking();
    isBusy.value = true;
    state.value = 'thinking';
    showSubtitle('Pensando...', 8000);
    scheduleSleep();

    try {
      const mediaCmd = parseMediaCommand(clean);
      if (mediaCmd) {
        const replyText = await executeMediaCommand(mediaCmd);
        isBusy.value = false;
        say(replyText, 'music');
        return;
      }

      const { mood, text } = await askKomAi(clean);
      isBusy.value = false;
      say(text, mood);
    } catch (err: unknown) {
      isBusy.value = false;
      const msg = err instanceof Error ? err.message : 'No pude responder en este momento.';
      showSubtitle(msg, 3500);
      state.value = 'error';
      scheduleReset(3200);
    }
  };

  const wakeCallbacks = {
    onListeningChange: (active: boolean) => {
      isListening.value = active;
    },
    onWakeOnly: () => {
      state.value = 'surprised';
      showSubtitle('Escuchando...', 6500);
      window.setTimeout(() => {
        say('Aquí estoy, dime', 'happy');
      }, 300);
    },
    onCommand: (phrase: string) => {
      state.value = 'surprised';
      window.setTimeout(() => {
        void ask(phrase);
      }, 200);
    },
  };

  const initWakeWord = () => {
    if (!wakeWordEnabled.value) {
      stopWakeWordListener();
      isListening.value = false;
      return;
    }
    startWakeWordListener(wakeCallbacks);
  };

  const wakeAndListen = () => {
    state.value = 'surprised';
    showSubtitle('Escuchando...', 6500);
    const ok = triggerManualListen(wakeCallbacks);
    if (!ok) {
      showSubtitle('Micrófono no disponible en este navegador.', 3000);
      scheduleReset(1800);
    } else {
      scheduleReset(6500);
    }
  };

  const setWakeWord = (enabled: boolean) => {
    wakeWordEnabled.value = enabled;
    setWakeWordEnabled(enabled);
    initWakeWord();
  };

  if (wakeWordEnabled.value) {
    initWakeWord();
  }
  scheduleSleep();

  return {
    state,
    subtitleText,
    isBusy,
    voiceEnabled,
    wakeWordEnabled,
    isListening,
    setVoice,
    setWakeWord,
    wakeAndListen,
    stop,
    say,
    pulse,
    ask,
  };
});
