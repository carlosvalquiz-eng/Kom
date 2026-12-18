<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { Icon } from '@iconify/vue';
import type { ButtonConfig } from '../types';
import KomMascot from './KomMascot.vue';
import StudioIcon from './StudioIcon.vue';
import { useKomAgentStore } from '../stores/komAgent';
import { useLayoutStore } from '../stores/layout';

const props = defineProps<{
  button: ButtonConfig;
  compact?: boolean;
}>();

const komAgent = useKomAgentStore();
const layoutStore = useLayoutStore();

// --- 1. Clock & Weather (iPhone Weather style) ---
const now = ref(new Date());
let clockTimer: number | null = null;
let statsTimer: number | null = null;
let socialTimer: number | null = null;

const formattedTime = computed(() => {
  const showSec = props.button.widgetConfig?.showSeconds;
  return now.value.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: showSec ? '2-digit' : undefined,
    hour12: false,
  });
});

const formattedDate = computed(() => {
  return now.value.toLocaleDateString('es-ES', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
});

const weekdayShort = computed(() =>
  now.value.toLocaleDateString('es-ES', { weekday: 'long' }).replace('.', ''),
);
const dayNumber = computed(() => now.value.getDate());

const weatherTemp = ref<number | null>(null);
const weatherFeels = ref<number | null>(null);
const weatherMax = ref<number | null>(null);
const weatherMin = ref<number | null>(null);
const weatherCode = ref<number>(0);
const weatherIsDay = ref<number>(1);
const weatherCityName = ref<string>('Lima');
const weatherLoading = ref(false);

const weatherConditionLabel = computed(() => {
  const c = weatherCode.value;
  if (c === 0) return weatherIsDay.value ? 'Despejado' : 'Noche despejada';
  if (c <= 3) return 'Parcialmente nublado';
  if (c <= 48) return 'Neblina';
  if (c <= 57) return 'Llovizna';
  if (c <= 67) return 'Lluvia ligera';
  if (c <= 77) return 'Nieve';
  if (c <= 82) return 'Chubascos';
  return 'Tormenta';
});

const weatherCategory = computed<'clear_day' | 'clear_night' | 'cloudy' | 'rain'>(() => {
  const c = weatherCode.value;
  if (c >= 51) return 'rain';
  if (c >= 2 && c <= 48) return 'cloudy';
  return weatherIsDay.value ? 'clear_day' : 'clear_night';
});

const weatherBgClass = computed(() => {
  switch (weatherCategory.value) {
    case 'clear_day':
      return 'bg-gradient-to-br from-sky-500/85 via-blue-600/85 to-blue-800/95';
    case 'clear_night':
      return 'bg-gradient-to-br from-indigo-950 via-slate-900 to-black';
    case 'cloudy':
      return 'bg-gradient-to-br from-slate-600/90 via-slate-700/90 to-slate-900';
    case 'rain':
      return 'bg-gradient-to-br from-slate-700/95 via-blue-950/95 to-slate-950';
  }
});

const weatherIcon = computed(() => {
  const c = weatherCode.value;
  if (c === 0) return weatherIsDay.value ? 'lucide:sun' : 'lucide:moon';
  if (c <= 3) return weatherIsDay.value ? 'lucide:cloud-sun' : 'lucide:cloud-moon';
  if (c <= 48) return 'lucide:cloud-fog';
  if (c <= 67) return 'lucide:cloud-rain';
  if (c <= 77) return 'lucide:snowflake';
  if (c <= 82) return 'lucide:cloud-drizzle';
  return 'lucide:cloud-lightning';
});

async function fetchWeather(cityQuery: string) {
  const city = (cityQuery || 'Lima').trim();
  weatherLoading.value = true;
  try {
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=es`,
    );
    const geo = await geoRes.json();
    const loc = geo?.results?.[0];
    if (!loc) return;
    weatherCityName.value = loc.name;

    const wRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,apparent_temperature,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1`,
    );
    const wData = await wRes.json();
    if (typeof wData?.current?.temperature_2m === 'number') {
      weatherTemp.value = Math.round(wData.current.temperature_2m);
      weatherFeels.value = Math.round(wData.current.apparent_temperature ?? wData.current.temperature_2m);
      weatherCode.value = Number(wData.current.weather_code ?? 0);
      weatherIsDay.value = Number(wData.current.is_day ?? 1);
      if (Array.isArray(wData?.daily?.temperature_2m_max)) {
        weatherMax.value = Math.round(wData.daily.temperature_2m_max[0]);
      }
      if (Array.isArray(wData?.daily?.temperature_2m_min)) {
        weatherMin.value = Math.round(wData.daily.temperature_2m_min[0]);
      }
    }
  } catch {
    // ignore offline/network errors
  } finally {
    weatherLoading.value = false;
  }
}

watch(
  () => [props.button.widgetType, props.button.widgetConfig?.city],
  ([type, city]) => {
    if (type === 'weather' || type === 'clock_weather') {
      void fetchWeather(String(city || 'Lima'));
    }
  },
  { immediate: true },
);

// --- 2. PC System Stats (iOS Activity Rings) ---
const simCpu = ref(34);
const simRam = ref(58);

const cpuPercent = computed(() => {
  const real = layoutStore.currentMetrics.cpu_percent;
  return real > 0 ? Math.round(real) : simCpu.value;
});

const ramPercent = computed(() => {
  const real = layoutStore.currentMetrics.ram_percent;
  return real > 0 ? Math.round(real) : simRam.value;
});

const ringCirc = 2 * Math.PI * 16;
const cpuDashOffset = computed(() => ringCirc - (cpuPercent.value / 100) * ringCirc);
const ramDashOffset = computed(() => ringCirc - (ramPercent.value / 100) * ringCirc);

// --- 3. Social Media Metrics ---
const socialMeta = computed(() => {
  const p = props.button.widgetConfig?.socialPlatform || 'youtube';
  const map = {
    youtube: { name: 'YouTube', icon: 'studio:youtube', color: '#FF0000' },
    tiktok: { name: 'TikTok', icon: 'simple-icons:tiktok', color: '#FE2C55' },
    instagram: { name: 'Instagram', icon: 'simple-icons:instagram', color: '#E1306C' },
    twitch: { name: 'Twitch', icon: 'simple-icons:twitch', color: '#9146FF' },
  };
  return map[p] || map.youtube;
});

const liveFollowers = ref<string | null>(null);
const liveViews = ref<string | null>(null);

async function fetchSocialStats() {
  const platform = props.button.widgetConfig?.socialPlatform || 'youtube';
  const apiKey = props.button.widgetConfig?.socialApiKey?.trim();
  const handle = props.button.widgetConfig?.socialHandle?.trim();
  if (platform === 'youtube' && apiKey && handle) {
    try {
      const param = handle.startsWith('UC')
        ? `id=${encodeURIComponent(handle)}`
        : `forHandle=${encodeURIComponent(handle.replace(/^@/, ''))}`;
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/channels?part=statistics&${param}&key=${encodeURIComponent(apiKey)}`,
      );
      const data = await res.json();
      const stats = data?.items?.[0]?.statistics;
      if (stats) {
        liveFollowers.value = Number(stats.subscriberCount || 0).toLocaleString('es-ES');
        liveViews.value = Number(stats.viewCount || 0).toLocaleString('es-ES');
      }
    } catch {
      // fallback
    }
  }
}

watch(
  () => [
    props.button.widgetType,
    props.button.widgetConfig?.socialPlatform,
    props.button.widgetConfig?.socialHandle,
    props.button.widgetConfig?.socialApiKey,
  ],
  ([type]) => {
    if (type === 'social') void fetchSocialStats();
  },
  { immediate: true },
);

const displayFollowers = computed(
  () => liveFollowers.value || props.button.widgetConfig?.socialFollowers || '12.4K',
);
const displayViews = computed(
  () => liveViews.value || props.button.widgetConfig?.socialViews || '348K vistas',
);

// --- 4. Google Calendar (iOS Calendar Card + optional .ics parser) ---
interface CalEvent {
  time: string;
  title: string;
  color: string;
}

const sampleEvents: CalEvent[] = [
  { time: '10:00', title: 'Revisión de diseño', color: 'bg-sky-400' },
  { time: '14:30', title: 'Grabación de video', color: 'bg-rose-400' },
  { time: '17:00', title: 'Llamada de equipo', color: 'bg-emerald-400' },
];
const calendarEvents = ref<CalEvent[]>(sampleEvents);

async function fetchCalendarIcs(url: string) {
  if (!url.trim()) {
    calendarEvents.value = sampleEvents;
    return;
  }
  try {
    const res = await fetch(url.trim());
    const text = await res.text();
    const events: CalEvent[] = [];
    const blocks = text.split('BEGIN:VEVENT').slice(1, 4);
    const colors = ['bg-sky-400', 'bg-rose-400', 'bg-emerald-400'];
    blocks.forEach((blk, idx) => {
      const sumMatch = blk.match(/SUMMARY:(.*)/);
      const dtMatch = blk.match(/DTSTART[^:]*:(\d{8}T(\d{2})(\d{2}))/);
      if (sumMatch) {
        events.push({
          time: dtMatch ? `${dtMatch[2]}:${dtMatch[3]}` : 'Hoy',
          title: sumMatch[1].trim(),
          color: colors[idx % colors.length],
        });
      }
    });
    if (events.length > 0) calendarEvents.value = events;
  } catch {
    calendarEvents.value = sampleEvents;
  }
}

watch(
  () => [props.button.widgetType, props.button.widgetConfig?.calendarIcsUrl],
  ([type, url]) => {
    if (type === 'calendar') void fetchCalendarIcs(String(url || ''));
  },
  { immediate: true },
);

// --- 5. Gmail / Mail (iOS Mail Card) ---
interface MailPreview {
  sender: string;
  subject: string;
  time: string;
  unread?: boolean;
}

const sampleMails: MailPreview[] = [
  { sender: 'GitHub', subject: 'Build completado en Kom', time: '09:41', unread: true },
  { sender: 'Google Cloud', subject: 'Resumen mensual de API', time: '08:15', unread: true },
  { sender: 'Equipo Diseño', subject: 'Assets finales listos', time: 'Ayer', unread: false },
];
const mailItems = ref<MailPreview[]>(sampleMails);
const unreadCount = computed(() => mailItems.value.filter((m) => m.unread).length || 2);

async function fetchGmailEndpoint(url: string) {
  if (!url.trim()) {
    mailItems.value = sampleMails;
    return;
  }
  try {
    const res = await fetch(url.trim());
    const data = await res.json();
    if (Array.isArray(data?.messages) && data.messages.length > 0) {
      mailItems.value = data.messages.slice(0, 3);
    }
  } catch {
    mailItems.value = sampleMails;
  }
}

watch(
  () => [props.button.widgetType, props.button.widgetConfig?.gmailEndpoint],
  ([type, url]) => {
    if (type === 'gmail') void fetchGmailEndpoint(String(url || ''));
  },
  { immediate: true },
);

// --- 6. Notes / Reminders (iOS Reminders Card) ---
const checkedNotes = ref<Record<number, boolean>>({});
const notesList = computed(() => {
  const items = props.button.widgetConfig?.notesItems;
  return items && items.length > 0 ? items : ['Revisar correos', 'Exportar video', 'Subir build'];
});
const toggleNote = (idx: number) => {
  checkedNotes.value[idx] = !checkedNotes.value[idx];
};

// --- 7. Embed URL normalization ---
const embedSrc = computed(() => {
  const raw = (props.button.widgetConfig?.embedUrl || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw);
    let ytId: string | null = null;
    if (u.hostname.includes('youtube.com') || u.hostname.includes('youtube-nocookie.com')) {
      if (u.searchParams.get('v')) ytId = u.searchParams.get('v');
      else if (u.pathname.startsWith('/shorts/')) ytId = u.pathname.split('/')[2] || null;
      else if (u.pathname.startsWith('/embed/')) ytId = u.pathname.split('/')[2] || null;
    } else if (u.hostname === 'youtu.be') {
      ytId = u.pathname.replace(/^\//, '').split('/')[0] || null;
    }
    if (ytId) {
      return `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&playsinline=1`;
    }
    return raw;
  } catch {
    return '';
  }
});

onMounted(() => {
  clockTimer = window.setInterval(() => {
    now.value = new Date();
  }, 1000);
  statsTimer = window.setInterval(() => {
    simCpu.value = Math.max(12, Math.min(92, simCpu.value + Math.round((Math.random() - 0.5) * 10)));
    simRam.value = Math.max(35, Math.min(88, simRam.value + Math.round((Math.random() - 0.5) * 4)));
  }, 2200);
  socialTimer = window.setInterval(() => {
    if (props.button.widgetType === 'social') void fetchSocialStats();
  }, 180000);
});

onUnmounted(() => {
  if (clockTimer !== null) clearInterval(clockTimer);
  if (statsTimer !== null) clearInterval(statsTimer);
  if (socialTimer !== null) clearInterval(socialTimer);
});
</script>

<template>
  <!-- 1. Clock & Date -->
  <div v-if="button.widgetType === 'clock'" class="flex flex-col items-center justify-center w-full h-full p-2">
    <span class="font-mono font-extrabold tracking-tight text-white leading-none text-2xl sm:text-3xl">
      {{ formattedTime }}
    </span>
    <span class="text-xs font-medium text-zinc-400 capitalize mt-1">
      {{ formattedDate }}
    </span>
  </div>

  <!-- 2. iPhone-style Animated Weather -->
  <div
    v-else-if="button.widgetType === 'weather'"
    class="relative w-full h-full overflow-hidden rounded-[inherit] flex flex-col justify-between p-2.5 text-left"
    :class="weatherBgClass"
  >
    <!-- Atmospheric CSS Animations -->
    <div v-if="weatherCategory === 'clear_day'" class="pointer-events-none absolute -top-4 -right-4 w-16 h-16 rounded-full bg-amber-300/35 blur-xl" />
    <div v-else-if="weatherCategory === 'clear_night'" class="pointer-events-none absolute inset-0 opacity-60">
      <span class="ios-star" style="top: 18%; left: 72%" />
      <span class="ios-star" style="top: 42%; left: 82%; animation-delay: 0.7s" />
      <span class="ios-star" style="top: 25%; left: 52%; animation-delay: 1.3s" />
    </div>
    <div v-else-if="weatherCategory === 'cloudy'" class="pointer-events-none absolute inset-0 overflow-hidden opacity-35">
      <div class="ios-cloud" style="top: 14%" />
      <div class="ios-cloud" style="top: 48%; animation-delay: 3s" />
    </div>
    <div v-else-if="weatherCategory === 'rain'" class="pointer-events-none absolute inset-0 overflow-hidden opacity-55">
      <span class="ios-raindrop" style="left: 20%" />
      <span class="ios-raindrop" style="left: 48%; animation-delay: 0.3s" />
      <span class="ios-raindrop" style="left: 76%; animation-delay: 0.6s" />
    </div>

    <div class="relative z-10 flex items-center justify-between gap-1">
      <span class="text-[clamp(10px,1.5vw,12px)] font-semibold text-white/95 truncate">
        {{ weatherCityName }}
      </span>
      <Icon :icon="weatherIcon" class="text-[clamp(14px,2.2vw,20px)] text-white shrink-0 drop-shadow" />
    </div>

    <div class="relative z-10 flex items-end justify-between gap-1">
      <span class="font-sans font-light tracking-tight text-[clamp(18px,3.6vw,30px)] text-white leading-none">
        {{ weatherTemp !== null ? `${weatherTemp}°` : weatherLoading ? '...' : '--°' }}
      </span>
      <div v-if="(button.colSpan ?? 1) >= 2" class="text-right leading-tight">
        <div class="text-[10px] font-medium text-white/90">{{ weatherConditionLabel }}</div>
        <div class="text-[9px] text-white/75">
          Máx {{ weatherMax ?? '--' }}° · Mín {{ weatherMin ?? '--' }}°
        </div>
      </div>
    </div>
  </div>

  <!-- 3. Compact Clock + iPhone Weather -->
  <div
    v-else-if="button.widgetType === 'clock_weather'"
    class="relative w-full h-full overflow-hidden rounded-[inherit] flex items-center justify-between gap-3 px-4 py-2"
    :class="weatherBgClass"
  >
    <div class="relative z-10 flex flex-col items-start min-w-0">
      <span class="font-mono font-extrabold tracking-tight text-white leading-none text-2xl sm:text-3xl">
        {{ formattedTime }}
      </span>
      <span class="text-[11px] font-medium text-white/80 capitalize mt-1 truncate">
        {{ formattedDate }}
      </span>
    </div>
    <div class="relative z-10 flex flex-col items-end shrink-0">
      <div class="flex items-center gap-1.5">
        <Icon :icon="weatherIcon" class="text-xl sm:text-2xl text-white drop-shadow" />
        <span class="font-sans font-semibold text-xl text-white">
          {{ weatherTemp !== null ? `${weatherTemp}°` : '--°' }}
        </span>
      </div>
      <span class="text-[10px] font-medium text-white/85">
        {{ weatherCityName }} · Sens. {{ weatherFeels ?? '--' }}°
      </span>
    </div>
  </div>

  <!-- 4. iOS Activity Circular Rings (CPU & RAM) -->
  <div
    v-else-if="button.widgetType === 'sys_stats'"
    class="w-full h-full flex items-center justify-around gap-2 px-3 py-2"
  >
    <div class="flex flex-col items-center gap-1">
      <div class="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
        <svg class="w-full h-full -rotate-90" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(56,189,248,0.18)" stroke-width="4" />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="#38bdf8"
            stroke-width="4"
            stroke-linecap="round"
            :stroke-dasharray="ringCirc"
            :stroke-dashoffset="cpuDashOffset"
            class="transition-all duration-500"
          />
        </svg>
        <span class="absolute text-[10px] font-mono font-bold text-white">{{ cpuPercent }}%</span>
      </div>
      <span class="text-[10px] font-semibold text-zinc-400">CPU</span>
    </div>

    <div class="flex flex-col items-center gap-1">
      <div class="relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center">
        <svg class="w-full h-full -rotate-90" viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="16" fill="none" stroke="rgba(52,211,153,0.18)" stroke-width="4" />
          <circle
            cx="20"
            cy="20"
            r="16"
            fill="none"
            stroke="#34d399"
            stroke-width="4"
            stroke-linecap="round"
            :stroke-dasharray="ringCirc"
            :stroke-dashoffset="ramDashOffset"
            class="transition-all duration-500"
          />
        </svg>
        <span class="absolute text-[10px] font-mono font-bold text-white">{{ ramPercent }}%</span>
      </div>
      <span class="text-[10px] font-semibold text-zinc-400">RAM</span>
    </div>
  </div>

  <!-- 5. Social Media Metrics -->
  <div
    v-else-if="button.widgetType === 'social'"
    class="w-full h-full flex items-center justify-between gap-3 px-3.5 py-2.5"
  >
    <div class="w-10 h-10 sm:w-12 sm:h-12 shrink-0 flex items-center justify-center">
      <StudioIcon v-if="socialMeta.icon.startsWith('studio:')" :name="socialMeta.icon" />
      <Icon v-else :icon="socialMeta.icon" width="100%" height="100%" :style="{ color: socialMeta.color }" />
    </div>
    <div class="flex flex-col items-end min-w-0">
      <span class="font-mono font-extrabold text-xl sm:text-2xl text-white leading-none truncate">
        {{ displayFollowers }}
      </span>
      <span class="text-[10px] font-semibold text-zinc-300 mt-1 truncate">
        {{ button.widgetConfig?.socialHandle || socialMeta.name }} · {{ displayViews }}
      </span>
    </div>
  </div>

  <!-- 6. iOS Google Calendar Card -->
  <div
    v-else-if="button.widgetType === 'calendar'"
    class="w-full h-full bg-[#16171d] p-3 flex flex-col justify-between text-left overflow-hidden rounded-[inherit]"
  >
    <div class="flex items-baseline justify-between border-b border-white/10 pb-1.5">
      <span class="text-[10px] font-bold uppercase tracking-wider text-rose-400">
        {{ weekdayShort }}
      </span>
      <span class="text-xl font-bold text-white leading-none">{{ dayNumber }}</span>
    </div>
    <div class="flex flex-col gap-1.5 mt-1.5 overflow-hidden">
      <div
        v-for="(ev, idx) in calendarEvents.slice(0, 3)"
        :key="idx"
        class="flex items-center gap-2 min-w-0"
      >
        <span class="w-1 h-3.5 rounded-full shrink-0" :class="ev.color" />
        <span class="text-[10px] font-mono text-zinc-400 shrink-0">{{ ev.time }}</span>
        <span class="text-[11px] font-medium text-zinc-100 truncate">{{ ev.title }}</span>
      </div>
    </div>
  </div>

  <!-- 7. iOS Gmail / Mail Card -->
  <div
    v-else-if="button.widgetType === 'gmail'"
    class="w-full h-full bg-[#16171d] p-3 flex flex-col justify-between text-left overflow-hidden rounded-[inherit]"
  >
    <div class="flex items-center justify-between border-b border-white/10 pb-1.5">
      <span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-white">
        <Icon icon="lucide:mail" class="text-xs text-sky-400" />
        Gmail
      </span>
      <span class="px-1.5 py-0.5 rounded-full bg-rose-500 text-[9px] font-bold text-white leading-none">
        {{ unreadCount }}
      </span>
    </div>
    <div class="flex flex-col gap-1.5 mt-1.5 overflow-hidden">
      <div
        v-for="(m, idx) in mailItems.slice(0, 3)"
        :key="idx"
        class="flex items-center justify-between gap-2 min-w-0"
      >
        <div class="flex items-center gap-1.5 min-w-0">
          <span
            class="h-1.5 w-1.5 rounded-full shrink-0"
            :class="m.unread ? 'bg-sky-400' : 'bg-transparent'"
          />
          <span class="text-[10px] font-semibold text-zinc-200 shrink-0">{{ m.sender }}</span>
          <span class="text-[10px] text-zinc-400 truncate">{{ m.subject }}</span>
        </div>
        <span class="text-[9px] text-zinc-500 shrink-0">{{ m.time }}</span>
      </div>
    </div>
  </div>

  <!-- 8. iOS Notes / Reminders Card -->
  <div
    v-else-if="button.widgetType === 'notes'"
    class="w-full h-full bg-[#16171d] p-3 flex flex-col justify-start gap-1.5 text-left overflow-hidden rounded-[inherit]"
    @pointerdown.stop
    @touchstart.stop
  >
    <div class="flex items-center gap-1.5 border-b border-white/10 pb-1">
      <Icon icon="lucide:check-circle-2" class="text-xs text-amber-400" />
      <span class="text-[11px] font-bold text-white">Recordatorios</span>
    </div>
    <div class="flex flex-col gap-1 overflow-y-auto cyber-scroll">
      <div
        v-for="(item, idx) in notesList.slice(0, 4)"
        :key="idx"
        class="flex items-center gap-2 text-[11px] cursor-pointer"
        @click.stop="toggleNote(idx)"
      >
        <span
          class="w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0"
          :class="checkedNotes[idx] ? 'bg-amber-400 border-amber-400 text-black' : 'border-zinc-500'"
        >
          <Icon v-if="checkedNotes[idx]" icon="lucide:check" class="text-[9px]" />
        </span>
        <span class="truncate" :class="checkedNotes[idx] ? 'line-through text-zinc-500' : 'text-zinc-200'">
          {{ item }}
        </span>
      </div>
    </div>
  </div>

  <!-- 9. Interactive KOM Mascot (90% full protagonism) -->
  <div v-else-if="button.widgetType === 'mascot'" class="flex items-center justify-center w-full h-full">
    <KomMascot :state="komAgent.state" :fluid="true" class="w-full h-full" />
  </div>

  <!-- 10. Photo / GIF -->
  <div v-else-if="button.widgetType === 'photo'" class="relative w-full h-full overflow-hidden rounded-[inherit]">
    <img
      v-if="button.widgetConfig?.imageUrl || button.icon?.startsWith('data:')"
      :src="button.widgetConfig?.imageUrl || button.icon"
      class="absolute inset-0 w-full h-full object-cover border-0"
      alt="Widget"
    />
    <div v-else class="w-full h-full flex flex-col items-center justify-center text-zinc-500 gap-1">
      <Icon icon="lucide:image" class="text-2xl" />
      <span class="text-[10px]">Sin imagen</span>
    </div>
  </div>

  <!-- 11. Mini Player / Web Embed -->
  <div
    v-else-if="button.widgetType === 'embed'"
    class="relative w-full h-full overflow-hidden rounded-[inherit] bg-black pointer-events-auto"
    style="width: 100%; height: 100%; position: relative;"
    @pointerdown.stop
    @touchstart.stop
    @mousedown.stop
  >
    <iframe
      v-if="embedSrc"
      :src="embedSrc"
      class="absolute inset-0 w-full h-full border-0 z-10 pointer-events-auto"
      style="position: absolute; inset: 0; width: 100%; height: 100%;"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowfullscreen
    />
    <div v-else class="w-full h-full flex flex-col items-center justify-center text-zinc-500 gap-1 p-2 text-center">
      <Icon icon="lucide:play-square" class="text-2xl" />
      <span class="text-[10px]">Pega una URL embebible</span>
    </div>
  </div>
</template>

<style scoped>
.ios-star {
  position: absolute;
  width: 2px;
  height: 2px;
  border-radius: 9999px;
  background: #ffffff;
  animation: iosTwinkle 2.4s ease-in-out infinite;
}

.ios-cloud {
  position: absolute;
  left: -30%;
  width: 55%;
  height: 18px;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.35);
  filter: blur(4px);
  animation: iosDrift 9s linear infinite;
}

.ios-raindrop {
  position: absolute;
  top: -15%;
  width: 1.5px;
  height: 12px;
  border-radius: 9999px;
  background: linear-gradient(180deg, transparent, rgba(186, 230, 253, 0.85));
  animation: iosRain 0.9s linear infinite;
}

@keyframes iosTwinkle {
  0%,
  100% {
    opacity: 0.25;
  }
  50% {
    opacity: 1;
  }
}

@keyframes iosDrift {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(260%);
  }
}

@keyframes iosRain {
  0% {
    transform: translateY(0);
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  100% {
    transform: translateY(130px);
    opacity: 0;
  }
}
</style>
