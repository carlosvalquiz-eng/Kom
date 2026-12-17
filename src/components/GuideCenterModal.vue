<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Icon } from '@iconify/vue';

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      guide: {
        title: 'Centro de ayuda',
        subtitle: 'Configuración de red, accesos directos y comandos rápidos',
        close: 'Cerrar',
        nav: {
          browser: 'Abrir navegador web',
          shortcut: 'Pegar acceso directo (.lnk)',
          firewall: 'Firewall y puertos',
        },
        browser: {
          heading: 'Abrir navegador web automáticamente',
          description:
            'Configura un botón para abrir Google Chrome en una URL específica usando el campo <strong>Comando</strong>.',
          inUse: 'En uso',
          useTemplate: 'Usar plantilla',
        },
        shortcut: {
          heading: 'Accesos directos y rutas (.lnk / .exe / .bat)',
          description:
            'Cómo obtener la ruta exacta de un programa o script en Windows para asignarlo a un botón.',
          step1Title: 'Ubica el acceso directo (.lnk), ejecutable (.exe) o script (.bat)',
          step1Body: 'Abre el Explorador de Windows y busca el archivo o acceso directo que deseas ejecutar.',
          step2Title: 'Copiar como ruta de acceso',
          step2Body: 'Haz clic derecho sobre el archivo y selecciona <strong>"Copiar como ruta de acceso"</strong>.',
          step3Title: 'Abre el Inspector de botón',
          step3Body: 'Selecciona un botón del Deck y cambia a la pestaña <strong>"App / .bat"</strong>.',
          step4Title: 'Pega la ruta',
          step4Body: 'Pega (Ctrl + V) en el campo de ruta. La app limpiará las comillas automáticamente.',
        },
        firewall: {
          heading: 'Solucionar bloqueos de Firewall y puertos',
          description: 'Si el puerto 8089 está bloqueado o en uso, tu teléfono no podrá conectarse al PC.',
          step1Title: 'Permitir en el Firewall de Windows',
          step1Body: 'Asegúrate de permitir <code>android-stream-desk.exe</code> en redes privadas/públicas o abrir el puerto TCP <code>8089</code>.',
          step2Title: 'Cambiar el puerto WebSocket',
          step2Body: 'Si otro programa usa el puerto 8089, puedes cambiarlo desde <strong>Ajustes</strong> (ej. 8090).',
          step3Title: 'Misma red Wi-Fi / LAN',
          step3Body: 'Verifica que tu PC y tu Android estén en la misma red local (sin aislamiento AP / red de invitados).',
        },
      },
    },
    en: {
      guide: {
        title: 'Guide Center',
        subtitle: 'Network setup, shortcuts & quick app launch guide',
        close: 'Close',
        nav: {
          browser: 'Open Web Browser',
          shortcut: 'Paste (.lnk) Shortcut',
          firewall: 'Firewall & Network Ports',
        },
        browser: {
          heading: 'Automatically Open Web Browser',
          description:
            'Set up a macro to automatically launch Google Chrome and navigate to a preset URL.',
          inUse: 'In Use',
          useTemplate: 'Use This Template',
        },
        shortcut: {
          heading: 'App Shortcuts & Copy as Path',
          description: 'How to get the exact file path on Windows.',
          step1Title: 'Find the app shortcut (.lnk), executable (.exe) or script (.bat)',
          step1Body: 'Open File Explorer and locate the file.',
          step2Title: 'Copy as path',
          step2Body: 'Right-click the file and select <strong>"Copy as path"</strong>.',
          step3Title: 'Open Button Inspector',
          step3Body: 'Select a button on the Deck and switch to the <strong>"App / .bat"</strong> tab.',
          step4Title: 'Paste the Path',
          step4Body: 'Paste (Ctrl + V) into the path field.',
        },
        firewall: {
          heading: 'Fixing Firewall Errors & Port Conflicts',
          description: 'When port 8089 is blocked or in use, Android cannot connect.',
          step1Title: 'Allow Companion Through Windows Firewall',
          step1Body: 'Allow <code>android-stream-desk.exe</code> or TCP port <code>8089</code>.',
          step2Title: 'Change WebSocket Port',
          step2Body: 'Change port in <strong>Settings</strong> if 8089 is occupied.',
          step3Title: 'Same Wi-Fi / LAN',
          step3Body: 'Ensure PC and Android are on the same LAN without AP Isolation.',
        },
      },
    },
  },
});

const props = withDefaults(
  defineProps<{
    modelValue: boolean;
    activeTopic?: 'browser' | 'shortcut' | 'firewall';
  }>(),
  {
    activeTopic: 'browser',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void;
  (e: 'apply-template', command: string): void;
}>();

const activeTab = ref<'browser' | 'shortcut' | 'firewall'>('browser');

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      activeTab.value = props.activeTopic || 'browser';
    }
  }
);

watch(
  () => props.activeTopic,
  (newTopic) => {
    if (newTopic) {
      activeTab.value = newTopic;
    }
  }
);

const isMac = computed(() => {
  return (
    navigator.userAgent.toLowerCase().includes('mac') ||
    navigator.platform.toLowerCase().includes('mac')
  );
});

const winCommand = 'start "" chrome "https://facebook.com"';
const macCommand = 'open -a "Google Chrome" "https://facebook.com"';

function close() {
  emit('update:modelValue', false);
}

function applyTemplate(cmd: string) {
  emit('apply-template', cmd);
  close();
}
</script>

<template>
  <transition name="fade">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 animate-fade-in"
      @click.self="close"
    >
      <div class="guide-modal w-[640px] max-w-full max-h-[80vh] flex flex-col p-5 gap-4 relative">
        <!-- Header -->
        <div class="flex items-center justify-between pb-3 border-b border-cyan-500/15">
          <div class="flex items-center gap-2.5">
            <div class="h-8 w-8 rounded-lg bg-gradient-to-br from-cyan-500 to-fuchsia-500 shadow-[0_0_16px_rgba(6,182,212,0.2)] flex items-center justify-center">
              <Icon icon="lucide:help-circle" class="text-base text-white" />
            </div>
            <div>
              <h2 class="text-xs font-bold text-slate-50 uppercase tracking-wider">
                {{ t('guide.title') }}
              </h2>
              <p class="text-[8px] text-slate-500 mt-0.5">{{ t('guide.subtitle') }}</p>
            </div>
          </div>
          <button
            type="button"
            class="text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
            :title="t('guide.close')"
            @click="close"
          >
            <Icon icon="lucide:x" class="text-lg" />
          </button>
        </div>

        <!-- Body Layout -->
        <div class="flex flex-1 min-h-0 gap-4 overflow-hidden">
          <!-- Left Navigation Menu -->
          <nav class="w-1/3 flex flex-col gap-1 border-r border-cyan-500/10 pr-3">
            <button
              type="button"
              class="menu-btn flex items-center gap-2 px-3 py-2.5 rounded-lg text-left text-[10px] font-bold uppercase transition-all"
              :class="activeTab === 'browser' ? 'menu-btn--active' : ''"
              @click="activeTab = 'browser'"
            >
              <Icon icon="lucide:chrome" class="text-xs text-cyan-400 shrink-0" />
              <span>{{ t('guide.nav.browser') }}</span>
            </button>
            <button
              type="button"
              class="menu-btn flex items-center gap-2 px-3 py-2.5 rounded-lg text-left text-[10px] font-bold uppercase transition-all"
              :class="activeTab === 'shortcut' ? 'menu-btn--active' : ''"
              @click="activeTab = 'shortcut'"
            >
              <Icon icon="lucide:external-link" class="text-xs text-cyan-400 shrink-0" />
              <span>{{ t('guide.nav.shortcut') }}</span>
            </button>
            <button
              type="button"
              class="menu-btn flex items-center gap-2 px-3 py-2.5 rounded-lg text-left text-[10px] font-bold uppercase transition-all"
              :class="activeTab === 'firewall' ? 'menu-btn--active' : ''"
              @click="activeTab = 'firewall'"
            >
              <Icon icon="lucide:shield-alert" class="text-xs text-rose-450 shrink-0 animate-pulse" />
              <span>{{ t('guide.nav.firewall') }}</span>
            </button>
          </nav>

          <!-- Right Content Container -->
          <div class="flex-1 overflow-y-auto pl-1 pr-1 flex flex-col gap-4 text-slate-350">
            <!-- Tab: Browser commands -->
            <div v-if="activeTab === 'browser'" class="flex flex-col gap-4">
              <div>
                <h3 class="text-[11px] font-bold text-slate-205 uppercase tracking-wide mb-1 text-cyan-400">
                  {{ t('guide.browser.heading') }}
                </h3>
                <p class="text-[9px] text-slate-400 leading-relaxed" v-html="t('guide.browser.description')"></p>
              </div>

              <!-- MacOS Segment -->
              <div
                class="os-box p-3 rounded-lg border flex flex-col gap-2"
                :class="isMac ? 'bg-cyan-500/5 border-cyan-400/30' : 'bg-slate-900/40 border-slate-800'"
              >
                <div class="flex items-center justify-between">
                  <span class="text-[9px] font-bold uppercase flex items-center gap-1" :class="isMac ? 'text-cyan-400' : 'text-slate-400'">
                    <Icon icon="lucide:apple" /> macOS
                    <span v-if="isMac" class="ml-1 px-1.5 py-0.5 text-[8px] bg-cyan-500/20 text-cyan-400 rounded-full font-semibold normal-case">{{ t('guide.browser.inUse') }}</span>
                  </span>
                  <button
                    type="button"
                    class="use-template-btn text-[9px] font-bold px-2 py-1 rounded border border-cyan-400 cursor-pointer"
                    @click="applyTemplate(macCommand)"
                  >
                    {{ t('guide.browser.useTemplate') }}
                  </button>
                </div>
                <code class="text-[10px] font-mono bg-black/40 p-2 rounded block whitespace-pre-wrap select-all select-text border border-black/40">
                  {{ macCommand }}
                </code>
              </div>

              <!-- Windows Segment -->
              <div
                class="os-box p-3 rounded-lg border flex flex-col gap-2"
                :class="!isMac ? 'bg-cyan-500/5 border-cyan-400/30' : 'bg-slate-900/40 border-slate-800'"
              >
                <div class="flex items-center justify-between">
                  <span class="text-[9px] font-bold uppercase flex items-center gap-1" :class="!isMac ? 'text-cyan-400' : 'text-slate-400'">
                    <Icon icon="lucide:monitor" /> Windows
                    <span v-if="!isMac" class="ml-1 px-1.5 py-0.5 text-[8px] bg-cyan-500/20 text-cyan-400 rounded-full font-semibold normal-case">{{ t('guide.browser.inUse') }}</span>
                  </span>
                  <button
                    type="button"
                    class="use-template-btn text-[9px] font-bold px-2 py-1 rounded border border-cyan-400 cursor-pointer"
                    @click="applyTemplate(winCommand)"
                  >
                    {{ t('guide.browser.useTemplate') }}
                  </button>
                </div>
                <code class="text-[10px] font-mono bg-black/40 p-2 rounded block whitespace-pre-wrap select-all select-text border border-black/40">
                  {{ winCommand }}
                </code>
              </div>
            </div>

            <!-- Tab: Shortcut link copy-as-path instructions -->
            <div v-else-if="activeTab === 'shortcut'" class="flex flex-col gap-4 text-[9px] leading-relaxed">
              <div>
                <h3 class="text-[11px] font-bold text-slate-205 uppercase tracking-wide mb-1 text-cyan-400">
                  {{ t('guide.shortcut.heading') }}
                </h3>
                <p class="text-slate-400">
                  {{ t('guide.shortcut.description') }}
                </p>
              </div>

              <!-- Step Guide List -->
              <div class="flex flex-col gap-2.5">
                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-cyan-400 w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center shrink-0">1</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.shortcut.step1Title') }}</span>
                    <span class="text-slate-400">{{ t('guide.shortcut.step1Body') }}</span>
                  </div>
                </div>

                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-cyan-400 w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center shrink-0">2</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.shortcut.step2Title') }}</span>
                    <span class="text-slate-400" v-html="t('guide.shortcut.step2Body')"></span>
                  </div>
                </div>

                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-cyan-400 w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center shrink-0">3</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.shortcut.step3Title') }}</span>
                    <span class="text-slate-400" v-html="t('guide.shortcut.step3Body')"></span>
                  </div>
                </div>

                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-cyan-400 w-5 h-5 rounded-full bg-cyan-500/10 flex items-center justify-center shrink-0">4</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.shortcut.step4Title') }}</span>
                    <span class="text-slate-400">{{ t('guide.shortcut.step4Body') }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Tab: LAN / Firewall Troubleshooting -->
            <div v-else-if="activeTab === 'firewall'" class="flex flex-col gap-4 text-[9px] leading-relaxed">
              <div>
                <h3 class="text-[11px] font-bold text-rose-400 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                  <Icon icon="lucide:shield-alert" class="text-xs shrink-0" />
                  {{ t('guide.firewall.heading') }}
                </h3>
                <p class="text-slate-400">
                  {{ t('guide.firewall.description') }}
                </p>
              </div>

              <!-- Step Guide List -->
              <div class="flex flex-col gap-2.5">
                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-rose-450 w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">1</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.firewall.step1Title') }}</span>
                    <span class="text-slate-400" v-html="t('guide.firewall.step1Body')"></span>
                  </div>
                </div>

                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-rose-400 w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">2</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.firewall.step2Title') }}</span>
                    <span class="text-slate-400" v-html="t('guide.firewall.step2Body')"></span>
                  </div>
                </div>

                <div class="step-card flex gap-3 p-2.5 rounded bg-slate-900/30 border border-slate-800">
                  <span class="step-num text-xs font-bold text-rose-400 w-5 h-5 rounded-full bg-rose-500/10 flex items-center justify-center shrink-0">3</span>
                  <div>
                    <span class="font-bold text-slate-200 block text-[10px] mb-0.5">{{ t('guide.firewall.step3Title') }}</span>
                    <span class="text-slate-400">{{ t('guide.firewall.step3Body') }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </transition>
</template>

<style scoped>
.guide-modal {
  background: rgba(4, 10, 24, 0.95);
  border: 1px solid rgba(0, 240, 255, 0.12);
  box-shadow:
    0 0 0 1px rgba(0, 240, 255, 0.03),
    0 16px 48px -16px rgba(0, 0, 0, 0.6),
    inset 0 1px 0 rgba(255, 255, 255, 0.015);
  border-radius: 16px;
  backdrop-filter: blur(16px);
}

.menu-btn {
  background: transparent;
  color: rgba(255, 255, 255, 0.5);
  border: 1px solid transparent;
}

.menu-btn:hover {
  background: rgba(0, 240, 255, 0.04);
  color: rgba(255, 255, 255, 0.9);
}

.menu-btn--active,
.menu-btn--active:hover {
  background: rgba(0, 240, 255, 0.08);
  border-color: rgba(0, 240, 255, 0.14);
  color: #fff;
  box-shadow: 0 0 12px rgba(0, 240, 255, 0.04);
}

.use-template-btn {
  background: rgba(6, 182, 212, 0.08);
  color: rgb(34, 211, 238);
  border-color: rgba(6, 182, 212, 0.3);
  transition: all 0.2s;
}

.use-template-btn:hover {
  background: rgba(6, 182, 212, 0.2);
  border-color: rgb(34, 211, 238);
  box-shadow: 0 0 10px rgba(6, 182, 212, 0.25);
}

.step-card {
  transition: border-color 0.2s;
}
.step-card:hover {
  border-color: rgba(0, 240, 255, 0.15);
}
</style>