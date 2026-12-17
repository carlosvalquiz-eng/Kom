import { defineStore } from 'pinia';
import { ref } from 'vue';
import { askKomAi } from '../lib/komAi';
import {
  isVoiceEnabled,
  setVoiceEnabled as persistVoiceEnabled,
  speakText,
  stopSpeaking,
} from '../lib/komVoice';

export type KomMascotState = 'idle' | 'happy' | 'thinking' | 'speaking' | 'error';

export const useKomAgentStore = defineStore('komAgent', () => {
  const state = ref<KomMascotState>('idle');
  const lastReply = ref<string>('Hola, soy KOM. Pregúntame lo que necesites o toca una tecla.');
  const isPopoverOpen = ref(false);
  const isBusy = ref(false);
  const voiceEnabled = ref(isVoiceEnabled());

  let resetTimer: number | null = null;
  const scheduleReset = (ms = 2200) => {
    if (resetTimer !== null) clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      if (state.value !== 'speaking' && !isBusy.value) {
        state.value = 'idle';
      }
      resetTimer = null;
    }, ms);
  };

  const togglePopover = () => {
    isPopoverOpen.value = !isPopoverOpen.value;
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
    if (state.value === 'speaking') {
      state.value = 'idle';
    }
  };

  const say = (text: string, fallbackState: KomMascotState = 'happy') => {
    lastReply.value = text;
    if (!voiceEnabled.value) {
      state.value = fallbackState;
      scheduleReset(1800);
      return;
    }
    speakText(text, {
      onStart: () => {
        if (resetTimer !== null) clearTimeout(resetTimer);
        state.value = 'speaking';
      },
      onEnd: () => {
        state.value = fallbackState;
        scheduleReset(1200);
      },
      onError: () => {
        state.value = 'idle';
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

    try {
      const reply = await askKomAi(clean);
      isBusy.value = false;
      say(reply, 'happy');
    } catch (err: unknown) {
      isBusy.value = false;
      const msg = err instanceof Error ? err.message : 'No pude responder en este momento.';
      lastReply.value = msg;
      state.value = 'error';
      scheduleReset(3200);
    }
  };

  return {
    state,
    lastReply,
    isPopoverOpen,
    isBusy,
    voiceEnabled,
    togglePopover,
    setVoice,
    stop,
    say,
    pulse,
    ask,
  };
});
