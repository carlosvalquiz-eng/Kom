<script setup lang="ts">
import { computed } from 'vue';
import type { ButtonConfig } from '../types';
import { Icon } from '@iconify/vue';
import { hexToRgb } from '../lib/color';
import { useLayoutStore } from '../stores/layout';
import { useConnectionStore } from '../stores/connection';
import { createTapTracker } from '../lib/tapTracker';
import StudioIcon from './StudioIcon.vue';
import KomMascot, { type KomMascotState } from './KomMascot.vue';
import DeckWidgets from './DeckWidgets.vue';
import { useKomAgentStore } from '../stores/komAgent';

const layoutStore = useLayoutStore();
const connectionStore = useConnectionStore();
const komAgent = useKomAgentStore();

const props = defineProps<{
  button: ButtonConfig;
  selected?: boolean;
  compact?: boolean;
  isPreview?: boolean;
}>();

const emit = defineEmits<{
  press: [button: ButtonConfig];
}>();

const accentColor = computed(() => props.button.backgroundColor || '#3b82f6');
const isSolidStyle = computed(() => props.button.buttonStyle === 'solid');
const isStudioIcon = computed(() => props.button.icon?.startsWith('studio:'));
const showLabel = computed(() => props.button.showLabel === true && !!props.button.label);
const isMonitor = computed(() => props.button.buttonKind === 'monitor');
const isMascot = computed(() => props.button.buttonKind === 'mascot');
const isWidget = computed(() => props.button.buttonKind === 'widget');
const isSlotEmpty = computed(
  () =>
    (props.button.buttonKind ?? 'action') === 'action' &&
    !props.button.icon &&
    !props.button.label,
);
const isFullBleedWidget = computed(
  () =>
    isWidget.value &&
    (props.button.widgetType === 'photo' ||
      props.button.widgetType === 'embed' ||
      props.button.widgetType === 'weather' ||
      props.button.widgetType === 'clock_weather' ||
      props.button.widgetType === 'calendar' ||
      props.button.widgetType === 'gmail' ||
      props.button.widgetType === 'notes'),
);

const accentRgba = (alpha: number) => {
  const rgb = hexToRgb(accentColor.value);
  if (!rgb) return `rgba(59, 130, 246, ${alpha})`;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
};

const keycapStyle = computed(() => {
  if (isFullBleedWidget.value) {
    return {
      backgroundColor: '#0b0c10',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), 0 6px 14px rgba(0,0,0,0.5)',
    };
  }
  if (isSolidStyle.value) {
    return {
      backgroundColor: accentColor.value,
      boxShadow:
        'inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -2px 0 rgba(0,0,0,0.35), 0 6px 14px rgba(0,0,0,0.45)',
    };
  }
  // Backlit LCD Stream Deck keycap
  return {
    background: `radial-gradient(circle at 50% 55%, ${accentRgba(0.42)} 0%, ${accentRgba(0.14)} 54%, rgba(11,12,16,0.98) 100%)`,
    backgroundColor: '#0b0c10',
    boxShadow: `inset 0 1px 0 rgba(255,255,255,0.2), inset 0 0 18px ${accentRgba(0.24)}, inset 0 -2px 0 rgba(0,0,0,0.55), 0 6px 14px rgba(0,0,0,0.5)`,
  };
});

const mascotState = computed<KomMascotState>(() => {
  if (komAgent.state !== 'idle') return komAgent.state;
  if (layoutStore.lastToast?.kind === 'error' && Date.now() - layoutStore.lastToast.at < 4000) {
    return 'error';
  }
  if (connectionStore.status === 'error') return 'error';
  if (connectionStore.status === 'connecting') return 'thinking';
  if (connectionStore.status === 'connected') return 'happy';
  return 'idle';
});

const monitorIcon = computed(() =>
  props.button.monitorConfig?.metricType === 'ram_percent' ? 'lucide:memory-stick' : 'lucide:cpu',
);

const metricValue = computed(() => {
  if (!props.button.monitorConfig) return '--';
  const mt = props.button.monitorConfig.metricType;
  const val =
    mt === 'ram_percent'
      ? layoutStore.currentMetrics.ram_percent
      : layoutStore.currentMetrics.cpu_percent;
  return Math.round(val);
});

const monitorLoadState = computed<'normal' | 'warning' | 'critical'>(() => {
  const val = metricValue.value;
  if (typeof val !== 'number' || isNaN(val)) return 'normal';
  if (val >= 90) return 'critical';
  if (val >= 70) return 'warning';
  return 'normal';
});

const monitorColor = computed(() => {
  if (monitorLoadState.value === 'critical') return '#fb7185';
  if (monitorLoadState.value === 'warning') return '#fbbf24';
  return '#60a5fa';
});

const circleRadius = computed(() => (props.compact ? 13 : 15));
const dashArray = computed(() => 2 * Math.PI * circleRadius.value);
const dashOffset = computed(() => {
  const val = typeof metricValue.value === 'number' ? metricValue.value : 0;
  const clamped = Math.max(0, Math.min(100, val));
  return dashArray.value - (clamped / 100) * dashArray.value;
});

const tap = createTapTracker();

function onPointerDown(e: PointerEvent) {
  if (e.pointerType !== 'mouse') tap.down(e.pointerId, e.clientX, e.clientY);
}

function onPointerUp(e: PointerEvent) {
  if (e.pointerType === 'mouse') return;
  if (tap.up(e.pointerId, e.clientX, e.clientY, Date.now())) {
    if (
      (isMascot.value || (isWidget.value && props.button.widgetType === 'mascot')) &&
      !props.isPreview
    ) {
      komAgent.wakeAndListen();
      return;
    }
    emit('press', props.button);
  }
}

function onPointerCancel(e: PointerEvent) {
  tap.cancel(e.pointerId);
}

function handleClick() {
  if (tap.isClickEcho(Date.now())) return;
  if (
    (isMascot.value || (isWidget.value && props.button.widgetType === 'mascot')) &&
    !props.isPreview
  ) {
    komAgent.wakeAndListen();
    return;
  }
  emit('press', props.button);
}
</script>

<template>
  <!-- Empty slot: invisible on Android Client, subtle dashed frame on PC Editor -->
  <div
    v-if="isSlotEmpty"
    class="w-full h-full min-w-0 min-h-0 rounded-xl transition-colors"
    :class="
      isPreview
        ? 'border border-dashed border-white/10 hover:border-white/25 cursor-pointer'
        : 'pointer-events-none'
    "
    :aria-hidden="!isPreview"
  />

  <!-- Interactive full-bleed widget (embed/photo) on Android: use <div> so iframe clicks work -->
  <div
    v-else-if="isFullBleedWidget && !isPreview"
    class="relative w-full h-full min-w-0 min-h-0 rounded-xl border border-white/15 overflow-hidden bg-black pointer-events-auto"
    :style="keycapStyle"
    @pointerdown.stop
    @touchstart.stop
    @mousedown.stop
  >
    <DeckWidgets :button="button" :compact="compact" />
  </div>

  <button
    v-else
    type="button"
    @click="handleClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    class="group relative w-full h-full min-w-0 min-h-0 rounded-xl border border-white/15 flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden transition-all duration-100 ease-out active:scale-95 active:brightness-125"
    :class="[
      isFullBleedWidget ? 'p-0' : showLabel ? 'gap-1 p-1.5' : 'p-0.5',
    ]"
    :style="keycapStyle"
  >
    <!-- Top LCD Glass Highlight -->
    <span
      v-if="!isFullBleedWidget"
      class="pointer-events-none absolute inset-x-0 top-0 h-[45%]"
      style="background: linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0) 100%)"
    />

    <!-- Widget Mode -->
    <template v-if="isWidget">
      <DeckWidgets :button="button" :compact="compact" />
    </template>

    <!-- Legacy Mascot Kind -->
    <template v-else-if="isMascot">
      <KomMascot :state="mascotState" :size="compact ? 42 : 52" />
      <span
        v-if="showLabel"
        class="text-center font-semibold leading-tight px-1 select-none text-zinc-200 truncate max-w-full text-[10.5px]"
      >
        {{ button.label }}
      </span>
    </template>

    <!-- Monitor Widget -->
    <template v-else-if="isMonitor">
      <div
        class="relative flex items-center justify-center"
        :style="{ width: compact ? '2.4rem' : '3rem', height: compact ? '2.4rem' : '3rem' }"
      >
        <svg class="absolute transform -rotate-90 w-full h-full" viewBox="0 0 36 36">
          <circle
            cx="18"
            cy="18"
            :r="circleRadius"
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.1)"
            stroke-width="2.5"
          />
          <circle
            cx="18"
            cy="18"
            :r="circleRadius"
            fill="transparent"
            :stroke="monitorColor"
            stroke-width="2.5"
            :stroke-dasharray="dashArray"
            :stroke-dashoffset="dashOffset"
            stroke-linecap="round"
            class="transition-all duration-300 ease-out"
          />
        </svg>

        <Icon
          :icon="monitorIcon"
          class="relative z-10"
          :style="{
            color: monitorColor,
            fontSize: compact ? '0.95rem' : '1.1rem',
          }"
        />
      </div>

      <span
        class="font-bold font-mono leading-none mt-0.5 text-white"
        :style="{ fontSize: compact ? '0.78rem' : '0.9rem' }"
      >
        {{ metricValue }}%
      </span>
      <span
        v-if="showLabel"
        class="text-center leading-tight px-1 select-none font-medium text-zinc-400 truncate max-w-full text-[10px]"
      >
        {{ button.label || 'Monitor' }}
      </span>
    </template>

    <!-- Action Key (Icon-only by default, 75% icon dominance) -->
    <template v-else>
      <img
        v-if="button.icon?.startsWith('data:')"
        :src="button.icon"
        draggable="false"
        class="transition-transform duration-150 group-hover:scale-105 pointer-events-none select-none rounded-xl drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] object-contain"
        :class="showLabel ? 'w-[56%] h-[56%]' : 'w-[75%] h-[75%]'"
      />

      <div
        v-else-if="isStudioIcon"
        class="transition-transform duration-150 group-hover:scale-105 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center"
        :class="showLabel ? 'w-[56%] h-[56%]' : 'w-[75%] h-[75%]'"
      >
        <StudioIcon :name="button.icon" />
      </div>

      <div
        v-else
        class="transition-transform duration-150 group-hover:scale-105 shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] flex items-center justify-center"
        :class="showLabel ? 'w-[54%] h-[54%]' : 'w-[75%] h-[75%]'"
      >
        <Icon
          :icon="button.icon || 'lucide:zap'"
          width="100%"
          height="100%"
          :style="{
            color: isSolidStyle ? '#ffffff' : accentColor === '#181a20' || accentColor === '#27272a' ? '#f4f4f5' : '#ffffff',
          }"
        />
      </div>

      <span
        v-if="showLabel"
        class="text-center font-semibold leading-tight px-1 select-none truncate max-w-full text-[10.5px]"
        :class="isSolidStyle ? 'text-white' : 'text-zinc-100'"
      >
        {{ button.label }}
      </span>
    </template>
  </button>
</template>
