<script setup lang="ts">
import { ref, watch, computed, onMounted, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useLayoutStore } from '../stores/layout';
import { useConnectionStore } from '../stores/connection';
import { Icon } from '@iconify/vue';
import { applyTheme, isValidTheme, type ThemeName } from '../lib/themes';
import { safeCreateQrSvg } from '../lib/qrSvg';
import {
  buildApkEndpointPayload,
  buildWebClientUrl,
  hasPendingServerChanges as computeHasPendingServerChanges,
} from '../lib/networkEndpointState';

// Import Custom components
import AppPickerModal from '../components/AppPickerModal.vue';
import GuideCenterModal from '../components/GuideCenterModal.vue';

// Import Refactored components
import TopNavHudHeader from '../components/dashboard/TopNavHudHeader.vue';
import AccessibilityRecoveryPanel from '../components/dashboard/AccessibilityRecoveryPanel.vue';
import LeftSideBar from '../components/dashboard/LeftSideBar.vue';
import MainPreview from '../components/dashboard/MainPreview.vue';
import ButtonInspector from '../components/dashboard/ButtonInspector.vue';
import ModalSettings from '../components/dashboard/ModalSettings.vue';
import ErrorToast from '../components/dashboard/ErrorToast.vue';
import QrZoomModal from '../components/dashboard/QrZoomModal.vue';
import type { KomMascotState } from '../components/KomMascot.vue';
import { useKomAgentStore } from '../stores/komAgent';

interface ServerConfig {
  wsPort: number;
  webEnabled: boolean;
  webPort: number;
  /** Bind listeners to 127.0.0.1 only (USB / adb reverse mode). Default false = LAN. */
  loopbackOnly: boolean;
  /** Optional explicit adb path for the USB bridge; file-only setting, not edited in the UI. */
  adbPath?: string | null;
  /** Optional APK the USB bridge auto-installs on fresh phones; file-only setting. */
  apkPath?: string | null;
  /** USB bridge may install the APK on allowed phones. Default false. */
  usbAutoInstall?: boolean;
  /** adb serials the USB bridge serves; every other phone is ignored. */
  usbAllowedDevices?: string[];
}

interface UsbBridgeDevice {
  serial: string;
  state: string;
  reversed: boolean;
  allowed: boolean;
}

interface UsbBridgeStatus {
  enabled: boolean;
  adbPath: string | null;
  state:
    | 'disabled'
    | 'adb-missing'
    | 'waiting'
    | 'pending'
    | 'installing'
    | 'linked'
    | 'unauthorized'
    | 'error';
  devices: UsbBridgeDevice[];
  message: string | null;
}

interface ListenerBindError {
  port: number;
  error: string;
  kind?: 'web';
}

interface ServerInfo {
  ip: string;
  port: number;
  configuredWsPort: number;
  runningWsPort: number | null;
  webEnabled: boolean;
  webPort: number;
  loopbackOnly: boolean;
  wsReady: boolean;
  wsBindError: ListenerBindError | null;
  webReady: boolean;
  webBindError: ListenerBindError | null;
}

interface ServerConfigDraft {
  wsPort: string;
  webEnabled: boolean;
  webPort: string;
  loopbackOnly: boolean;
}

type InputPermissionRecommendedAction =
  | 'allow'
  | 'remove_stale_entry'
  | 'restart_app'
  | 'open_settings';

interface InputPermissionDiagnostics {
  trusted: boolean;
  bundleIdentifier: string;
  executablePath: string | null;
  appBundlePath: string | null;
  isPackagedApp: boolean;
  recommendedAction: InputPermissionRecommendedAction;
}

const layoutStore = useLayoutStore();
const komAgent = useKomAgentStore();

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      autostart: {
        enabledToast: 'Inicio automático con el sistema activado',
        disabledToast: 'Inicio automático con el sistema desactivado',
        setupError: 'Error al configurar inicio automático: {error}. Intenta ejecutar como Administrador.',
      },
      restart: {
        initialMessage: 'Guardando configuración y reiniciando Companion...',
        restartingTitle: 'Aplicando configuración de red',
        restartFailedTitle: 'No se pudo reiniciar automáticamente',
        restartingSubtitle: 'Companion se abrirá de nuevo con el nuevo puerto.',
        restartFailedSubtitle: 'Configuración guardada; reinicia Companion manualmente si es necesario.',
        manualChecklistTitle: 'Pasos para reinicio manual',
        stopCompanion: 'Cierra la ventana actual de Companion.',
        rerunDev: 'Vuelve a abrir la aplicación.',
        waitForListening: 'Espera a que el indicador muestre Escuchando antes de conectar.',
      },
      ports: {
        wsPortLabel: 'Puerto WebSocket',
        webPortLabel: 'Puerto Cliente Web HTTP',
        mustBeWholeNumber: '{label} debe ser un número entero.',
        mustBeInRange: '{label} debe estar entre 1024 y 65535.',
        portsCannotMatch:
          'El puerto WebSocket y el puerto HTTP no pueden ser iguales mientras el Cliente Web esté activo.',
      },
      badge: {
        applying: 'Aplicando',
        matchesListener: 'Coincide con el servidor activo',
        bindError: 'Error de puerto',
        portLabel: 'Puerto {port}',
        configSavedNotRunning: 'Configuración guardada, reinicio pendiente',
        restartPending: 'Reinicio pendiente',
        wsLabel: 'WS {port}',
        listenerMismatch: 'El puerto activo no coincide con la configuración',
        listening: 'Escuchando',
        wsListenerRunning: 'Servidor WebSocket activo',
      },
      hint: {
        writingConfig: 'Guardando server.json y preparando reinicio…',
        waitingRestart: 'Esperando reinicio de Companion para aplicar los cambios.',
        noChangesYet: 'Sin cambios pendientes.',
        savingWillWrite: 'Guardar el cambio de puerto actualizará server.json y reiniciará Companion.',
      },
      save: {
        onlyInDesktopApp: 'Guardar y reiniciar solo está disponible en la app de escritorio.',
        savedRestarting: 'Configuración guardada. Reiniciando Companion para aplicar el puerto...',
        devModeMessage:
          'Configuración guardada. En modo desarrollo debes reiniciar manualmente para aplicar el nuevo puerto.',
        restartFailed: 'Configuración guardada, pero no se pudo reiniciar automáticamente: {error}',
        saveFailed: 'No se pudo guardar la configuración de red: {error}',
      },
      accessibility: {
        removeStaleEntry:
          'La firma de la app cambió. Elimina la entrada anterior en Accesibilidad, añade la nueva y reinicia.',
        restartApp:
          'macOS confía en el proceso, pero la prueba de entrada falla. Reinicia Companion.',
        openSettings: 'Abre Ajustes de Accesibilidad y habilita Android Stream Desk.',
        allow: 'Permiso de Accesibilidad válido.',
        checkDefault: 'Verifica Accesibilidad en macOS.',
      },
      clipboard: {
        copiedButtonConfig: 'Configuración de "{label}" copiada',
        unnamed: 'Sin nombre',
        pastedSuccess: 'Configuración pegada correctamente',
      },
      io: {
        exportSuccess: 'Configuración exportada a archivo JSON.',
        exportError: 'Error al exportar: {error}',
        importSuccess: 'Configuración cargada desde "{file}".',
        importError: 'Error al importar: {error}',
      },
      sync: {
        synced: 'Sincronizado',
        syncedLocally: 'Guardado localmente',
      },
    },
    en: {
      autostart: {
        enabledToast: 'Start with system enabled',
        disabledToast: 'Start with system disabled',
        setupError: 'Startup setup error: {error}.',
      },
      restart: {
        initialMessage: 'Saving configuration and restarting Companion...',
        restartingTitle: 'Applying network configuration',
        restartFailedTitle: 'Could not restart automatically',
        restartingSubtitle: 'Companion will reopen with the new listener.',
        restartFailedSubtitle: 'Configuration saved; please reopen Companion manually.',
        manualChecklistTitle: 'Manual restart checklist',
        stopCompanion: 'Stop the currently running Companion.',
        rerunDev: 'Reopen the app.',
        waitForListening: 'Wait for Listening status before connecting.',
      },
      ports: {
        wsPortLabel: 'WebSocket port',
        webPortLabel: 'HTTP Web Client port',
        mustBeWholeNumber: '{label} must be a whole number.',
        mustBeInRange: '{label} must be between 1024..65535.',
        portsCannotMatch: 'WebSocket and HTTP ports cannot match.',
      },
      badge: {
        applying: 'Applying',
        matchesListener: 'Matches current listener',
        bindError: 'Bind error',
        portLabel: 'Port {port}',
        configSavedNotRunning: 'Configuration saved, restart pending',
        restartPending: 'Restart pending',
        wsLabel: 'WS {port}',
        listenerMismatch: 'Listener mismatch',
        listening: 'Listening',
        wsListenerRunning: 'WebSocket listener is running',
      },
      hint: {
        writingConfig: 'Writing server.json…',
        waitingRestart: 'Waiting for restart.',
        noChangesYet: 'No changes yet.',
        savingWillWrite: 'Saving will update server.json and restart Companion.',
      },
      save: {
        onlyInDesktopApp: 'Only available in the desktop app.',
        savedRestarting: 'Configuration saved. Restarting...',
        devModeMessage: 'Configuration saved. Restart dev server manually.',
        restartFailed: 'Saved but could not restart: {error}',
        saveFailed: 'Failed to save: {error}',
      },
      accessibility: {
        removeStaleEntry: 'Re-add app in macOS Accessibility.',
        restartApp: 'Restart Companion.',
        openSettings: 'Open Accessibility Settings.',
        allow: 'Accessibility permission is valid.',
        checkDefault: 'Check Accessibility.',
      },
      clipboard: {
        copiedButtonConfig: 'Copied "{label}"',
        unnamed: 'Unnamed',
        pastedSuccess: 'Pasted successfully',
      },
      io: {
        exportSuccess: 'Exported to JSON.',
        exportError: 'Export error: {error}',
        importSuccess: 'Loaded from "{file}".',
        importError: 'Import error: {error}',
      },
      sync: {
        synced: 'Synced!',
        syncedLocally: 'Synced locally',
      },
    },
  },
});

// --- Modal/Dialog Controls ---
const settingsOpen = ref(false);
const appPickerOpen = ref(false);
const guideCenterOpen = ref(false);
const guideTopic = ref<'browser' | 'shortcut' | 'firewall'>('browser');
const zoomModalOpen = ref(false);
const zoomModalTitle = ref('');
const zoomModalPayload = ref('');
const zoomModalQrSvg = ref('');
const zoomModalImageSrc = ref('');
const zoomModalCopyHint = ref('');

const dismissToast = () => {
  layoutStore.lastToast = null;
};

const handleAppSelected = (app: { name: string; path: string; icon?: string }) => {
  if (!selectedButton.value) return;
  selectedButton.value.appPath = app.path;
  if (!selectedButton.value.label || selectedButton.value.label.startsWith('Botón ')) {
    selectedButton.value.label = app.name;
  }
  if (app.icon) {
    selectedButton.value.icon = app.icon;
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, 16, 16);
          const data = ctx.getImageData(0, 0, 16, 16).data;
          let r = 0, g = 0, b = 0, count = 0;
          for (let i = 0; i < data.length; i += 4) {
            if (data[i + 3] > 128 && data[i] + data[i + 1] + data[i + 2] > 60) {
              r += data[i];
              g += data[i + 1];
              b += data[i + 2];
              count++;
            }
          }
          if (count > 0 && selectedButton.value) {
            const toHex = (n: number) => Math.round(n / count).toString(16).padStart(2, '0');
            selectedButton.value.backgroundColor = `#${toHex(r)}${toHex(g)}${toHex(b)}`;
          }
        }
      } catch (_) {}
      layoutStore.updateLayout({ ...layoutStore.layout });
    };
    img.src = app.icon;
  } else {
    layoutStore.updateLayout({ ...layoutStore.layout });
  }
};

const mascotPulse = ref<KomMascotState | null>(null);
let mascotPulseTimer: number | null = null;
const triggerMascotPulse = (state: KomMascotState, ms = 1800) => {
  mascotPulse.value = state;
  if (mascotPulseTimer !== null) clearTimeout(mascotPulseTimer);
  mascotPulseTimer = window.setTimeout(() => {
    mascotPulse.value = null;
    mascotPulseTimer = null;
  }, ms);
};

const mascotState = computed<KomMascotState>(() => {
  if (mascotPulse.value) return mascotPulse.value;
  if (layoutStore.lastToast?.kind === 'error' && Date.now() - layoutStore.lastToast.at < 4000) {
    return 'error';
  }
  if (wsBindError.value) return 'error';
  if (activeConnectionsCount.value > 0) return 'happy';
  return 'idle';
});

// --- Connection & Server State ---
const activeConnectionsCount = ref(0);
watch(activeConnectionsCount, (next, prev) => {
  if (next > prev && next > 0) {
    komAgent.say('Dispositivo conectado', 'happy');
  }
});
const wsReady = ref(false);
const runningWsPort = ref<number | null>(null);
const wsBindError = ref<ListenerBindError | null>(null);
const webReady = ref(false);
const webBindError = ref<ListenerBindError | null>(null);
const usbBridgeStatus = ref<UsbBridgeStatus | null>(null);
const serverIp = ref<string>('—');
// Pairing token (S-SEC2). Only ever rendered inside the QR codes and the
// copied links — never as plain text (see maskPairingToken).
const pairingToken = ref('');
const pairingRotating = ref(false);
const pairingError = ref('');
const serverPort = ref<number>(8089);
const appVersion = ref<string>('1.6.1');
let tauriUnlisteners: (() => void)[] = [];

const clientDeviceSize = ref<{ width: number; height: number } | null>(null);
const clientDeviceName = ref<string>('');

const isMac = computed(() => {
  return (
    navigator.userAgent.toLowerCase().includes('mac') ||
    navigator.platform.toLowerCase().includes('mac')
  );
});

// --- Theme ---
const activeTheme = computed(() =>
  isValidTheme(layoutStore.layout.theme) ? layoutStore.layout.theme : 'cyber',
);
const setTheme = (name: ThemeName) => {
  layoutStore.layout.theme = name;
  applyTheme(name);
  layoutStore.broadcastSync();
};

// --- Autostart ---
const autostartOn = ref(false);
const autostartLoading = ref(false);

watch(activeConnectionsCount, next => {
  if (next === 0) {
    clientDeviceSize.value = null;
    clientDeviceName.value = '';
  }
});

watch(settingsOpen, async open => {
  if (open) {
    autostartLoading.value = true;
    try {
      if ((window as any).__TAURI_INTERNALS__) {
        const { isEnabled } = await import('@tauri-apps/plugin-autostart');
        autostartOn.value = await isEnabled();
      }
    } catch (err) {
      console.warn('Failed to load autostart status:', err);
    } finally {
      autostartLoading.value = false;
    }
  }
});

const toggleAutostart = async () => {
  if (autostartLoading.value) return;
  autostartLoading.value = true;
  try {
    const { enable, disable, isEnabled } = await import('@tauri-apps/plugin-autostart');
    if (autostartOn.value) {
      await disable();
    } else {
      await enable();
    }
    autostartOn.value = await isEnabled();
    layoutStore.lastToast = {
      kind: 'info',
      message: autostartOn.value
        ? t('autostart.enabledToast')
        : t('autostart.disabledToast'),
      at: Date.now(),
    };
  } catch (err: any) {
    console.error('Failed to toggle autostart:', err);
    layoutStore.lastToast = {
      kind: 'error',
      message: t('autostart.setupError', { error: err?.message || err }),
      at: Date.now(),
    };
  } finally {
    autostartLoading.value = false;
  }
};

// --- USB bridge policy (applied live, no relaunch) ---
const usbPolicySaving = ref(false);

const updateUsbPolicy = async (policy: { allowedDevices: string[]; autoInstall: boolean }) => {
  if (usbPolicySaving.value || !(window as any).__TAURI_INTERNALS__) return;
  usbPolicySaving.value = true;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    // Returns the saved server.json so later network saves (which spread
    // savedServerConfig) don't write a stale allowlist back.
    savedServerConfig.value = await invoke<ServerConfig>('update_usb_bridge_policy', policy);
  } catch (err: any) {
    console.error('Failed to update USB bridge policy:', err);
    layoutStore.lastToast = {
      kind: 'error',
      message: `Could not save USB device settings: ${err?.message || err}`,
      at: Date.now(),
    };
  } finally {
    usbPolicySaving.value = false;
  }
};

// --- Server Config ---
const serverConfigLoaded = ref(false);
const serverConfigSaving = ref(false);
const serverConfigError = ref<string>('');
const restartDialogOpen = ref(false);
const restartDialogMessage = ref(t('restart.initialMessage'));
const restartDialogFailed = ref(false);
const isDevBuild = import.meta.env.DEV;
const savedServerConfig = ref<ServerConfig | null>(null);
const serverConfigDraft = ref<ServerConfigDraft>({
  wsPort: '8089',
  webEnabled: false,
  webPort: '8090',
  loopbackOnly: false,
});

const toServerConfigDraft = (config: ServerConfig): ServerConfigDraft => ({
  wsPort: String(config.wsPort),
  webEnabled: config.webEnabled,
  webPort: String(config.webPort),
  loopbackOnly: Boolean(config.loopbackOnly),
});

const parsePortDraft = (raw: string, label: string) => {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return { error: t('ports.mustBeWholeNumber', { label }) };

  const value = Number(trimmed);
  if (value < 1024 || value > 65535) {
    return { error: t('ports.mustBeInRange', { label }) };
  }

  return { value };
};

const serverConfigValidationError = computed(() => {
  const ws = parsePortDraft(serverConfigDraft.value.wsPort, t('ports.wsPortLabel'));
  if (ws.error) return ws.error;

  const web = parsePortDraft(serverConfigDraft.value.webPort, t('ports.webPortLabel'));
  if (web.error) return web.error;

  if (serverConfigDraft.value.webEnabled && ws.value === web.value) {
    return t('ports.portsCannotMatch');
  }

  return '';
});

const hasPendingServerChanges = computed(() => {
  const persisted = savedServerConfig.value;
  return computeHasPendingServerChanges({
    draftWsPort: serverConfigDraft.value.wsPort,
    runningWsPort: runningWsPort.value,
    webEnabledDraft: serverConfigDraft.value.webEnabled,
    webEnabledSaved: persisted?.webEnabled ?? false,
    webPortDraft: serverConfigDraft.value.webPort,
    webPortSaved: persisted?.webPort ?? null,
    loopbackOnlyDraft: serverConfigDraft.value.loopbackOnly,
    loopbackOnlySaved: persisted?.loopbackOnly ?? false,
  });
});

const networkSettingsBadgeText = computed(() =>
  hasPendingServerChanges.value ? t('badge.applying') : t('badge.matchesListener'),
);

const canSaveServerConfig = computed(
  () =>
    !serverConfigSaving.value &&
    !restartDialogOpen.value &&
    !serverConfigValidationError.value &&
    hasPendingServerChanges.value,
);

const serverConfigSaveHint = computed(() => {
  if (serverConfigSaving.value) return t('hint.writingConfig');
  if (restartDialogOpen.value) return t('hint.waitingRestart');
  if (serverConfigValidationError.value) return serverConfigValidationError.value;
  if (!hasPendingServerChanges.value)
    return t('hint.noChangesYet');
  return t('hint.savingWillWrite');
});

const hasListenerBindError = computed(() => Boolean(wsBindError.value || webBindError.value));
const activeWsPort = computed(() => runningWsPort.value ?? serverPort.value);

const listenerHealthBadge = computed(() => {
  const bindError = wsBindError.value ?? webBindError.value;
  if (bindError) {
    return {
      label: t('badge.bindError'),
      detail: t('badge.portLabel', { port: bindError.port }),
      icon: 'lucide:wifi-off',
      title: bindError.error,
      classes: 'border-rose-500/50 text-rose-300',
      iconClass: 'text-rose-400 animate-pulse',
    };
  }

  if (hasPendingServerChanges.value) {
    return {
      label: t('badge.applying'),
      detail: t('badge.wsLabel', { port: activeWsPort.value }),
      icon: 'lucide:refresh-cw',
      title: t('badge.configSavedNotRunning'),
      classes: 'border-amber-500/45 text-amber-300',
      iconClass: 'text-amber-400 animate-spin',
    };
  }

  const webConfigured = savedServerConfig.value?.webEnabled ?? false;
  const restartPending =
    !wsReady.value ||
    runningWsPort.value !== serverPort.value ||
    (webConfigured && !webReady.value);

  if (restartPending) {
    return {
      label: t('badge.restartPending'),
      detail: t('badge.wsLabel', { port: serverPort.value }),
      icon: 'lucide:refresh-cw',
      title: t('badge.listenerMismatch'),
      classes: 'border-amber-500/45 text-amber-300',
      iconClass: 'text-amber-400',
    };
  }

  return {
    label: t('badge.listening'),
    detail: t('badge.wsLabel', { port: activeWsPort.value }),
    icon: 'lucide:radio-tower',
    title: t('badge.wsListenerRunning'),
    classes: 'border-emerald-500/40 text-emerald-300',
    iconClass: 'text-emerald-400',
  };
});

const webClientUrl = computed(() => {
  const config = savedServerConfig.value;
  return buildWebClientUrl({
    serverIp: serverIp.value,
    pairingToken: pairingToken.value,
    webEnabled: Boolean(config?.webEnabled),
    webPort: config?.webPort ?? 8090,
    webReady: webReady.value,
    hasPendingServerChanges: hasPendingServerChanges.value,
    hasBindError: hasListenerBindError.value,
  });
});

const webClientQrSvg = computed(() =>
  webClientUrl.value ? safeCreateQrSvg(webClientUrl.value) : '',
);

const apkConnectPayload = computed(() => {
  return buildApkEndpointPayload({
    serverIp: serverIp.value,
    pairingToken: pairingToken.value,
    runningWsPort: runningWsPort.value,
    hasPendingServerChanges: hasPendingServerChanges.value,
    hasBindError: hasListenerBindError.value,
  });
});

const apkConnectQrSvg = computed(() =>
  apkConnectPayload.value ? safeCreateQrSvg(apkConnectPayload.value) : '',
);

const runRelaunchWithTimeout = async () => {
  const { relaunch } = await import('@tauri-apps/plugin-process');
  let timeoutId: number | null = null;
  try {
    await Promise.race([
      relaunch(),
      new Promise<never>((_, reject) => {
        timeoutId = window.setTimeout(
          () => reject(new Error('Restart IPC timed out after 5 seconds')),
          5000,
        );
      }),
    ]);
  } finally {
    if (timeoutId !== null) clearTimeout(timeoutId);
  }
};

const buildServerConfigPayload = (): ServerConfig | null => {
  const ws = parsePortDraft(serverConfigDraft.value.wsPort, t('ports.wsPortLabel'));
  const web = parsePortDraft(serverConfigDraft.value.webPort, t('ports.webPortLabel'));
  if (ws.error || web.error || ws.value === undefined || web.value === undefined) return null;

  return {
    // Spread first so file-only keys (adbPath, apkPath, …) survive a UI save.
    ...(savedServerConfig.value ?? {}),
    wsPort: ws.value,
    webEnabled: serverConfigDraft.value.webEnabled,
    webPort: web.value,
    loopbackOnly: serverConfigDraft.value.loopbackOnly,
  };
};

const loadServerConfig = async (
  invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T>,
) => {
  const config = await invoke<ServerConfig>('get_server_config');
  savedServerConfig.value = config;
  serverConfigDraft.value = toServerConfigDraft(config);
  serverConfigLoaded.value = true;
};

const saveNetworkSettingsAndRelaunch = async () => {
  serverConfigError.value = '';
  const validationError = serverConfigValidationError.value;
  if (validationError) {
    serverConfigError.value = validationError;
    return;
  }

  if (!(window as any).__TAURI_INTERNALS__) {
    serverConfigError.value = t('save.onlyInDesktopApp');
    return;
  }

  const payload = buildServerConfigPayload();
  if (!payload) return;

  serverConfigSaving.value = true;
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('save_server_config', { config: payload });
    savedServerConfig.value = payload;
    restartDialogOpen.value = true;
    restartDialogFailed.value = false;
    restartDialogMessage.value = t('save.savedRestarting');

    if (isDevBuild) {
      restartDialogFailed.value = true;
      restartDialogMessage.value = t('save.devModeMessage');
      return;
    }

    window.setTimeout(async () => {
      try {
        await runRelaunchWithTimeout();
      } catch (err: any) {
        restartDialogFailed.value = true;
        restartDialogMessage.value = t('save.restartFailed', { error: err?.message || err });
        layoutStore.lastToast = {
          kind: 'error',
          message: restartDialogMessage.value,
          at: Date.now(),
        };
      }
    }, 450);
  } catch (err: any) {
    serverConfigError.value = t('save.saveFailed', { error: err?.message || err });
    layoutStore.lastToast = {
      kind: 'error',
      message: serverConfigError.value,
      at: Date.now(),
    };
  } finally {
    serverConfigSaving.value = false;
  }
};

// --- Selected Button ---
const selectedButtonId = ref<string | null>(null);
const selectButton = (id: string) => {
  selectedButtonId.value = id;
};

const selectedButton = computed(() => {
  return layoutStore.currentButtons.find(btn => btn.id === selectedButtonId.value) || null;
});

// --- Toast & Accessibility macOS ---
const inputPermissionChecked = ref<boolean>(false);
const inputPermissionDiagnostics = ref<InputPermissionDiagnostics | null>(null);
const legacyInputPermission = ref<boolean>(true);
const permissionCopyHint = ref<'executable' | 'bundle' | 'bundleId' | ''>('');
const accessibilityRecoveryRequested = ref(false);
const accessibilityRecoveryPanelRef = ref<any>(null);
let permissionPollTimer: ReturnType<typeof setInterval> | null = null;

const toastNeedsAccessibility = computed(() => {
  const msg = layoutStore.lastToast?.message ?? '';
  return /Accessibility/i.test(msg);
});

const hasInputPermission = computed(
  () => inputPermissionDiagnostics.value?.trusted ?? legacyInputPermission.value,
);

const inputPermissionNeedsRecovery = computed(() => {
  const diagnostics = inputPermissionDiagnostics.value;
  if (!diagnostics) return !hasInputPermission.value;
  return !diagnostics.trusted || diagnostics.recommendedAction !== 'allow';
});

const shortBundleIdentifier = computed(() => {
  const bundleId = inputPermissionDiagnostics.value?.bundleIdentifier ?? '';
  if (bundleId.length <= 34) return bundleId;
  return `…${bundleId.slice(-31)}`;
});

const inputPermissionActionText = computed(() => {
  switch (inputPermissionDiagnostics.value?.recommendedAction) {
    case 'remove_stale_entry':
      return t('accessibility.removeStaleEntry');
    case 'restart_app':
      return t('accessibility.restartApp');
    case 'open_settings':
      return t('accessibility.openSettings');
    case 'allow':
      return t('accessibility.allow');
    default:
      return t('accessibility.checkDefault');
  }
});

const showAccessibilityRecovery = computed(
  () =>
    isMac.value &&
    inputPermissionChecked.value &&
    (inputPermissionNeedsRecovery.value || accessibilityRecoveryRequested.value),
);

const clearPermissionPollIfHealthy = () => {
  if (!inputPermissionNeedsRecovery.value && permissionPollTimer !== null) {
    clearInterval(permissionPollTimer);
    permissionPollTimer = null;
  }
};

const ensurePermissionPoll = () => {
  if (inputPermissionNeedsRecovery.value && permissionPollTimer === null) {
    permissionPollTimer = setInterval(probePermission, 3000);
  }
};

const probePermission = async () => {
  try {
    if (!(window as any).__TAURI_INTERNALS__) return;
    const { invoke } = await import('@tauri-apps/api/core');
    try {
      inputPermissionDiagnostics.value = await invoke<InputPermissionDiagnostics>(
        'get_input_permission_diagnostics',
      );
      legacyInputPermission.value = inputPermissionDiagnostics.value.trusted;
    } catch (diagnosticsError) {
      console.warn('get_input_permission_diagnostics failed, falling back:', diagnosticsError);
      const ok = await invoke<boolean>('probe_input_permission');
      inputPermissionDiagnostics.value = null;
      legacyInputPermission.value = ok;
    }
    inputPermissionChecked.value = true;
    clearPermissionPollIfHealthy();
    ensurePermissionPoll();
    if (!inputPermissionNeedsRecovery.value) {
      accessibilityRecoveryRequested.value = false;
    }
  } catch (e) {
    console.error('probe_input_permission failed:', e);
  }
};

const copyPermissionDetail = async (
  value: string | null | undefined,
  key: 'executable' | 'bundle' | 'bundleId',
) => {
  if (!value) return;
  try {
    await navigator.clipboard.writeText(value);
    permissionCopyHint.value = key;
    setTimeout(() => {
      if (permissionCopyHint.value === key) permissionCopyHint.value = '';
    }, 1500);
  } catch (e) {
    console.error('copy permission detail failed:', e);
  }
};

const scrollToAccessibilityRecovery = async () => {
  accessibilityRecoveryRequested.value = true;
  await probePermission();
  requestAnimationFrame(() => {
    accessibilityRecoveryPanelRef.value?.accessibilityRecoveryRef?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  });
};

const openAccessibilitySettings = async () => {
  try {
    if ((window as any).__TAURI_INTERNALS__) {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('open_accessibility_settings');
    }
  } catch (e) {
    console.error('open_accessibility_settings failed:', e);
  }
};

// --- QR Zoom & Image Zoom ---
const openZoomModal = (title: string, payload: string, svg: string) => {
  zoomModalTitle.value = title;
  zoomModalPayload.value = payload;
  zoomModalQrSvg.value = svg;
  zoomModalImageSrc.value = '';
  zoomModalCopyHint.value = '';
  zoomModalOpen.value = true;
};

const openImageZoom = (title: string, src: string) => {
  zoomModalTitle.value = title;
  zoomModalPayload.value = '';
  zoomModalQrSvg.value = '';
  zoomModalImageSrc.value = src;
  zoomModalCopyHint.value = '';
  zoomModalOpen.value = true;
};

const copyZoomModalPayload = async () => {
  if (!zoomModalPayload.value) return;
  try {
    await navigator.clipboard.writeText(zoomModalPayload.value);
    zoomModalCopyHint.value = 'Copied!';
    setTimeout(() => {
      zoomModalCopyHint.value = '';
    }, 1500);
  } catch (_) {
    zoomModalCopyHint.value = 'Failed';
  }
};

// --- Clipboard & Key listeners ---
const copyHint = ref<string>('');
const webCopyHint = ref<string>('');
const syncHint = ref<string>('');
let syncTimer: ReturnType<typeof setTimeout> | null = null;

const copyAddress = async () => {
  if (serverIp.value === '—') return;
  const addr = `${serverIp.value}:${serverPort.value}`;
  try {
    await navigator.clipboard.writeText(addr);
    copyHint.value = 'Copied!';
    setTimeout(() => (copyHint.value = ''), 1500);
  } catch (_) {
    copyHint.value = 'Failed';
  }
};

const rotatePairingToken = async () => {
  if (pairingRotating.value) return;
  pairingRotating.value = true;
  pairingError.value = '';
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    pairingToken.value = await invoke<string>('rotate_pairing_token');
  } catch (e) {
    pairingError.value = String(e);
  } finally {
    pairingRotating.value = false;
  }
};

const copyWebClientUrl = async () => {
  if (!webClientUrl.value) return;
  try {
    await navigator.clipboard.writeText(webClientUrl.value);
    webCopyHint.value = 'Copied!';
    setTimeout(() => (webCopyHint.value = ''), 1500);
  } catch (_) {
    webCopyHint.value = 'Failed';
  }
};

const handleEscKey = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && zoomModalOpen.value) {
    zoomModalOpen.value = false;
  }
};

const handleClipboardShortcuts = (e: KeyboardEvent) => {
  const target = e.target as HTMLElement;
  if (
    target &&
    (target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable)
  ) {
    return;
  }

  if (e.key === 'Delete' && selectedButton.value && !settingsOpen.value && !appPickerOpen.value) {
    e.preventDefault();
    layoutStore.clearButton(selectedButton.value.id);
    return;
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
    if (selectedButton.value) {
      e.preventDefault();
      layoutStore.copyButtonConfig(selectedButton.value);
      layoutStore.lastToast = {
        kind: 'info',
        message: t('clipboard.copiedButtonConfig', {
          label: selectedButton.value.label || t('clipboard.unnamed'),
        }),
        at: Date.now(),
      };
    }
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
    if (selectedButton.value && layoutStore.hasCopiedButton) {
      e.preventDefault();
      layoutStore.pasteButtonConfig(selectedButton.value.id);
      layoutStore.lastToast = {
        kind: 'info',
        message: t('clipboard.pastedSuccess'),
        at: Date.now(),
      };
    }
  }
};

// --- External links & Guide center ---
const openGuide = (topic?: 'browser' | 'shortcut' | 'firewall') => {
  if (topic) {
    guideTopic.value = topic;
  }
  guideCenterOpen.value = true;
};

const openExternalLink = async (url: string) => {
  if ((window as any).__TAURI_INTERNALS__) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      await invoke('open_external_link', { url });
    } catch (err) {
      console.error('Failed to open link:', err);
    }
  } else {
    window.open(url, '_blank', 'noopener');
  }
};

// --- Import / Export ---
const importInput = ref<HTMLInputElement | null>(null);
const triggerImport = () => {
  importInput.value?.click();
};

const handleExport = async () => {
  try {
    const ok = await layoutStore.exportLayout();
    if (ok) {
      layoutStore.lastToast = {
        kind: 'info',
        message: t('io.exportSuccess'),
        at: Date.now(),
      };
    }
  } catch (e: any) {
    layoutStore.lastToast = {
      kind: 'error',
      message: t('io.exportError', { error: e?.message ?? e }),
      at: Date.now(),
    };
  }
};

const handleImport = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    await layoutStore.importLayout(file);
    selectedButtonId.value = null;
    layoutStore.lastToast = {
      kind: 'info',
      message: t('io.importSuccess', { file: file.name }),
      at: Date.now(),
    };
  } catch (err: any) {
    layoutStore.lastToast = {
      kind: 'error',
      message: t('io.importError', { error: err?.message ?? err }),
      at: Date.now(),
    };
  }
};

// --- Sync ---
const syncLayout = () => {
  layoutStore.broadcastSync();
  if (syncTimer !== null) clearTimeout(syncTimer);
  const isConnected = useConnectionStore().status === 'connected';
  syncHint.value = isConnected ? t('sync.synced') : t('sync.syncedLocally');
  syncTimer = setTimeout(() => {
    syncHint.value = '';
    syncTimer = null;
  }, 1500);
};

// --- Lifecycle ---
onMounted(async () => {
  window.addEventListener('keydown', handleEscKey);
  window.addEventListener('keydown', handleClipboardShortcuts);
  try {
    if ((window as any).__TAURI_INTERNALS__) {
      const { invoke } = await import('@tauri-apps/api/core');
      const { getVersion } = await import('@tauri-apps/api/app');

      appVersion.value = await getVersion();

      try {
        const { isEnabled } = await import('@tauri-apps/plugin-autostart');
        autostartOn.value = await isEnabled();
      } catch (err) {
        console.warn('Failed to load autostart status:', err);
      }

      const { listen } = await import('@tauri-apps/api/event');
      const unlistenCount = await listen<{ count: number }>('client-count-changed', e => {
        activeConnectionsCount.value = e.payload.count;
      });
      const unlistenError = await listen<ListenerBindError>('server-error', e => {
        wsReady.value = false;
        runningWsPort.value = null;
        wsBindError.value = e.payload;
      });
      const unlistenReady = await listen<{ port: number }>('server-ready', e => {
        wsReady.value = true;
        runningWsPort.value = e.payload.port;
        wsBindError.value = null;
      });
      const unlistenWebReady = await listen<{ port: number }>('server-web-ready', () => {
        webReady.value = true;
        webBindError.value = null;
      });
      const unlistenWebError = await listen<ListenerBindError>('server-web-error', e => {
        webReady.value = false;
        webBindError.value = e.payload;
      });
      const unlistenActionError = await listen<{ error?: string; message?: string }>(
        'action-error',
        e => {
          const message = e.payload.error || e.payload.message || '';
          if (/Accessibility/i.test(message)) {
            accessibilityRecoveryRequested.value = true;
            void probePermission();
          }
        },
      );
      const unlistenUsbBridge = await listen<UsbBridgeStatus>('usb-bridge-status', e => {
        usbBridgeStatus.value = e.payload;
      });
      const unlistenDeviceInfo = await listen<{
        width: number;
        height: number;
        deviceName: string;
      }>('client-device-info', e => {
        clientDeviceSize.value = { width: e.payload.width, height: e.payload.height };
        clientDeviceName.value = e.payload.deviceName;
      });
      tauriUnlisteners.push(
        unlistenCount,
        unlistenError,
        unlistenReady,
        unlistenWebReady,
        unlistenWebError,
        unlistenActionError,
        unlistenUsbBridge,
        unlistenDeviceInfo,
      );

      const info = await invoke<ServerInfo>('get_server_info');
      serverIp.value = info.ip;
      serverPort.value = info.configuredWsPort || info.port;
      runningWsPort.value = info.runningWsPort;
      wsReady.value = info.wsReady;
      wsBindError.value = info.wsBindError;
      webReady.value = info.webReady;
      webBindError.value = info.webBindError;
      try {
        pairingToken.value = await invoke<string>('get_pairing_token');
      } catch (e) {
        console.error('Failed to load pairing token:', e);
      }
      await loadServerConfig(invoke);
      try {
        usbBridgeStatus.value = await invoke<UsbBridgeStatus>('get_usb_bridge_status');
      } catch (_) {
        usbBridgeStatus.value = null;
      }

      await probePermission();
      ensurePermissionPoll();
      window.addEventListener('focus', probePermission);
    } else {
      const fallback = {
        wsPort: serverPort.value,
        webEnabled: true,
        webPort: 8090,
        loopbackOnly: false,
      };
      serverIp.value = '192.168.18.5';
      pairingToken.value = 'preview-kom';
      wsReady.value = true;
      webReady.value = true;
      runningWsPort.value = serverPort.value;
      savedServerConfig.value = fallback;
      serverConfigDraft.value = toServerConfigDraft(fallback);
      serverConfigLoaded.value = true;
    }
  } catch (e) {
    console.error('Failed initialization:', e);
    if (!serverConfigLoaded.value) {
      const fallback = {
        wsPort: serverPort.value,
        webEnabled: false,
        webPort: 8090,
        loopbackOnly: false,
      };
      wsReady.value = true;
      runningWsPort.value = serverPort.value;
      savedServerConfig.value = fallback;
      serverConfigDraft.value = toServerConfigDraft(fallback);
      serverConfigLoaded.value = true;
    }
  }
});

const containerStyle = computed(() => {
  const isGenshin = layoutStore.layout.theme === 'genshin-01';
  return {
    // paddingTop: 'env(safe-area-inset-top)',
    // paddingBottom: 'env(safe-area-inset-bottom)',
    // height: 'calc(var(--vh, 1vh) * 100)',
    backgroundColor: isGenshin ? 'transparent' : 'var(--theme-bg)',
    backgroundImage: isGenshin ? "url('/themes/genshin/bg-02.jpg')" : 'none',
    backgroundSize: isGenshin ? 'cover' : 'auto',
    backgroundPosition: isGenshin ? 'center' : 'unset',
    backgroundRepeat: isGenshin ? 'no-repeat' : 'unset',
    backgroundAttachment: isGenshin ? 'fixed' : 'unset',
  };
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleEscKey);
  window.removeEventListener('keydown', handleClipboardShortcuts);
  window.removeEventListener('focus', probePermission);
  if (syncTimer !== null) clearTimeout(syncTimer);
  if (permissionPollTimer !== null) {
    clearInterval(permissionPollTimer);
    permissionPollTimer = null;
  }
  tauriUnlisteners.forEach(fn => fn());
  tauriUnlisteners = [];
});
</script>

<template>
  <div
    class="cyber-dashboard h-screen w-screen flex flex-col p-4 overflow-hidden gap-4 antialiased select-none relative"
    :style="containerStyle"
  >
    <!-- Error toast -->
    <ErrorToast
      :last-toast="layoutStore.lastToast"
      :toast-needs-accessibility="toastNeedsAccessibility"
      @dismiss="dismissToast"
      @scroll-to-accessibility="scrollToAccessibilityRecovery"
    />

    <!-- 1. Top Bar -->
    <TopNavHudHeader
      :server-ip="serverIp"
      :server-port="serverPort"
      :active-connections-count="activeConnectionsCount"
      :listener-health-badge="listenerHealthBadge"
      :web-client-url="webClientUrl"
      :sync-hint="syncHint"
      :copy-hint="copyHint"
      :web-copy-hint="webCopyHint"
      :ws-bind-error="wsBindError"
      :web-bind-error="webBindError"
      :saved-server-config="savedServerConfig"
      :mascot-state="mascotState"
      @copy-address="copyAddress"
      @copy-web-client-url="copyWebClientUrl"
      @sync-layout="
        () => {
          triggerMascotPulse('thinking', 1200);
          syncLayout();
        }
      "
      @open-settings="settingsOpen = true"
      @open-guide="openGuide"
      @poke-mascot="triggerMascotPulse('happy', 1500)"
    />

    <!-- Accessibility recovery panel (macOS) -->
    <AccessibilityRecoveryPanel
      ref="accessibilityRecoveryPanelRef"
      :show-accessibility-recovery="showAccessibilityRecovery"
      :input-permission-diagnostics="inputPermissionDiagnostics"
      :short-bundle-identifier="shortBundleIdentifier"
      :input-permission-action-text="inputPermissionActionText"
      :permission-copy-hint="permissionCopyHint"
      @copy-permission-detail="copyPermissionDetail"
      @open-accessibility-settings="openAccessibilitySettings"
      @probe-permission="probePermission"
    />

    <!-- 3-Zone Studio Workspace -->
    <div class="flex flex-1 overflow-hidden gap-4">
      <!-- Left Panel: Pages, Grid Size, Devices & QR -->
      <LeftSideBar
        v-model:selected-button-id="selectedButtonId"
        :server-ip="serverIp"
        :server-port="serverPort"
        :apk-connect-payload="apkConnectPayload"
        :apk-connect-qr-svg="apkConnectQrSvg"
        :web-client-url="webClientUrl"
        :web-client-qr-svg="webClientQrSvg"
        :ws-bind-error="wsBindError"
        :web-bind-error="webBindError"
        :saved-server-config="savedServerConfig"
        :active-connections-count="activeConnectionsCount"
        :client-device-name="clientDeviceName"
        @open-zoom-modal="openZoomModal"
        @open-guide-center="openGuide"
      />

      <!-- Center Area: Deck Canvas -->
      <MainPreview
        :selected-button-id="selectedButtonId"
        :client-device-size="clientDeviceSize"
        :client-device-name="clientDeviceName"
        @select-button="selectButton"
      />

      <!-- Right Panel: Button Inspector -->
      <ButtonInspector
        :selected-button-id="selectedButtonId"
        :is-mac="isMac"
        @open-app-picker="appPickerOpen = true"
        @open-guide-center="openGuide"
        @test-button="triggerMascotPulse('thinking', 1000)"
      />
    </div>

    <!-- Settings Modal -->
    <ModalSettings
      v-model="settingsOpen"
      :server-ip="serverIp"
      :server-port="serverPort"
      :ws-ready="wsReady"
      :running-ws-port="runningWsPort"
      :web-ready="webReady"
      :web-client-url="webClientUrl"
      :web-client-qr-svg="webClientQrSvg"
      :pairing-rotating="pairingRotating"
      :pairing-error="pairingError"
      :saved-server-config="savedServerConfig"
      :usb-bridge-status="usbBridgeStatus"
      :usb-policy-saving="usbPolicySaving"
      :active-theme="activeTheme"
      :autostart-on="autostartOn"
      :autostart-loading="autostartLoading"
      :server-config-draft="serverConfigDraft"
      :server-config-saving="serverConfigSaving"
      :server-config-error="serverConfigError"
      :server-config-validation-error="serverConfigValidationError"
      :has-pending-server-changes="hasPendingServerChanges"
      :network-settings-badge-text="networkSettingsBadgeText"
      :can-save-server-config="canSaveServerConfig"
      :server-config-save-hint="serverConfigSaveHint"
      :app-version="appVersion"
      :is-mac="isMac"
      @set-theme="setTheme"
      @toggle-autostart="toggleAutostart"
      @update-usb-policy="updateUsbPolicy"
      @save-network-settings-and-relaunch="saveNetworkSettingsAndRelaunch"
      @copy-web-client-url="copyWebClientUrl"
      @rotate-pairing-token="rotatePairingToken"
      @open-zoom-modal="openZoomModal"
      @open-image-zoom="openImageZoom"
      @open-accessibility-settings="openAccessibilitySettings"
      @handle-export="handleExport"
      @trigger-import="triggerImport"
      @open-external-link="openExternalLink"
    />

    <!-- Relaunch Dialog -->
    <transition name="fade">
      <div
        v-if="restartDialogOpen"
        class="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
      >
        <div class="cyber-modal w-[420px] max-w-full flex flex-col gap-4 p-5">
          <div class="flex items-center gap-3">
            <div
              class="h-9 w-9 rounded-lg border border-cyan-300/20 bg-cyan-400/10 flex items-center justify-center"
              :class="restartDialogFailed ? 'border-rose-300/30 bg-rose-400/10' : ''"
            >
              <Icon
                :icon="restartDialogFailed ? 'lucide:triangle-alert' : 'lucide:refresh-cw'"
                class="text-base"
                :class="restartDialogFailed ? 'text-rose-300' : 'text-cyan-300 animate-spin'"
              />
            </div>
            <div class="flex flex-col">
              <h3 class="text-xs font-bold text-slate-50 uppercase tracking-wider">
                {{
                  restartDialogFailed ? t('restart.restartFailedTitle') : t('restart.restartingTitle')
                }}
              </h3>
              <p class="text-[9px] text-slate-500 mt-0.5">
                {{
                  restartDialogFailed
                    ? t('restart.restartFailedSubtitle')
                    : t('restart.restartingSubtitle')
                }}
              </p>
            </div>
          </div>
          <p class="text-[11px] leading-relaxed text-slate-300">
            {{ restartDialogMessage }}
          </p>
          <div
            v-if="restartDialogFailed"
            class="rounded-lg border border-amber-300/20 bg-amber-400/10 px-3 py-2.5 text-[10px] leading-relaxed text-amber-100/90"
          >
            <div class="font-bold uppercase tracking-wider text-amber-200">
              {{ t('restart.manualChecklistTitle') }}
            </div>
            <ul class="mt-2 flex flex-col gap-1.5 text-slate-300">
              <li class="flex gap-2">
                <Icon icon="lucide:check" class="mt-0.5 text-xs text-amber-300 shrink-0" />
                {{ t('restart.stopCompanion') }}
              </li>
              <li class="flex gap-2">
                <Icon icon="lucide:check" class="mt-0.5 text-xs text-amber-300 shrink-0" />
                {{ t('restart.rerunDev') }}
              </li>
              <li class="flex gap-2">
                <Icon icon="lucide:check" class="mt-0.5 text-xs text-amber-300 shrink-0" />
                {{ t('restart.waitForListening') }}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </transition>

    <!-- App Picker Modal -->
    <AppPickerModal v-model="appPickerOpen" @select-app="handleAppSelected" />

    <!-- Guide Center Modal -->
    <GuideCenterModal
      v-model="guideCenterOpen"
      :active-topic="guideTopic"
      @apply-template="
        cmdVal => {
          if (selectedButton) {
            selectedButton.commandValue = cmdVal;
            layoutStore.updateLayout({ ...layoutStore.layout });
          }
        }
      "
    />

    <!-- QR Zoom Modal -->
    <QrZoomModal
      v-model="zoomModalOpen"
      :zoom-modal-title="zoomModalTitle"
      :zoom-modal-image-src="zoomModalImageSrc"
      :zoom-modal-qr-svg="zoomModalQrSvg"
      :zoom-modal-payload="zoomModalPayload"
      :zoom-modal-copy-hint="zoomModalCopyHint"
      @copy="copyZoomModalPayload"
    />

    <input
      ref="importInput"
      type="file"
      accept="application/json,.json"
      class="hidden"
      @change="handleImport"
    />
  </div>
</template>

<style>
@import '../assets/dashboard.css';
</style>
