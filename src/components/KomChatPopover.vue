<script setup lang="ts">
import { ref } from 'vue';
import { Icon } from '@iconify/vue';
import { useKomAgentStore } from '../stores/komAgent';
import KomMascot from './KomMascot.vue';

const kom = useKomAgentStore();
const promptText = ref('');

const sendPrompt = async () => {
  const q = promptText.value.trim();
  if (!q) return;
  promptText.value = '';
  await kom.ask(q);
};
</script>

<template>
  <transition name="fade">
    <div
      v-if="kom.isPopoverOpen"
      class="fixed z-[65] w-80 max-w-[calc(100vw-2rem)] bg-[#181A20]/95 backdrop-blur-xl border border-white/15 rounded-2xl p-4 shadow-2xl flex flex-col gap-3"
      style="top: 4.5rem; left: 1.25rem"
    >
      <!-- Header -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <KomMascot :state="kom.state" :size="30" />
          <div class="leading-tight">
            <h3 class="text-xs font-bold text-white">Agente KOM</h3>
            <span class="text-[10px] text-zinc-400">
              {{ kom.isBusy ? 'Pensando...' : kom.state === 'speaking' ? 'Hablando...' : 'Listo' }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-1">
          <!-- Stop / Mute Voice -->
          <button
            type="button"
            class="p-1.5 rounded-lg border transition-colors cursor-pointer"
            :class="
              kom.state === 'speaking'
                ? 'bg-sky-500/20 border-sky-400/40 text-sky-300'
                : kom.voiceEnabled
                  ? 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                  : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
            "
            :title="kom.state === 'speaking' ? 'Detener voz' : kom.voiceEnabled ? 'Silenciar voz' : 'Activar voz'"
            @click="kom.state === 'speaking' ? kom.stop() : kom.setVoice(!kom.voiceEnabled)"
          >
            <Icon
              :icon="
                kom.state === 'speaking'
                  ? 'lucide:square'
                  : kom.voiceEnabled
                    ? 'lucide:volume-2'
                    : 'lucide:volume-x'
              "
              class="text-xs"
            />
          </button>

          <button
            type="button"
            class="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
            title="Cerrar"
            @click="kom.isPopoverOpen = false"
          >
            <Icon icon="lucide:x" class="text-xs" />
          </button>
        </div>
      </div>

      <!-- Response Bubble -->
      <div
        class="p-3 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs leading-relaxed text-zinc-200 max-h-40 overflow-y-auto cyber-scroll"
      >
        {{ kom.lastReply }}
      </div>

      <!-- Quick Input -->
      <form class="flex items-center gap-1.5" @submit.prevent="sendPrompt">
        <input
          v-model="promptText"
          type="text"
          :disabled="kom.isBusy"
          placeholder="Pregúntale algo a KOM..."
          class="flex-1 px-3 py-2 rounded-xl bg-[#0B0C0F] border border-white/10 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/60 disabled:opacity-50"
        />
        <button
          type="submit"
          :disabled="kom.isBusy || !promptText.trim()"
          class="p-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white cursor-pointer transition-colors disabled:opacity-40"
          title="Enviar"
        >
          <Icon icon="lucide:send" class="text-xs" />
        </button>
      </form>
    </div>
  </transition>
</template>
