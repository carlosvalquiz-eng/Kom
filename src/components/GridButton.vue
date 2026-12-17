<script setup lang="ts">
import { computed } from 'vue';
import type { ButtonConfig } from '../types';
import { Icon } from '@iconify/vue';
import { useLayoutStore } from '../stores/layout';
import { useConnectionStore } from '../stores/connection';
import { createTapTracker } from '../lib/tapTracker';
import StudioIcon from './StudioIcon.vue';
import KomMascot, { type KomMascotState } from './KomMascot.vue';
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
const isLongLabel = computed(() => props.button.label && props.button.label.length > 10);
const isMonitor = computed(() => props.button.buttonKind === 'monitor');
const isMascot = computed(() => props.button.buttonKind === 'mascot');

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
    emit('press', props.button);
  }
}

function onPointerCancel(e: PointerEvent) {
  tap.cancel(e.pointerId);
}

function handleClick() {
  if (tap.isClickEcho(Date.now())) return;
  if (isMascot.value && !props.isPreview) {
    komAgent.togglePopover();
    return;
  }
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
    class="group relative w-full h-full min-w-0 min-h-0 rounded-xl border border-white/10 flex flex-col items-center justify-center cursor-pointer select-none overflow-hidden transition-all duration-100 ease-out active:scale-95 active:brightness-90"
    :class="[
      button.colSpan === 2 ? '' : 'aspect-square',
      !compact && !isMonitor && !isMascot ? 'gap-1.5 p-2' : 'gap-1 p-1.5',
    ]"
    :style="{
      backgroundColor: isSolidStyle ? accentColor : '#0d0e11',
      boxShadow:
        'inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -2px 0 rgba(0,0,0,0.45), 0 4px 10px rgba(0,0,0,0.45)',
    }"
  >
    <!-- Subtle LCD top glass reflection -->
    <span
      class="pointer-events-none absolute inset-x-0 top-0 h-1/2"
      style="background: linear-gradient(180deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0) 100%)"
    />

    <!-- Mascot Widget -->
    <template v-if="isMascot">
      <KomMascot :state="mascotState" :size="compact ? 40 : 48" />
      <span
        v-if="button.label"
        class="text-center font-semibold leading-tight px-1 select-none text-zinc-200 truncate max-w-full text-[11px]"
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
        class="text-center leading-tight px-1 select-none font-medium text-zinc-400 truncate max-w-full text-[10px]"
      >
        {{ button.label || 'Monitor' }}
      </span>
    </template>

    <!-- Action Key -->
    <template v-else>
      <img
        v-if="button.icon?.startsWith('data:')"
        :src="button.icon"
        class="max-w-full transition-transform duration-150 group-hover:scale-105 pointer-events-none select-none rounded-lg"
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
                ? '2rem'
                : '2.35rem'
              : '100%',
          height:
            !button.iconSizing || button.iconSizing === 'normal'
              ? compact
                ? '2rem'
                : '2.35rem'
              : '100%',
        }"
      />

      <div
        v-else-if="isStudioIcon"
        class="transition-transform duration-150 group-hover:scale-105 shrink-0"
        :style="{
          width: compact ? '2rem' : '2.35rem',
          height: compact ? '2rem' : '2.35rem',
        }"
      >
        <StudioIcon :name="button.icon" />
      </div>

      <Icon
        v-else
        :icon="button.icon || 'lucide:square'"
        class="transition-transform duration-150 group-hover:scale-105 shrink-0"
        :style="{
          color: isSolidStyle ? '#ffffff' : accentColor === '#181a20' || accentColor === '#27272a' ? '#e4e4e7' : accentColor,
          fontSize: compact ? '1.45rem' : '1.85rem',
        }"
      />

      <span
        v-if="button.label"
        class="text-center font-semibold leading-tight px-1 select-none truncate max-w-full"
        :class="[
          isSolidStyle ? 'text-white' : 'text-zinc-200',
          isLongLabel
            ? compact
              ? 'text-[9.5px]'
              : 'text-[10.5px]'
            : compact
              ? 'text-[10.5px]'
              : 'text-[11px]',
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
