<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useLayoutStore } from '../../stores/layout';
import type { ButtonConfig } from '../../types';
import { Icon } from '@iconify/vue';
import { maskPairingToken } from '../../lib/pairingToken';

const props = defineProps<{
  selectedButtonId: string | null;
  serverIp: string;
  serverPort: number;
  apkConnectPayload: string;
  apkConnectQrSvg: string;
  webClientUrl: string;
  webClientQrSvg: string;
  wsBindError: any;
  webBindError: any;
  savedServerConfig: any;
  activeConnectionsCount: number;
  clientDeviceName?: string;
}>();

const emit = defineEmits<{
  (e: 'update:selectedButtonId', id: string | null): void;
  (e: 'openZoomModal', title: string, payload: string, svg: string): void;
  (e: 'openGuideCenter', topic: 'browser' | 'shortcut' | 'firewall'): void;
}>();

const layoutStore = useLayoutStore();

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      pages: {
        title: 'Páginas',
        newPage: 'Nueva página',
        pageNumber: 'Página {number}',
        removePage: 'Eliminar página',
      },
      grid: {
        title: 'Tamaño de grilla',
        rows: 'Filas',
        cols: 'Columnas',
      },
      devices: {
        title: 'Dispositivos y QR',
        connected: 'Conectados: {count}',
        noDevice: 'Esperando conexión desde Android',
        apkTab: 'App Android',
        webTab: 'Navegador',
        copy: 'Copiar',
        copied: 'Copiado',
        zoomQr: 'Ampliar QR',
        apkModalTitle: 'Conexión App Android',
        webModalTitle: 'Conexión Web LAN',
        notReady: 'No disponible',
        bindError: 'Error de puerto',
        webDisabled: 'Cliente web desactivado en Ajustes',
      },
    },
    en: {
      pages: {
        title: 'Pages',
        newPage: 'New page',
        pageNumber: 'Page {number}',
        removePage: 'Remove page',
      },
      grid: {
        title: 'Grid Size',
        rows: 'Rows',
        cols: 'Columns',
      },
      devices: {
        title: 'Devices & QR',
        connected: 'Connected: {count}',
        noDevice: 'Waiting for Android connection',
        apkTab: 'Android App',
        webTab: 'Browser',
        copy: 'Copy',
        copied: 'Copied',
        zoomQr: 'Zoom QR',
        apkModalTitle: 'Android App Connection',
        webModalTitle: 'Web Client LAN',
        notReady: 'Not ready',
        bindError: 'Bind error',
        webDisabled: 'Web client disabled in Settings',
      },
    },
  },
});

const activeQrTab = ref<'apk' | 'web'>('apk');
const apkCopyHint = ref('');
const webCopyHint = ref('');

const updateGridDimensions = (type: 'rows' | 'cols', delta: number) => {
  let newRows = layoutStore.layout.rows;
  let newCols = layoutStore.layout.cols;

  if (type === 'rows') newRows = Math.max(2, Math.min(6, newRows + delta));
  if (type === 'cols') newCols = Math.max(2, Math.min(8, newCols + delta));

  const totalButtonsNeeded = newRows * newCols;
  const currentButtons = [...layoutStore.currentButtons];
  const newButtons: ButtonConfig[] = [];

  for (let i = 0; i < totalButtonsNeeded; i++) {
    if (currentButtons[i]) {
      newButtons.push(currentButtons[i]);
    } else {
      newButtons.push({
        id: `btn_${Date.now()}_${i}`,
        label: `Botón ${i + 1}`,
        icon: 'mdi:button',
        backgroundColor: '#181a20',
        actionType: 'shortcut',
        shortcutValue: 'Ctrl+F1',
      });
    }
  }

  layoutStore.resizeGrid(newRows, newCols, newButtons);

  if (props.selectedButtonId && !newButtons.some((b) => b.id === props.selectedButtonId)) {
    emit('update:selectedButtonId', null);
  }
};

const copyApkConnectPayload = async () => {
  if (!props.apkConnectPayload) return;
  try {
    await navigator.clipboard.writeText(props.apkConnectPayload);
    apkCopyHint.value = t('devices.copied');
    setTimeout(() => (apkCopyHint.value = ''), 1500);
  } catch (_) {}
};

const copyWebClientUrl = async () => {
  if (!props.webClientUrl) return;
  try {
    await navigator.clipboard.writeText(props.webClientUrl);
    webCopyHint.value = t('devices.copied');
    setTimeout(() => (webCopyHint.value = ''), 1500);
  } catch (_) {}
};
</script>

<template>
  <aside
    class="w-72 shrink-0 bg-[#181A20]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col gap-5 overflow-y-auto cyber-scroll shadow-xl"
  >
    <!-- 1. Pages / Profiles -->
    <div class="flex flex-col gap-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Icon icon="lucide:layers" class="text-xs text-zinc-400" />
          <h2 class="cyber-section-title">{{ t('pages.title') }}</h2>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 border border-blue-500/30 text-blue-300 text-[11px] font-semibold transition-colors cursor-pointer"
          @click="layoutStore.addPage()"
        >
          <Icon icon="lucide:plus" class="text-xs" />
          <span>{{ t('pages.newPage') }}</span>
        </button>
      </div>

      <div v-if="layoutStore.layout.pages" class="flex flex-col gap-1.5">
        <div
          v-for="(page, idx) in layoutStore.layout.pages"
          :key="page.id"
          class="group flex items-center justify-between gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer"
          :class="
            layoutStore.currentPageIndex === idx
              ? 'bg-white/10 border-white/20 text-white shadow-sm'
              : 'bg-[#0B0C0F]/50 border-white/5 text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
          "
          @click="layoutStore.setPage(idx)"
        >
          <div class="flex items-center gap-2 min-w-0 flex-1">
            <span
              class="h-1.5 w-1.5 rounded-full shrink-0"
              :class="layoutStore.currentPageIndex === idx ? 'bg-blue-400' : 'bg-zinc-600'"
            ></span>
            <input
              v-if="page.name !== undefined"
              :value="page.name"
              class="bg-transparent border-none text-xs font-semibold focus:outline-none p-0 w-full truncate"
              :class="layoutStore.currentPageIndex === idx ? 'text-white' : 'text-zinc-300'"
              @input="layoutStore.renamePage(idx, ($event.target as HTMLInputElement).value)"
              @click.stop
            />
            <span v-else class="text-xs font-semibold truncate">
              {{ t('pages.pageNumber', { number: idx + 1 }) }}
            </span>
          </div>

          <button
            v-if="layoutStore.layout.pages.length > 1"
            type="button"
            class="opacity-0 group-hover:opacity-100 p-1 rounded-md hover:bg-rose-500/20 text-zinc-500 hover:text-rose-300 transition-all cursor-pointer"
            :title="t('pages.removePage')"
            @click.stop="layoutStore.removePage(idx)"
          >
            <Icon icon="lucide:trash-2" class="text-xs" />
          </button>
        </div>
      </div>
    </div>

    <!-- 2. Compact Grid Rows & Cols -->
    <div class="border-t border-white/10 pt-4 flex flex-col gap-2.5">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:grid-3x3" class="text-xs text-zinc-400" />
        <h2 class="cyber-section-title">{{ t('grid.title') }}</h2>
      </div>

      <div class="grid grid-cols-2 gap-2.5">
        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold text-zinc-400">{{ t('grid.rows') }}</span>
          <div class="cyber-stepper flex items-center justify-between p-1">
            <button
              type="button"
              class="cyber-stepper-btn w-7 h-7 flex items-center justify-center text-sm font-semibold"
              @click="updateGridDimensions('rows', -1)"
            >
              <Icon icon="lucide:minus" class="text-xs" />
            </button>
            <span class="font-mono text-xs font-bold text-white">{{ layoutStore.layout.rows }}</span>
            <button
              type="button"
              class="cyber-stepper-btn w-7 h-7 flex items-center justify-center text-sm font-semibold"
              @click="updateGridDimensions('rows', 1)"
            >
              <Icon icon="lucide:plus" class="text-xs" />
            </button>
          </div>
        </div>

        <div class="flex flex-col gap-1">
          <span class="text-[10px] font-semibold text-zinc-400">{{ t('grid.cols') }}</span>
          <div class="cyber-stepper flex items-center justify-between p-1">
            <button
              type="button"
              class="cyber-stepper-btn w-7 h-7 flex items-center justify-center text-sm font-semibold"
              @click="updateGridDimensions('cols', -1)"
            >
              <Icon icon="lucide:minus" class="text-xs" />
            </button>
            <span class="font-mono text-xs font-bold text-white">{{ layoutStore.layout.cols }}</span>
            <button
              type="button"
              class="cyber-stepper-btn w-7 h-7 flex items-center justify-center text-sm font-semibold"
              @click="updateGridDimensions('cols', 1)"
            >
              <Icon icon="lucide:plus" class="text-xs" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. Connected Devices & Quick QR Access -->
    <div class="border-t border-white/10 pt-4 flex flex-col gap-3 mt-auto">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Icon icon="lucide:qr-code" class="text-xs text-zinc-400" />
          <h2 class="cyber-section-title">{{ t('devices.title') }}</h2>
        </div>
        <span
          class="text-[10px] font-semibold px-2 py-0.5 rounded-full"
          :class="
            activeConnectionsCount > 0
              ? 'bg-emerald-500/15 text-emerald-300'
              : 'bg-white/5 text-zinc-400'
          "
        >
          {{ t('devices.connected', { count: activeConnectionsCount }) }}
        </span>
      </div>

      <!-- Connected Device Chip -->
      <div
        class="px-3 py-2 rounded-xl bg-[#0B0C0F]/60 border border-white/10 flex items-center gap-2 text-xs"
      >
        <Icon
          icon="lucide:smartphone"
          class="text-sm shrink-0"
          :class="activeConnectionsCount > 0 ? 'text-emerald-400' : 'text-zinc-500'"
        />
        <span class="truncate text-zinc-300">
          {{ clientDeviceName || t('devices.noDevice') }}
        </span>
      </div>

      <!-- QR Mode Switch -->
      <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0C0F]/70 border border-white/10">
        <button
          type="button"
          class="py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer"
          :class="
            activeQrTab === 'apk'
              ? 'bg-white/10 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          "
          @click="activeQrTab = 'apk'"
        >
          {{ t('devices.apkTab') }}
        </button>
        <button
          type="button"
          class="py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer"
          :class="
            activeQrTab === 'web'
              ? 'bg-white/10 text-white'
              : 'text-zinc-400 hover:text-zinc-200'
          "
          @click="activeQrTab = 'web'"
        >
          {{ t('devices.webTab') }}
        </button>
      </div>

      <!-- APK QR -->
      <div v-if="activeQrTab === 'apk'" class="flex flex-col items-center gap-2.5">
        <button
          v-if="apkConnectQrSvg"
          type="button"
          class="p-2.5 bg-white rounded-2xl shadow-md hover:scale-[1.02] transition-transform cursor-pointer"
          :title="t('devices.zoomQr')"
          @click="emit('openZoomModal', t('devices.apkModalTitle'), apkConnectPayload, apkConnectQrSvg)"
          v-html="apkConnectQrSvg"
        />
        <div
          v-else
          class="w-32 h-32 rounded-2xl bg-[#0B0C0F] border border-white/10 flex items-center justify-center text-[11px] text-zinc-500 text-center px-3"
        >
          {{ wsBindError ? t('devices.bindError') : t('devices.notReady') }}
        </div>

        <div class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#0B0C0F]/60 border border-white/10">
          <span class="font-mono text-[10px] text-zinc-400 truncate">
            {{ apkConnectPayload ? maskPairingToken(apkConnectPayload) : '—' }}
          </span>
          <button
            type="button"
            class="text-[10px] font-semibold text-blue-400 hover:text-blue-300 shrink-0 cursor-pointer"
            @click="copyApkConnectPayload"
          >
            {{ apkCopyHint || t('devices.copy') }}
          </button>
        </div>
      </div>

      <!-- Web QR -->
      <div v-else class="flex flex-col items-center gap-2.5">
        <button
          v-if="webClientQrSvg"
          type="button"
          class="p-2.5 bg-white rounded-2xl shadow-md hover:scale-[1.02] transition-transform cursor-pointer"
          :title="t('devices.zoomQr')"
          @click="emit('openZoomModal', t('devices.webModalTitle'), webClientUrl, webClientQrSvg)"
          v-html="webClientQrSvg"
        />
        <div
          v-else
          class="w-32 h-32 rounded-2xl bg-[#0B0C0F] border border-white/10 flex items-center justify-center text-[11px] text-zinc-500 text-center px-3"
        >
          {{ savedServerConfig?.webEnabled ? t('devices.notReady') : t('devices.webDisabled') }}
        </div>

        <div class="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#0B0C0F]/60 border border-white/10">
          <span class="font-mono text-[10px] text-zinc-400 truncate">
            {{ webClientUrl ? maskPairingToken(webClientUrl) : '—' }}
          </span>
          <button
            type="button"
            class="text-[10px] font-semibold text-blue-400 hover:text-blue-300 shrink-0 cursor-pointer"
            @click="copyWebClientUrl"
          >
            {{ webCopyHint || t('devices.copy') }}
          </button>
        </div>
      </div>
    </div>
  </aside>
</template>
