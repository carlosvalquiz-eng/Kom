<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { useLayoutStore } from '../../stores/layout';
import { vDraggable } from 'vue-draggable-plus';
import GridButton from '../GridButton.vue';
import { Icon } from '@iconify/vue';

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      preview: {
        modelLabel: 'Hardware KOM',
        pageNumber: 'Página {number}',
        hint: 'Haz clic en una tecla para editarla o arrastra para reordenar',
      },
    },
    en: {
      preview: {
        modelLabel: 'KOM Hardware',
        pageNumber: 'Page {number}',
        hint: 'Click any key to edit or drag to reorder',
      },
    },
  },
});

const props = defineProps<{
  selectedButtonId: string | null;
  clientDeviceSize?: { width: number; height: number } | null;
  clientDeviceName?: string;
}>();

const emit = defineEmits<{
  (e: 'selectButton', id: string): void;
}>();

const layoutStore = useLayoutStore();

function onUpdate() {
  layoutStore.broadcastSync();
}
</script>

<template>
  <section
    class="flex-1 bg-[#0B0C0F]/60 border border-white/10 rounded-2xl p-6 relative flex flex-col items-center justify-center overflow-hidden"
  >
    <!-- Top Context -->
    <div
      class="absolute top-4 left-5 right-5 flex items-center justify-between text-[11px] font-medium text-zinc-400 select-none pointer-events-none"
    >
      <span class="inline-flex items-center gap-1.5">
        <Icon icon="lucide:monitor-smartphone" class="text-xs text-zinc-500" />
        <span>
          {{ t('preview.modelLabel') }}
          <template v-if="props.clientDeviceName"> · {{ props.clientDeviceName }}</template>
        </span>
      </span>
      <span class="text-zinc-500 font-mono text-[10px]">
        {{ layoutStore.layout.rows }} × {{ layoutStore.layout.cols }}
      </span>
    </div>

    <!-- Physical Matte-Black Stream Deck Chassis -->
    <div
      class="w-full max-w-xl bg-[#121316] border border-white/10 rounded-3xl p-5 shadow-[0_28px_70px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] flex flex-col gap-4"
    >
      <!-- Page Tabs -->
      <div
        v-if="layoutStore.layout.pages"
        class="flex items-center gap-1.5 border-b border-white/10 pb-3 px-1 overflow-x-auto no-scrollbar"
      >
        <button
          v-for="(page, idx) in layoutStore.layout.pages"
          :key="page.id"
          type="button"
          class="px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer shrink-0"
          :class="
            layoutStore.currentPageIndex === idx
              ? 'bg-white/12 text-white border border-white/15'
              : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5 border border-transparent'
          "
          @click="layoutStore.setPage(idx)"
        >
          {{ page.name || t('preview.pageNumber', { number: idx + 1 }) }}
        </button>
      </div>

      <!-- Square LCD Keys Grid -->
      <div
        :key="layoutStore.currentPage?.id"
        v-draggable="[
          layoutStore.currentButtons,
          {
            ghostClass: 'opacity-40',
            animation: 180,
            forceFallback: true,
            fallbackOnBody: true,
            delay: 100,
            delayOnTouchOnly: true,
            onUpdate: onUpdate,
          },
        ]"
        class="grid gap-3 w-full items-center justify-items-stretch"
        :style="{
          gridTemplateColumns: `repeat(${layoutStore.layout.cols}, minmax(0, 1fr))`,
        }"
      >
        <div
          v-for="btn in layoutStore.currentButtons"
          :key="btn.id"
          class="cursor-pointer transition-all duration-150 rounded-xl"
          :class="[
            btn.colSpan === 2 ? 'h-full' : 'aspect-square',
            props.selectedButtonId === btn.id
              ? 'ring-2 ring-white/85 ring-offset-2 ring-offset-[#121316]'
              : 'hover:ring-1 hover:ring-white/25',
          ]"
          :style="{
            gridColumn: btn.colSpan === 2 ? 'span 2 / span 2' : 'span 1 / span 1',
          }"
          @click="emit('selectButton', btn.id)"
        >
          <GridButton :button="btn" :is-preview="true" />
        </div>
      </div>
    </div>

    <!-- Bottom Hint -->
    <p class="mt-4 text-[11px] text-zinc-500 select-none">
      {{ t('preview.hint') }}
    </p>
  </section>
</template>
