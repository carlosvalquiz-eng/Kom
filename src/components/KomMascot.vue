<script setup lang="ts">
import { computed } from 'vue';
import type { KomMascotState } from '../stores/komAgent';

export type { KomMascotState };

const props = withDefaults(
  defineProps<{
    state?: KomMascotState;
    size?: number;
    fluid?: boolean;
  }>(),
  {
    state: 'idle',
    size: 40,
    fluid: false,
  },
);

const bodyGradientId = `kom-body-${Math.random().toString(36).slice(2, 8)}`;

const accentColor = computed(() => {
  switch (props.state) {
    case 'happy':
      return '#10b981';
    case 'love':
      return '#f472b6';
    case 'thinking':
      return '#3b82f6';
    case 'speaking':
      return '#38bdf8';
    case 'wink':
      return '#a78bfa';
    case 'surprised':
      return '#fbbf24';
    case 'sleepy':
      return '#94a3b8';
    case 'music':
      return '#34d399';
    case 'error':
      return '#f43f5e';
    default:
      return '#e4e4e7';
  }
});

const shellTint = computed(() => {
  switch (props.state) {
    case 'happy':
      return '#065f46';
    case 'love':
      return '#9d174d';
    case 'thinking':
      return '#1d4ed8';
    case 'speaking':
      return '#0369a1';
    case 'wink':
      return '#5b21b6';
    case 'surprised':
      return '#92400e';
    case 'sleepy':
      return '#334155';
    case 'music':
      return '#047857';
    case 'error':
      return '#9f1239';
    default:
      return '#27272a';
  }
});
</script>

<template>
  <div
    class="kom-mascot relative flex items-center justify-center select-none"
    :class="[`kom-mascot--${state}`, fluid ? 'w-full h-full' : '']"
    :style="fluid ? undefined : { width: `${size}px`, height: `${size}px` }"
  >
    <!-- Pulse ring when speaking or listening -->
    <span
      v-if="state === 'speaking' || state === 'surprised'"
      class="kom-speaking-ring absolute inset-0 rounded-3xl border-2 pointer-events-none"
      :class="state === 'speaking' ? 'border-sky-400/70' : 'border-emerald-400/70'"
    />

    <svg
      width="100%"
      height="100%"
      viewBox="0 0 64 64"
      preserveAspectRatio="xMidYMid meet"
      class="block overflow-visible relative z-10 drop-shadow-[0_8px_18px_rgba(0,0,0,0.5)]"
      :class="fluid ? 'w-[90%] h-[90%]' : 'w-full h-full'"
    >
      <defs>
        <linearGradient :id="bodyGradientId" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" :stop-color="shellTint" stop-opacity="1" />
          <stop offset="100%" stop-color="#0d0e12" stop-opacity="1" />
        </linearGradient>
      </defs>

      <!-- Large Soft 3D Capsule Body -->
      <rect
        x="3"
        y="4"
        width="58"
        height="56"
        rx="24"
        :fill="`url(#${bodyGradientId})`"
        :stroke="accentColor"
        stroke-opacity="0.6"
        stroke-width="2.2"
        class="transition-colors duration-300"
      />

      <!-- Top 3D Specular Highlight -->
      <path d="M16 9 H48" stroke="rgba(255,255,255,0.28)" stroke-width="2.4" stroke-linecap="round" />

      <!-- Large Inner Visor -->
      <rect
        x="9"
        y="15"
        width="46"
        height="34"
        rx="15"
        fill="#08090c"
        stroke="rgba(255,255,255,0.1)"
        stroke-width="1.2"
      />

      <!-- 1. IDLE (natural blink + subtle side-to-side glance) -->
      <g v-if="state === 'idle'" class="kom-eyes-glance">
        <g class="kom-eyes-idle">
          <rect x="17" y="25" width="8.5" height="13" rx="4.2" :fill="accentColor" />
          <rect x="38.5" y="25" width="8.5" height="13" rx="4.2" :fill="accentColor" />
        </g>
      </g>

      <!-- 2. HAPPY (^ ^ green) -->
      <g v-else-if="state === 'happy'">
        <path d="M16 35 Q21.5 24 27 35" fill="none" :stroke="accentColor" stroke-width="3.6" stroke-linecap="round" />
        <path d="M37 35 Q42.5 24 48 35" fill="none" :stroke="accentColor" stroke-width="3.6" stroke-linecap="round" />
      </g>

      <!-- 3. LOVE (heart eyes pink) -->
      <g v-else-if="state === 'love'" class="kom-pulse-soft">
        <path
          d="M21.5 38 C16 33.5 14.5 27.5 18 25.5 C20 24.3 21.5 26.5 21.5 26.5 C21.5 26.5 23 24.3 25 25.5 C28.5 27.5 27 33.5 21.5 38 Z"
          :fill="accentColor"
        />
        <path
          d="M42.5 38 C37 33.5 35.5 27.5 39 25.5 C41 24.3 42.5 26.5 42.5 26.5 C42.5 26.5 44 24.3 46 25.5 C49.5 27.5 48 33.5 42.5 38 Z"
          :fill="accentColor"
        />
      </g>

      <!-- 4. THINKING (spinning stars blue) -->
      <g v-else-if="state === 'thinking'">
        <g transform="translate(21.5, 32)">
          <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" :fill="accentColor" class="kom-spin" />
        </g>
        <g transform="translate(42.5, 32)">
          <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" :fill="accentColor" class="kom-spin" />
        </g>
      </g>

      <!-- 5. SPEAKING (eyes + animated voice wave bars) -->
      <g v-else-if="state === 'speaking'">
        <rect x="17" y="21" width="7" height="7" rx="3.5" :fill="accentColor" />
        <rect x="40" y="21" width="7" height="7" rx="3.5" :fill="accentColor" />
        <rect x="22" y="34" width="4" height="8" rx="2" :fill="accentColor" class="kom-bar-1" />
        <rect x="30" y="31" width="4" height="12" rx="2" :fill="accentColor" class="kom-bar-2" />
        <rect x="38" y="34" width="4" height="8" rx="2" :fill="accentColor" class="kom-bar-3" />
      </g>

      <!-- 6. WINK (playful wink) -->
      <g v-else-if="state === 'wink'">
        <rect x="17" y="25" width="8.5" height="13" rx="4.2" :fill="accentColor" />
        <path d="M37 33 Q42.5 25 48 33" fill="none" :stroke="accentColor" stroke-width="3.6" stroke-linecap="round" />
      </g>

      <!-- 7. SURPRISED (O O amber) -->
      <g v-else-if="state === 'surprised'">
        <circle cx="21.5" cy="32" r="6.2" fill="none" :stroke="accentColor" stroke-width="3.4" />
        <circle cx="42.5" cy="32" r="6.2" fill="none" :stroke="accentColor" stroke-width="3.4" />
      </g>

      <!-- 8. SLEEPY (gentle closed eyes) -->
      <g v-else-if="state === 'sleepy'" class="kom-sleep-breathe">
        <path d="M16 32 Q21.5 36.5 27 32" fill="none" :stroke="accentColor" stroke-width="3.2" stroke-linecap="round" />
        <path d="M37 32 Q42.5 36.5 48 32" fill="none" :stroke="accentColor" stroke-width="3.2" stroke-linecap="round" />
      </g>

      <!-- 9. MUSIC (rhythm bars + bounce) -->
      <g v-else-if="state === 'music'">
        <rect x="16" y="26" width="4.5" height="13" rx="2.2" :fill="accentColor" class="kom-bar-1" />
        <rect x="23.5" y="22" width="4.5" height="18" rx="2.2" :fill="accentColor" class="kom-bar-2" />
        <rect x="36" y="22" width="4.5" height="18" rx="2.2" :fill="accentColor" class="kom-bar-3" />
        <rect x="43.5" y="26" width="4.5" height="13" rx="2.2" :fill="accentColor" class="kom-bar-1" />
      </g>

      <!-- 10. ERROR (x x coral) -->
      <g v-else>
        <path d="M17.5 26.5 L26.5 37.5 M26.5 26.5 L17.5 37.5" :stroke="accentColor" stroke-width="3.5" stroke-linecap="round" />
        <path d="M37.5 26.5 L46.5 37.5 M46.5 26.5 L37.5 37.5" :stroke="accentColor" stroke-width="3.5" stroke-linecap="round" />
      </g>
    </svg>
  </div>
</template>

<style scoped>
.kom-mascot {
  transition: transform 0.2s ease;
}
.kom-mascot--happy,
.kom-mascot--love {
  animation: komBounce 0.6s ease;
}
.kom-mascot--music {
  animation: komMusicGroove 0.6s ease-in-out infinite alternate;
}
.kom-eyes-glance {
  animation: komGlance 6.5s ease-in-out infinite;
}
.kom-eyes-idle {
  transform-origin: 32px 31.5px;
  animation: komBlink 4.2s infinite ease-in-out;
}
.kom-spin {
  animation: komSpin 1.4s linear infinite;
}
.kom-speaking-ring {
  animation: komPulseRing 1.2s ease-out infinite;
}
.kom-pulse-soft {
  transform-origin: 32px 31px;
  animation: komPulseSoft 1.2s ease-in-out infinite;
}
.kom-sleep-breathe {
  animation: komSleep 2.8s ease-in-out infinite;
}
.kom-bar-1 {
  transform-origin: 24px 38px;
  animation: komVoiceBar 0.45s ease-in-out infinite alternate;
}
.kom-bar-2 {
  transform-origin: 32px 37px;
  animation: komVoiceBar 0.35s ease-in-out infinite alternate-reverse;
}
.kom-bar-3 {
  transform-origin: 40px 38px;
  animation: komVoiceBar 0.5s ease-in-out infinite alternate;
}

@keyframes komGlance {
  0%,
  35%,
  65%,
  100% {
    transform: translateX(0);
  }
  45% {
    transform: translateX(-2.5px);
  }
  55% {
    transform: translateX(2.5px);
  }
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

@keyframes komMusicGroove {
  0% {
    transform: translateY(0) rotate(-2deg);
  }
  100% {
    transform: translateY(-3px) rotate(2deg);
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
    transform: scale(1.22);
    opacity: 0;
  }
}

@keyframes komPulseSoft {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

@keyframes komSleep {
  0%,
  100% {
    opacity: 0.65;
    transform: translateY(0);
  }
  50% {
    opacity: 1;
    transform: translateY(1px);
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
