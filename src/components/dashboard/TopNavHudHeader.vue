<script setup lang="ts">
import { Icon } from '@iconify/vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      header: {
        logoAlt: 'Logo',
        appName: 'Android Stream Desk',
        tagline: 'Estudio de Control',
        wsLanIp: 'IP Local',
        copy: 'Copiar',
        copied: 'Copiado',
        devicesCount: '{count} conectado | {count} conectados',
        firewallGuide: 'Guía de Firewall y puertos',
        syncTitle: 'Sincronizar diseño con el dispositivo Android',
        sync: 'Sincronizar',
        settingsTitle: 'Ajustes del sistema y checklist',
        settings: 'Ajustes',
        listeningPort: 'Escuchando :{port}',
      },
    },
    en: {
      header: {
        logoAlt: 'Logo',
        appName: 'Android Stream Desk',
        tagline: 'Control Studio',
        wsLanIp: 'Local IP',
        copy: 'Copy',
        copied: 'Copied',
        devicesCount: '{count} connected',
        firewallGuide: 'Firewall & port guide',
        syncTitle: 'Sync layout to Android device',
        sync: 'Sync',
        settingsTitle: 'System Settings & Checklist',
        settings: 'Settings',
        listeningPort: 'Listening :{port}',
      },
    },
  },
});

defineProps<{
  serverIp: string;
  serverPort: number;
  activeConnectionsCount: number;
  listenerHealthBadge: {
    label: string;
    detail: string;
    icon: string;
    title: string;
    classes: string;
    iconClass: string;
  };
  webClientUrl: string;
  syncHint: string;
  copyHint: string;
  webCopyHint: string;
  wsBindError: any;
  webBindError: any;
  savedServerConfig: any;
}>();

const emit = defineEmits<{
  (e: 'copyAddress'): void;
  (e: 'copyWebClientUrl'): void;
  (e: 'syncLayout'): void;
  (e: 'openSettings'): void;
  (e: 'openGuide', topic: 'browser' | 'shortcut' | 'firewall'): void;
}>();
</script>

<template>
  <header
    class="h-14 shrink-0 bg-[#181A20]/90 backdrop-blur-xl border border-white/10 rounded-2xl px-4 flex items-center justify-between gap-3 shadow-lg"
  >
    <!-- Left: Brand -->
    <div class="flex items-center gap-3 min-w-0">
      <div
        class="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0"
      >
        <Icon icon="lucide:layout-grid" class="text-white text-lg" />
      </div>
      <div class="flex flex-col leading-tight truncate">
        <span class="text-sm font-bold tracking-tight text-white truncate">
          {{ t('header.appName') }}
        </span>
        <span class="text-[10px] font-medium text-zinc-400 tracking-wide">
          {{ t('header.tagline') }}
        </span>
      </div>
    </div>

    <!-- Center / Right: Status Pills & Actions -->
    <div class="flex items-center gap-2.5 flex-wrap justify-end">
      <!-- Server Status Pill -->
      <div
        class="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-semibold transition-colors"
        :class="
          wsBindError
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-300'
        "
        :title="listenerHealthBadge.title"
      >
        <span
          class="h-2 w-2 rounded-full shrink-0"
          :class="wsBindError ? 'bg-rose-400' : 'bg-emerald-400 animate-pulse'"
        ></span>
        <span>{{
          wsBindError
            ? listenerHealthBadge.label
            : t('header.listeningPort', { port: serverPort })
        }}</span>
        <button
          v-if="wsBindError || webBindError"
          type="button"
          class="ml-1 underline decoration-dotted text-rose-200 hover:text-white cursor-pointer"
          @click="emit('openGuide', 'firewall')"
        >
          {{ t('header.firewallGuide') }}
        </button>
      </div>

      <!-- Local IP + 1-Click Copy -->
      <div
        class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10"
      >
        <Icon icon="lucide:wifi" class="text-xs text-zinc-400 shrink-0" />
        <span class="font-mono text-xs font-semibold text-zinc-200">
          {{ serverIp }}<span class="text-zinc-500">:</span>{{ serverPort }}
        </span>
        <button
          type="button"
          class="ml-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-zinc-100 transition-colors cursor-pointer disabled:opacity-40"
          :disabled="serverIp === '—'"
          @click="emit('copyAddress')"
        >
          <Icon icon="lucide:copy" class="text-[11px]" />
          <span>{{ copyHint || t('header.copy') }}</span>
        </button>
      </div>

      <!-- Connected Devices Counter -->
      <div
        class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-medium"
        :class="activeConnectionsCount > 0 ? 'text-emerald-300' : 'text-zinc-400'"
      >
        <Icon icon="lucide:smartphone" class="text-xs shrink-0" />
        <span>{{ t('header.devicesCount', activeConnectionsCount) }}</span>
      </div>

      <!-- Sync Button -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm shadow-blue-600/25 transition-all cursor-pointer active:scale-[0.98]"
        :title="t('header.syncTitle')"
        @click="emit('syncLayout')"
      >
        <Icon icon="lucide:refresh-cw" class="text-xs" />
        <span>{{ syncHint || t('header.sync') }}</span>
      </button>

      <!-- Settings Button -->
      <button
        type="button"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold transition-all cursor-pointer active:scale-[0.98]"
        :title="t('header.settingsTitle')"
        @click="emit('openSettings')"
      >
        <Icon icon="lucide:settings" class="text-xs" />
        <span class="hidden md:inline">{{ t('header.settings') }}</span>
      </button>
    </div>
  </header>
</template>
