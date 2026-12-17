<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon } from '@iconify/vue';
import type { ThemeName } from '../../lib/themes';
import { i18n, setLocale, type SupportedLocale } from '../../i18n';
import {
  getGroqApiKey,
  setGroqApiKey,
  getKomAiModel,
  setKomAiModel,
  type KomAiModel,
} from '../../lib/komAi';
import {
  getSpanishVoices,
  getSelectedVoiceUri,
  setSelectedVoiceUri,
  speakText,
} from '../../lib/komVoice';
import { useKomAgentStore } from '../../stores/komAgent';

type SettingsTabId = 'general' | 'connection' | 'backup';

const props = defineProps<{
  modelValue: boolean;
  serverIp: string;
  serverPort: number;
  wsReady: boolean;
  runningWsPort: number | null;
  webReady: boolean;
  webClientUrl: string;
  webClientQrSvg: string;
  pairingRotating: boolean;
  pairingError: string;
  savedServerConfig: any;
  usbBridgeStatus?: any;
  usbPolicySaving?: boolean;
  activeTheme: ThemeName;
  autostartOn: boolean;
  autostartLoading: boolean;
  serverConfigDraft: {
    wsPort: string;
    webEnabled: boolean;
    webPort: string;
    loopbackOnly: boolean;
  };
  serverConfigSaving: boolean;
  serverConfigError: string;
  serverConfigValidationError: string;
  hasPendingServerChanges: boolean;
  networkSettingsBadgeText: string;
  canSaveServerConfig: boolean;
  serverConfigSaveHint: string;
  appVersion: string;
  isMac: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void;
  (e: 'setTheme', name: ThemeName): void;
  (e: 'toggleAutostart'): void;
  (e: 'updateUsbPolicy', policy: { allowedDevices: string[]; autoInstall: boolean }): void;
  (e: 'saveNetworkSettingsAndRelaunch'): void;
  (e: 'copyWebClientUrl'): void;
  (e: 'rotatePairingToken'): void;
  (e: 'openZoomModal', title: string, payload: string, svg: string): void;
  (e: 'openImageZoom', title: string, src: string): void;
  (e: 'openAccessibilitySettings'): void;
  (e: 'handleExport'): void;
  (e: 'triggerImport'): void;
  (e: 'openExternalLink', url: string): void;
}>();

const activeTab = ref<SettingsTabId>('general');
const komAgent = useKomAgentStore();
const groqKeyDraft = ref(getGroqApiKey());
const komModel = ref<KomAiModel>(getKomAiModel());
const spanishVoices = ref<SpeechSynthesisVoice[]>([]);
const selectedVoiceUri = ref(getSelectedVoiceUri());

const refreshVoices = () => {
  spanishVoices.value = getSpanishVoices();
};

onMounted(() => {
  refreshVoices();
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.onvoiceschanged = refreshVoices;
  }
});

const saveGroqKey = () => {
  setGroqApiKey(groqKeyDraft.value);
};

const onModelChange = () => {
  setKomAiModel(komModel.value);
};

const onVoiceChange = () => {
  setSelectedVoiceUri(selectedVoiceUri.value);
};

const testKomVoice = () => {
  speakText(
    'Hola, soy KOM y estoy listo para ayudarte.',
    {
      onStart: () => {
        komAgent.state = 'speaking';
      },
      onEnd: () => {
        komAgent.state = 'idle';
      },
      onError: () => {
        komAgent.state = 'idle';
      },
    },
    true,
  );
};
const activeLocale = computed<SupportedLocale>({
  get: () => i18n.global.locale.value as SupportedLocale,
  set: (value) => setLocale(value),
});

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      modal: {
        title: 'Ajustes de KOM',
        subtitle: 'Preferencias del sistema, conexión y respaldo',
        close: 'Cerrar',
      },
      tabs: {
        general: 'General',
        connection: 'Conexión',
        backup: 'Respaldo',
      },
      general: {
        autostartTitle: 'Iniciar con Windows',
        autostartDesc: 'Abre KOM automáticamente al encender tu equipo.',
        enabled: 'Activado',
        disabled: 'Desactivado',
        languageTitle: 'Idioma de la interfaz',
        languageDesc: 'Selecciona el idioma de KOM.',
        langEs: 'Español',
        langEn: 'Inglés (English)',
        themeTitle: 'Tema visual',
        themeDesc: 'Elige la apariencia de la consola.',
        themeDarkStudio: 'Estudio Oscuro',
        themePureBlack: 'Negro Puro',
      },
      connection: {
        ipTitle: 'Dirección IP local y puerto',
        qrTitle: 'Código QR de conexión rápida',
        qrHint: 'Escanea este código desde tu celular o amplíalo para conectar por Wi-Fi.',
        zoomQr: 'Ampliar QR',
        reconnectTitle: 'Renovar código de emparejamiento',
        reconnectDesc: 'Genera un nuevo token y desconecta dispositivos antiguos si es necesario.',
        reconnectBtn: 'Reconectar / Renovar token',
        rotating: 'Renovando...',
        advancedSummary: 'Configuración avanzada de red',
        wsPort: 'Puerto WebSocket',
        webClient: 'Cliente Web HTTP (Navegador)',
        webPort: 'Puerto HTTP',
        listenScope: 'Solo localhost / USB (127.0.0.1)',
        listenScopeHint: 'Actívalo únicamente si usas túnel USB ADB en lugar de Wi-Fi.',
        saveAndRestart: 'Guardar y reiniciar KOM',
        saving: 'Guardando...',
      },
      backup: {
        title: 'Copia de seguridad del diseño',
        desc: 'Exporta o importa tus páginas, botones, íconos y atajos en formato JSON.',
        exportBtn: 'Exportar .json',
        importBtn: 'Importar .json',
        creditsTitle: 'Créditos y Licencia',
        creditsBody:
          'KOM es un fork personalizado de Android Stream Desk (creado por @aniadev), rediseñado con estética Studio y traducción íntegra al español.',
        licenseLabel: 'Licencia: Apache-2.0 · Versión {version}',
        repoBtn: 'Ver repositorio original',
      },
    },
    en: {
      modal: {
        title: 'KOM Settings',
        subtitle: 'System preferences, connection, and backup',
        close: 'Close',
      },
      tabs: {
        general: 'General',
        connection: 'Connection',
        backup: 'Backup',
      },
      general: {
        autostartTitle: 'Start with system',
        autostartDesc: 'Launch KOM automatically on startup.',
        enabled: 'Enabled',
        disabled: 'Disabled',
        languageTitle: 'Interface language',
        languageDesc: 'Choose KOM display language.',
        langEs: 'Spanish (Español)',
        langEn: 'English',
        themeTitle: 'Theme',
        themeDesc: 'Choose console appearance.',
        themeDarkStudio: 'Dark Studio',
        themePureBlack: 'Pure Black',
      },
      connection: {
        ipTitle: 'Local IP & Port',
        qrTitle: 'Quick Connect QR Code',
        qrHint: 'Scan this code from your phone or zoom in to connect over Wi-Fi.',
        zoomQr: 'Zoom QR',
        reconnectTitle: 'Rotate pairing token',
        reconnectDesc: 'Generates a fresh pairing code and invalidates old sessions.',
        reconnectBtn: 'Reconnect / Rotate token',
        rotating: 'Rotating...',
        advancedSummary: 'Advanced network settings',
        wsPort: 'WebSocket Port',
        webClient: 'HTTP Web Client',
        webPort: 'HTTP Port',
        listenScope: 'Loopback / USB only (127.0.0.1)',
        listenScopeHint: 'Enable only when using ADB USB reverse instead of Wi-Fi.',
        saveAndRestart: 'Save & restart KOM',
        saving: 'Saving...',
      },
      backup: {
        title: 'Layout Backup',
        desc: 'Export or import your pages, buttons, icons, and shortcuts as JSON.',
        exportBtn: 'Export .json',
        importBtn: 'Import .json',
        creditsTitle: 'Credits & License',
        creditsBody:
          'KOM is a custom fork of Android Stream Desk (by @aniadev), redesigned with a Studio hardware aesthetic.',
        licenseLabel: 'License: Apache-2.0 · Version {version}',
        repoBtn: 'View upstream repository',
      },
    },
  },
});
</script>

<template>
  <transition name="fade">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 cursor-default"
      @click.self="emit('update:modelValue', false)"
    >
      <div
        class="w-[640px] max-w-full max-h-[88vh] bg-[#181A20] border border-white/10 rounded-2xl flex flex-col overflow-hidden shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        <!-- Header -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 class="text-sm font-bold text-white">{{ t('modal.title') }}</h2>
            <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('modal.subtitle') }}</p>
          </div>
          <button
            type="button"
            class="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer transition-colors"
            :title="t('modal.close')"
            @click="emit('update:modelValue', false)"
          >
            <Icon icon="lucide:x" class="text-sm" />
          </button>
        </div>

        <!-- 3 Clean Tabs -->
        <div class="px-6 pt-4">
          <div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0C0F] border border-white/10">
            <button
              v-for="tab in ([
                { id: 'general', label: t('tabs.general'), icon: 'lucide:sliders-horizontal' },
                { id: 'connection', label: t('tabs.connection'), icon: 'lucide:wifi' },
                { id: 'backup', label: t('tabs.backup'), icon: 'lucide:archive' },
              ] as const)"
              :key="tab.id"
              type="button"
              class="py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              :class="
                activeTab === tab.id ? 'bg-white/12 text-white' : 'text-zinc-400 hover:text-zinc-200'
              "
              @click="activeTab = tab.id"
            >
              <Icon :icon="tab.icon" class="text-xs" />
              <span>{{ tab.label }}</span>
            </button>
          </div>
        </div>

        <!-- Body -->
        <div class="p-6 overflow-y-auto cyber-scroll flex flex-col gap-4">
          <!-- TAB 1: GENERAL -->
          <template v-if="activeTab === 'general'">
            <!-- Autostart -->
            <div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10">
              <div>
                <h3 class="text-xs font-semibold text-white">{{ t('general.autostartTitle') }}</h3>
                <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('general.autostartDesc') }}</p>
              </div>
              <button
                type="button"
                :disabled="autostartLoading"
                class="px-3.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors disabled:opacity-50"
                :class="
                  autostartOn
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                "
                @click="emit('toggleAutostart')"
              >
                {{ autostartOn ? t('general.enabled') : t('general.disabled') }}
              </button>
            </div>

            <!-- Language -->
            <div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10">
              <div>
                <h3 class="text-xs font-semibold text-white">{{ t('general.languageTitle') }}</h3>
                <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('general.languageDesc') }}</p>
              </div>
              <select
                v-model="activeLocale"
                class="cyber-select px-3 py-1.5 text-xs font-medium"
              >
                <option value="es">{{ t('general.langEs') }}</option>
                <option value="en">{{ t('general.langEn') }}</option>
              </select>
            </div>

            <!-- Simple Theme Selector (2 options) -->
            <div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10">
              <div>
                <h3 class="text-xs font-semibold text-white">{{ t('general.themeTitle') }}</h3>
                <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('general.themeDesc') }}</p>
              </div>
              <div class="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
                  :class="
                    activeTheme === 'cyber'
                      ? 'bg-blue-600/25 border-blue-500/50 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:text-zinc-200'
                  "
                  @click="emit('setTheme', 'cyber')"
                >
                  {{ t('general.themeDarkStudio') }}
                </button>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
                  :class="
                    activeTheme === 'midnight'
                      ? 'bg-blue-600/25 border-blue-500/50 text-white'
                      : 'bg-white/5 border-white/10 text-zinc-400 hover:text-zinc-200'
                  "
                  @click="emit('setTheme', 'midnight')"
                >
                  {{ t('general.themePureBlack') }}
                </button>
              </div>
            </div>

            <!-- Agente KOM (IA y Voz) -->
            <div class="p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10 flex flex-col gap-3">
              <div class="flex items-center justify-between">
                <div>
                  <h3 class="text-xs font-semibold text-white">Agente KOM (IA y Voz)</h3>
                  <p class="text-[11px] text-zinc-400 mt-0.5">
                    Conecta con Groq gratis y configura la voz nativa en español.
                  </p>
                </div>
                <button
                  type="button"
                  class="px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors"
                  :class="
                    komAgent.voiceEnabled
                      ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-white/5 border-white/10 text-zinc-300'
                  "
                  @click="komAgent.setVoice(!komAgent.voiceEnabled)"
                >
                  {{ komAgent.voiceEnabled ? 'Voz activa' : 'Silenciada' }}
                </button>
              </div>

              <div class="flex flex-col gap-1.5">
                <div class="flex items-center justify-between">
                  <label class="text-[11px] font-medium text-zinc-300">Groq API Key</label>
                  <button
                    type="button"
                    class="text-[10px] text-blue-400 hover:underline cursor-pointer"
                    @click="emit('openExternalLink', 'https://console.groq.com/keys')"
                  >
                    Obtener clave gratis en console.groq.com/keys
                  </button>
                </div>
                <input
                  v-model="groqKeyDraft"
                  type="password"
                  placeholder="gsk_..."
                  class="w-full px-3 py-2 rounded-xl bg-[#181A20] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500/60"
                  @input="saveGroqKey"
                />
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div class="flex flex-col gap-1">
                  <label class="text-[11px] font-medium text-zinc-400">Modelo IA</label>
                  <select
                    v-model="komModel"
                    class="cyber-select px-3 py-1.5 text-xs"
                    @change="onModelChange"
                  >
                    <option value="llama-3.1-8b-instant">Llama 3.1 8B (Rápido)</option>
                    <option value="llama-3.3-70b-versatile">Llama 3.3 70B (Versátil)</option>
                  </select>
                </div>

                <div class="flex flex-col gap-1">
                  <label class="text-[11px] font-medium text-zinc-400">Voz en español</label>
                  <div class="flex items-center gap-1.5">
                    <select
                      v-model="selectedVoiceUri"
                      class="cyber-select flex-1 min-w-0 px-2.5 py-1.5 text-xs"
                      @change="onVoiceChange"
                    >
                      <option value="">Automática (es)</option>
                      <option v-for="v in spanishVoices" :key="v.voiceURI" :value="v.voiceURI">
                        {{ v.name }} ({{ v.lang }})
                      </option>
                    </select>
                    <button
                      type="button"
                      class="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                      @click="testKomVoice"
                    >
                      Probar voz
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </template>

          <!-- TAB 2: CONNECTION -->
          <template v-else-if="activeTab === 'connection'">
            <!-- IP & Large QR -->
            <div class="p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10 flex items-center justify-between gap-4">
              <div class="flex flex-col gap-1.5">
                <span class="text-[11px] font-semibold text-zinc-400">{{ t('connection.ipTitle') }}</span>
                <span class="font-mono text-base font-bold text-white">
                  {{ serverIp }}:{{ runningWsPort || serverPort }}
                </span>
                <p class="text-[11px] text-zinc-400 max-w-xs">{{ t('connection.qrHint') }}</p>
              </div>

              <button
                v-if="webClientQrSvg"
                type="button"
                class="p-2.5 bg-white rounded-2xl shadow-md hover:scale-105 transition-transform cursor-pointer shrink-0"
                :title="t('connection.zoomQr')"
                @click="emit('openZoomModal', 'KOM', webClientUrl, webClientQrSvg)"
                v-html="webClientQrSvg"
              />
            </div>

            <!-- Reconnect / Rotate Token -->
            <div class="flex items-center justify-between gap-4 p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10">
              <div>
                <h3 class="text-xs font-semibold text-white">{{ t('connection.reconnectTitle') }}</h3>
                <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('connection.reconnectDesc') }}</p>
                <p v-if="pairingError" class="text-[11px] text-rose-400 mt-1">{{ pairingError }}</p>
              </div>
              <button
                type="button"
                :disabled="pairingRotating"
                class="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer shrink-0 disabled:opacity-50"
                @click="emit('rotatePairingToken')"
              >
                {{ pairingRotating ? t('connection.rotating') : t('connection.reconnectBtn') }}
              </button>
            </div>

            <!-- Collapsed Advanced Network Settings -->
            <details class="rounded-xl bg-[#0B0C0F]/70 border border-white/10 p-4">
              <summary class="text-xs font-semibold text-zinc-200 cursor-pointer select-none">
                {{ t('connection.advancedSummary') }}
              </summary>

              <div class="mt-4 flex flex-col gap-3 border-t border-white/10 pt-3">
                <div class="grid grid-cols-2 gap-3">
                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-medium text-zinc-400">{{ t('connection.wsPort') }}</label>
                    <input
                      v-model="serverConfigDraft.wsPort"
                      type="text"
                      class="px-3 py-1.5 rounded-xl bg-[#181A20] border border-white/10 text-xs font-mono text-white"
                    />
                  </div>
                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-medium text-zinc-400">{{ t('connection.webPort') }}</label>
                    <input
                      v-model="serverConfigDraft.webPort"
                      type="text"
                      :disabled="!serverConfigDraft.webEnabled"
                      class="px-3 py-1.5 rounded-xl bg-[#181A20] border border-white/10 text-xs font-mono text-white disabled:opacity-40"
                    />
                  </div>
                </div>

                <label class="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                  <span>{{ t('connection.webClient') }}</span>
                  <input v-model="serverConfigDraft.webEnabled" type="checkbox" class="accent-blue-500" />
                </label>

                <label class="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                  <div>
                    <span>{{ t('connection.listenScope') }}</span>
                    <p class="text-[10px] text-zinc-500">{{ t('connection.listenScopeHint') }}</p>
                  </div>
                  <input v-model="serverConfigDraft.loopbackOnly" type="checkbox" class="accent-blue-500" />
                </label>

                <p v-if="serverConfigValidationError || serverConfigError" class="text-[11px] text-rose-400">
                  {{ serverConfigValidationError || serverConfigError }}
                </p>

                <button
                  type="button"
                  :disabled="!canSaveServerConfig || serverConfigSaving"
                  class="py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white cursor-pointer disabled:opacity-40"
                  @click="emit('saveNetworkSettingsAndRelaunch')"
                >
                  {{ serverConfigSaving ? t('connection.saving') : t('connection.saveAndRestart') }}
                </button>
              </div>
            </details>
          </template>

          <!-- TAB 3: BACKUP & CREDITS -->
          <template v-else>
            <div class="p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10 flex flex-col gap-3">
              <div>
                <h3 class="text-xs font-semibold text-white">{{ t('backup.title') }}</h3>
                <p class="text-[11px] text-zinc-400 mt-0.5">{{ t('backup.desc') }}</p>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  class="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                  @click="emit('handleExport')"
                >
                  <Icon icon="lucide:download" class="text-xs" />
                  <span>{{ t('backup.exportBtn') }}</span>
                </button>
                <button
                  type="button"
                  class="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  @click="emit('triggerImport')"
                >
                  <Icon icon="lucide:upload" class="text-xs" />
                  <span>{{ t('backup.importBtn') }}</span>
                </button>
              </div>
            </div>

            <div class="p-4 rounded-xl bg-[#0B0C0F]/70 border border-white/10 flex flex-col gap-2">
              <h3 class="text-xs font-semibold text-white">{{ t('backup.creditsTitle') }}</h3>
              <p class="text-[11px] text-zinc-400 leading-relaxed">{{ t('backup.creditsBody') }}</p>
              <div class="flex items-center justify-between pt-2 border-t border-white/10">
                <span class="text-[10px] font-mono text-zinc-500">
                  {{ t('backup.licenseLabel', { version: appVersion }) }}
                </span>
                <button
                  type="button"
                  class="text-[11px] font-semibold text-blue-400 hover:underline cursor-pointer"
                  @click="emit('openExternalLink', 'https://github.com/aniadev/android-stream-desk')"
                >
                  {{ t('backup.repoBtn') }}
                </button>
              </div>
            </div>
          </template>
        </div>
      </div>
    </div>
  </transition>
</template>
