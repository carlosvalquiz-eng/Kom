<script setup lang="ts">
import { computed } from 'vue';
import type { KomMascotState } from '../stores/komAgent';

export type { KomMascotState };

const props = withDefaults(
  defineProps<{
    state?: KomMascotState;
    size?: number;
  }>(),
  {
    state: 'idle',
    size: 40,
  },
);

const bodyGradientId = `kom-body-${Math.random().toString(36).slice(2, 8)}`;

const accentColor = computed(() => {
  switch (props.state) {
    case 'happy':
      return '#10b981';
    case 'thinking':
      return '#3b82f6';
    case 'speaking':
      return '#38bdf8';
    case 'error':
      return '#f43f5e';
    default:
      return '#e4e4e7';
  }
});

const shellTint = computed(() => {
  switch (props.state) {
    case 'happy':
      return '#064e3b';
    case 'thinking':
      return '#1e3a8a';
    case 'speaking':
      return '#0c4a6e';
    case 'error':
      return '#881337';
    default:
      return '#27272a';
  }
});
</script>

<template>
  <div
    class="kom-mascot relative inline-flex items-center justify-center select-none"
    :class="`kom-mascot--${state}`"
    :style="{ width: `${size}px`, height: `${size}px` }"
  >
    <!-- Minimalist pulse ring when speaking -->
    <span
      v-if="state === 'speaking'"
      class="kom-speaking-ring absolute inset-0 rounded-full border-2 border-sky-400/70 pointer-events-none"
    />

    <svg viewBox="0 0 64 64" class="w-full h-full overflow-visible relative z-10">
      <defs>
        <linearGradient :id="bodyGradientId" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" :stop-color="shellTint" stop-opacity="1" />
          <stop offset="100%" stop-color="#111216" stop-opacity="1" />
        </linearGradient>
      </defs>

      <!-- Soft Capsule Body -->
      <rect
        x="8"
        y="10"
        width="48"
        height="44"
        rx="20"
        :fill="`url(#${bodyGradientId})`"
        :stroke="accentColor"
        stroke-opacity="0.55"
        stroke-width="2"
        class="transition-colors duration-300"
      />

      <!-- Top Specular Highlight -->
      <path
        d="M20 14 H44"
        stroke="rgba(255,255,255,0.22)"
        stroke-width="2"
        stroke-linecap="round"
      />

      <!-- Inner Visor -->
      <rect
        x="14"
        y="20"
        width="36"
        height="22"
        rx="11"
        fill="#090a0d"
        stroke="rgba(255,255,255,0.08)"
        stroke-width="1"
      />

      <!-- State: IDLE -->
      <g v-if="state === 'idle'" class="kom-eyes-idle">
        <rect x="21" y="27" width="6" height="8" rx="3" :fill="accentColor" />
        <rect x="37" y="27" width="6" height="8" rx="3" :fill="accentColor" />
      </g>

      <!-- State: HAPPY -->
      <g v-else-if="state === 'happy'">
        <path
          d="M20 33 Q24 26 28 33"
          fill="none"
          :stroke="accentColor"
          stroke-width="2.8"
          stroke-linecap="round"
        />
        <path
          d="M36 33 Q40 26 44 33"
          fill="none"
          :stroke="accentColor"
          stroke-width="2.8"
          stroke-linecap="round"
        />
      </g>

      <!-- State: SPEAKING (eyes + animated voice wave bars) -->
      <g v-else-if="state === 'speaking'">
        <rect x="21" y="25" width="5" height="5" rx="2.5" :fill="accentColor" />
        <rect x="38" y="25" width="5" height="5" rx="2.5" :fill="accentColor" />
        <rect x="25" y="34" width="3" height="5" rx="1.5" :fill="accentColor" class="kom-bar-1" />
        <rect x="30.5" y="32" width="3" height="8" rx="1.5" :fill="accentColor" class="kom-bar-2" />
        <rect x="36" y="34" width="3" height="5" rx="1.5" :fill="accentColor" class="kom-bar-3" />
      </g>

      <!-- State: THINKING -->
      <g v-else-if="state === 'thinking'">
        <g transform="translate(24, 31)">
          <path
            d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z"
            :fill="accentColor"
            class="kom-spin"
          />
        </g>
        <g transform="translate(40, 31)">
          <path
            d="M0 -5 L1.4 -1.4 L5 0 L1.4 1.4 L0 5 L-1.4 1.4 L-5 0 L-1.4 -1.4 Z"
            :fill="accentColor"
            class="kom-spin"
          />
        </g>
      </g>

      <!-- State: ERROR -->
      <g v-else>
        <path
          d="M21 27 L27 35 M27 27 L21 35"
          :stroke="accentColor"
          stroke-width="2.6"
          stroke-linecap="round"
        />
        <path
          d="M37 27 L43 35 M43 27 L37 35"
          :stroke="accentColor"
          stroke-width="2.6"
          stroke-linecap="round"
        />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.kom-mascot {
  transition: transform 0.2s ease;
}
.kom-mascot--happy {
  animation: komBounce 0.6s ease;
}
.kom-eyes-idle {
  transform-origin: 32px 31px;
  animation: komBlink 4.2s infinite ease-in-out;
}
.kom-spin {
  animation: komSpin 1.4s linear infinite;
}
.kom-speaking-ring {
  animation: komPulseRing 1.2s ease-out infinite;
}
.kom-bar-1 {
  transform-origin: 26.5px 36.5px;
  animation: komVoiceBar 0.45s ease-in-out infinite alternate;
}
.kom-bar-2 {
  transform-origin: 32px 36px;
  animation: komVoiceBar 0.35s ease-in-out infinite alternate-reverse;
}
.kom-bar-3 {
  transform-origin: 37.5px 36.5px;
  animation: komVoiceBar 0.5s ease-in-out infinite alternate;
}

@keyframes komBlink {
  0%,
  92%,
  100% {
    transform: scaleY(1);
  }
  96% {
    transform: scaleY(0.12);
  }
}

@keyframes komBounce {
  0%,
  100% {
    transform: translateY(0);
  }
  40% {
    transform: translateY(-4px);
  }
  70% {
    transform: translateY(1px);
  }
}

@keyframes komSpin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

@keyframes komPulseRing {
  0% {
    transform: scale(0.92);
    opacity: 0.75;
  }
  100% {
    transform: scale(1.32);
    opacity: 0;
  }
}

@keyframes komVoiceBar {
  0% {
    transform: scaleY(0.45);
  }
  100% {
    transform: scaleY(1.25);
  }
}
</style>
