<script setup lang="ts">
import { computed } from 'vue';
import type { ButtonConfig } from '../types';
import { Icon } from '@iconify/vue';
import { useLayoutStore } from '../stores/layout';
import { createTapTracker } from '../lib/tapTracker';

const layoutStore = useLayoutStore();

const props = defineProps<{
  button: ButtonConfig;
  selected?: boolean;
  compact?: boolean;
  isPreview?: boolean;
}>();

const emit = defineEmits<{
  press: [button: ButtonConfig];
}>();

const bgColor = computed(() => props.button.backgroundColor || '#181a20');
const isLongLabel = computed(() => props.button.label && props.button.label.length > 10);
const isMonitor = computed(() => props.button.buttonKind === 'monitor');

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
    emit('press', props.button);
  }
}

function onPointerCancel(e: PointerEvent) {
  tap.cancel(e.pointerId);
}

function handleClick() {
  if (tap.isClickEcho(Date.now())) return;
  emit('press', props.button);
}
</script>

<template>
  <button
    type="button"
    @click="handleClick"
    @pointerdown="onPointerDown"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    class="group relative w-full h-full min-w-0 min-h-0 rounded-2xl border border-white/15 flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden transition-all duration-150 ease-out active:scale-[0.95] active:brightness-90 hover:brightness-110"
    :class="{
      'gap-1.5 p-2': !compact && !isMonitor,
      'gap-1 p-1.5': compact && !isMonitor,
    }"
    :style="{
      background: `linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(0,0,0,0.22) 100%), ${bgColor}`,
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.16), 0 6px 16px rgba(0,0,0,0.35)',
    }"
  >
    <!-- Monitor display -->
    <template v-if="isMonitor">
      <div
        class="relative flex items-center justify-center"
        :style="{ width: compact ? '2.4rem' : '3.2rem', height: compact ? '2.4rem' : '3.2rem' }"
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
            fontSize: compact ? '0.95rem' : '1.15rem',
          }"
        />
      </div>

      <span
        class="font-bold font-mono leading-none mt-1 text-white"
        :style="{ fontSize: compact ? '0.8rem' : '0.95rem' }"
      >
        {{ metricValue }}%
      </span>
      <span
        class="text-center leading-tight px-1 select-none font-medium text-zinc-300 mt-0.5 truncate max-w-full"
        :style="{ fontSize: compact ? '0.55rem' : '0.625rem' }"
      >
        {{ button.label || 'Monitor' }}
      </span>
    </template>

    <!-- Action button content -->
    <template v-else>
      <img
        v-if="button.icon?.startsWith('data:')"
        :src="button.icon"
        class="max-w-full transition-transform duration-150 group-hover:scale-105 group-active:scale-95 pointer-events-none select-none rounded-lg"
        :class="{
          'w-full h-full absolute inset-0': button.iconSizing && button.iconSizing !== 'normal',
          'object-cover': button.iconSizing === 'cover',
          'object-contain':
            button.iconSizing === 'contain' || !button.iconSizing || button.iconSizing === 'normal',
          'object-fill': button.iconSizing === 'fill',
        }"
        :style="{
          width:
            !button.iconSizing || button.iconSizing === 'normal'
              ? compact
                ? 'clamp(1.3rem, 5vw, 1.65rem)'
                : 'clamp(1.5rem, 6vw, 2.1rem)'
              : '100%',
          height:
            !button.iconSizing || button.iconSizing === 'normal'
              ? compact
                ? 'clamp(1.3rem, 5vw, 1.65rem)'
                : 'clamp(1.5rem, 6vw, 2.1rem)'
              : '100%',
        }"
      />
      <Icon
        v-else
        :icon="button.icon || 'lucide:square'"
        class="text-white/95 transition-transform duration-150 group-hover:scale-105 group-active:scale-95 drop-shadow-sm"
        :style="{
          fontSize: compact
            ? 'clamp(1.25rem, 4.8vw, 1.6rem)'
            : 'clamp(1.5rem, 5.5vw, 2.1rem)',
        }"
      />

      <span
        v-if="button.label"
        class="text-center font-semibold leading-tight px-1 select-none text-white/95 truncate max-w-full drop-shadow-sm"
        :class="[
          isLongLabel
            ? compact
              ? 'text-[10px]'
              : 'text-[11px]'
            : compact
              ? 'text-[11px]'
              : 'text-xs',
          button.iconSizing && button.iconSizing !== 'normal'
            ? 'absolute bottom-1.5 inset-x-1 z-10'
            : '',
        ]"
      >
        {{ button.label }}
      </span>
    </template>
  </button>
</template>
