<script setup lang="ts">
import { ref, watch, computed, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useLayoutStore } from '../../stores/layout';
import type { ActionType } from '../../types';
import { Icon, listIcons } from '@iconify/vue';
import { normalizeHex } from '../../lib/color';
import { mdiIcons, lucideIcons, materialIcons, siIcons } from '../../config/icons';
import Input from '../ui/Input.vue';

interface LinkUrlValidation {
  ok: boolean;
  domain?: string;
  reason?: string;
  normalized?: string;
}

const props = defineProps<{
  selectedButtonId: string | null;
  isMac: boolean;
}>();

const emit = defineEmits<{
  (e: 'openAppPicker'): void;
  (e: 'openGuideCenter', topic: 'browser' | 'shortcut' | 'firewall'): void;
}>();

const layoutStore = useLayoutStore();

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      inspector: {
        title: 'Inspector de botón',
        emptyHint: 'Selecciona un botón del Deck en el centro para editar su etiqueta, icono, color y acción.',
        test: 'Probar',
        copy: 'Copiar',
        paste: 'Pegar',
        dup: 'Duplicar',
        label: 'Etiqueta',
        labelPlaceholder: 'Nombre del botón',
        cellSize: 'Tamaño de celda',
        size1x1: '1×1 Normal',
        size2x1: '2×1 Ancho',
        colorPalette: 'Color / Fondo',
        hexPlaceholder: '#27272a',
        upload: 'Subir imagen',
        sizingOriginal: 'Original',
        sizingCover: 'Cubrir',
        sizingContain: 'Ajustar',
        sizingFill: 'Estirar',
        iconSearch: 'Buscar icono vectorial...',
        noIcons: 'Sin resultados',
        mode: 'Tipo de celda',
        modeAction: 'Acción',
        modeMonitor: 'Monitor PC',
        metricLabel: 'Métrica en vivo',
        metricCpu: 'Uso de CPU (%)',
        metricRam: 'Uso de RAM (%)',
        intervalLabel: 'Intervalo (segundos)',
        actionType: 'Tipo de acción',
        tabShortcut: 'Atajo',
        tabMedia: 'Multimedia',
        tabApp: 'App / .bat',
        tabCommand: 'Comando',
        tabLink: 'Enlace',
      },
      shortcut: {
        label: 'Combinación de teclas',
        placeholder: 'Ej. Ctrl+Shift+T o pulsa Grabar',
        record: 'Grabar',
        recording: 'Grabando...',
        holding: 'Pulsa las teclas... ({preview})',
        manualTitle: 'Asignación manual',
        finalKey: 'Tecla (ej. Q, F4, Space)',
        apply: 'Aplicar',
        presets: 'Atajos rápidos',
      },
      media: {
        label: 'Control multimedia',
        playPause: 'Reproducir / Pausar',
        volumeUp: 'Subir volumen (+)',
        volumeDown: 'Bajar volumen (-)',
        mute: 'Silenciar',
        next: 'Siguiente pista',
        prev: 'Pista anterior',
      },
      app: {
        label: 'Ruta de aplicación o script (.exe / .bat)',
        placeholder: 'Ej. C:\\Tools\\Organize\\ordenar_descargas.bat',
        browse: 'Explorar apps instaladas',
        presets: 'Accesos rápidos',
      },
      command: {
        label: 'Comando de consola (cmd / shell)',
        placeholder: 'Ej. explorer.exe C:\\Descargas',
        examples: 'Ver ejemplos de comandos',
        warning: 'El comando se ejecuta con los permisos de tu usuario.',
      },
      link: {
        label: 'Dirección URL',
        placeholder: 'https://...',
        testOpen: 'Abrir en navegador',
        enterUrl: 'Ingresa una URL con http:// o https://',
        onlyHttp: 'Solo se permiten URLs http:// o https://',
        missingHostname: 'Falta el dominio en la URL',
        noCredentials: 'No incluyas credenciales en la URL',
        invalidUrl: 'URL no válida',
      },
      toast: {
        duplicated: 'Botón duplicado en el primer espacio vacío.',
        noEmptySlots: 'No quedan espacios vacíos en esta página.',
        pngJpgOnly: 'Selecciona una imagen PNG o JPG.',
        imageCompressedWarning: 'Imagen comprimida (supera 20 KB).',
        shortcutResolved: 'Acceso directo resuelto',
        shortcutReadFailed: 'No se pudo leer el acceso directo',
        pastedShortcutSuccess: 'Ruta pegada correctamente',
        nothingToPaste: 'Nada para pegar; usa el selector de apps.',
        clipboardReadFailed: 'No se pudo leer el portapapeles.',
      },
    },
    en: {
      inspector: {
        title: 'Button Inspector',
        emptyHint: 'Select a button on the Deck canvas to edit its label, icon, color, and action.',
        test: 'Test',
        copy: 'Copy',
        paste: 'Paste',
        dup: 'Duplicate',
        label: 'Label',
        labelPlaceholder: 'Button label',
        cellSize: 'Cell Size',
        size1x1: '1×1 Standard',
        size2x1: '2×1 Wide',
        colorPalette: 'Color / Background',
        hexPlaceholder: '#27272a',
        upload: 'Upload image',
        sizingOriginal: 'Original',
        sizingCover: 'Cover',
        sizingContain: 'Contain',
        sizingFill: 'Fill',
        iconSearch: 'Search vector icons...',
        noIcons: 'No icons found',
        mode: 'Cell Mode',
        modeAction: 'Action',
        modeMonitor: 'PC Monitor',
        metricLabel: 'Live Metric',
        metricCpu: 'CPU Usage (%)',
        metricRam: 'RAM Usage (%)',
        intervalLabel: 'Interval (seconds)',
        actionType: 'Action Type',
        tabShortcut: 'Shortcut',
        tabMedia: 'Media',
        tabApp: 'App / .bat',
        tabCommand: 'Command',
        tabLink: 'Link',
      },
      shortcut: {
        label: 'Keyboard shortcut',
        placeholder: 'e.g. Ctrl+Shift+T or press Record',
        record: 'Record',
        recording: 'Recording...',
        holding: 'Press keys... ({preview})',
        manualTitle: 'Manual assignment',
        finalKey: 'Key (e.g. Q, F4, Space)',
        apply: 'Apply',
        presets: 'Quick presets',
      },
      media: {
        label: 'Media control',
        playPause: 'Play / Pause',
        volumeUp: 'Volume Up (+)',
        volumeDown: 'Volume Down (-)',
        mute: 'Mute',
        next: 'Next Track',
        prev: 'Previous Track',
      },
      app: {
        label: 'Application or script path (.exe / .bat)',
        placeholder: 'e.g. C:\\Tools\\Organize\\ordenar_descargas.bat',
        browse: 'Browse installed apps',
        presets: 'Quick apps',
      },
      command: {
        label: 'Shell command',
        placeholder: 'e.g. explorer.exe',
        examples: 'View command examples',
        warning: 'Runs with your current user privileges.',
      },
      link: {
        label: 'Website URL',
        placeholder: 'https://...',
        testOpen: 'Open in browser',
        enterUrl: 'Enter a URL starting with http:// or https://',
        onlyHttp: 'Only http:// or https:// allowed',
        missingHostname: 'Missing hostname',
        noCredentials: 'No credentials allowed in URL',
        invalidUrl: 'Invalid URL',
      },
      toast: {
        duplicated: 'Duplicated button to the first empty slot.',
        noEmptySlots: 'No empty slots left on this page.',
        pngJpgOnly: 'Please select a PNG or JPG image.',
        imageCompressedWarning: 'Compressed image exceeds 20 KB.',
        shortcutResolved: 'Shortcut resolved',
        shortcutReadFailed: 'Could not read shortcut',
        pastedShortcutSuccess: 'Path pasted successfully',
        nothingToPaste: 'Nothing to paste; use App Picker.',
        clipboardReadFailed: 'Could not read clipboard.',
      },
    },
  },
});

const STUDIO_SWATCHES = [
  { name: 'Grafito', value: '#27272a' },
  { name: 'Azul', value: '#2563eb' },
  { name: 'Esmeralda', value: '#059669' },
  { name: 'Coral', value: '#e11d48' },
  { name: 'Ámbar', value: '#d97706' },
  { name: 'Púrpura', value: '#7c3aed' },
  { name: 'Índigo', value: '#4f46e5' },
  { name: 'Oscuro', value: '#181a20' },
];

const activeTab = ref<ActionType>('shortcut');
const appPathHint = ref('');

const selectedButton = computed(() => {
  return layoutStore.currentButtons.find((btn) => btn.id === props.selectedButtonId) || null;
});

watch(selectedButton, (newVal) => {
  if (newVal) {
    activeTab.value = newVal.actionType;
  }
});

const saveButtonSettings = () => {
  if (selectedButton.value && selectedButton.value.buttonKind !== 'monitor') {
    selectedButton.value.actionType = activeTab.value;
  }
  layoutStore.updateLayout({ ...layoutStore.layout });
};

const testSelectedButton = () => {
  if (!selectedButton.value) return;
  layoutStore.pressButton(selectedButton.value);
};

// --- Hex Color ---
const hexDraft = ref('');
const hexDraftValid = ref(true);
const hexInputFocused = ref(false);

watch(
  () => selectedButton.value?.backgroundColor,
  (val) => {
    if (hexInputFocused.value) return;
    hexDraft.value = val ?? '';
    hexDraftValid.value = true;
  },
  { immediate: true },
);

function onHexDraftInput() {
  const stripped = hexDraft.value.trim().replace(/^#/, '');
  hexDraftValid.value = stripped.length < 3 || normalizeHex(hexDraft.value) !== null;
}
function onHexDraftFocus() {
  hexInputFocused.value = true;
}
function onHexDraftBlur() {
  hexInputFocused.value = false;
  if (!selectedButton.value) return;
  const out = normalizeHex(hexDraft.value);
  if (out) {
    selectedButton.value.backgroundColor = out;
    hexDraft.value = out;
    hexDraftValid.value = true;
    saveButtonSettings();
  } else {
    hexDraft.value = selectedButton.value.backgroundColor;
    hexDraftValid.value = true;
  }
}

const selectSwatch = (hex: string) => {
  if (!selectedButton.value) return;
  selectedButton.value.backgroundColor = hex;
  hexDraft.value = hex;
  saveButtonSettings();
};

const setColSpan = (span: 1 | 2) => {
  if (!selectedButton.value) return;
  selectedButton.value.colSpan = span;
  saveButtonSettings();
};

const setButtonKind = (kind: 'action' | 'monitor') => {
  if (!selectedButton.value) return;
  selectedButton.value.buttonKind = kind;
  if (kind === 'monitor') {
    if (!selectedButton.value.monitorConfig) {
      selectedButton.value.monitorConfig = { metricType: 'cpu_percent', intervalMs: 5000 };
    }
  } else {
    selectedButton.value.monitorConfig = undefined;
  }
  saveButtonSettings();
};

const duplicateSelected = () => {
  if (!selectedButton.value) return;
  const ok = layoutStore.duplicateButtonConfig(selectedButton.value.id);
  layoutStore.lastToast = {
    kind: ok ? 'info' : 'error',
    message: ok ? t('toast.duplicated') : t('toast.noEmptySlots'),
    at: Date.now(),
  };
};

// --- Icon Picker ---
const searchQuery = ref('');
const activeIconGroup = ref<'lucide' | 'mdi' | 'material' | 'si'>('lucide');
const visibleCount = ref(80);
const iconScrollRef = ref<HTMLElement | null>(null);
const sentinelRef = ref<HTMLElement | null>(null);

const prefixMap: Record<'mdi' | 'lucide' | 'material' | 'si', string> = {
  mdi: 'mdi',
  lucide: 'lucide',
  material: 'material-symbols',
  si: 'simple-icons',
};

const filteredIcons = computed(() => {
  const group = activeIconGroup.value;
  const pool =
    group === 'lucide'
      ? lucideIcons
      : group === 'mdi'
        ? mdiIcons
        : group === 'material'
          ? materialIcons
          : siIcons;

  if (!searchQuery.value || group === 'si') {
    if (!searchQuery.value) return pool;
    return pool.filter((ico) => ico.toLowerCase().includes(searchQuery.value.toLowerCase()));
  }

  const q = searchQuery.value.toLowerCase();
  const all = listIcons(undefined, prefixMap[group]);
  if (all.length > 0) {
    return all.filter((name) => name.toLowerCase().includes(q)).slice(0, 160);
  }
  return pool.filter((ico) => ico.toLowerCase().includes(q));
});

const visibleIcons = computed(() => filteredIcons.value.slice(0, visibleCount.value));

watch(filteredIcons, () => {
  visibleCount.value = 80;
});

let iconObserver: IntersectionObserver | null = null;
watch(
  sentinelRef,
  (newSentinel) => {
    iconObserver?.disconnect();
    iconObserver = null;
    if (newSentinel && iconScrollRef.value) {
      iconObserver = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) visibleCount.value += 60;
        },
        { root: iconScrollRef.value, threshold: 0.1 },
      );
      iconObserver.observe(newSentinel);
    }
  },
  { flush: 'post' },
);

const selectIconForButton = (icoName: string) => {
  if (!selectedButton.value) return;
  selectedButton.value.icon = icoName;
  saveButtonSettings();
};

const handleCustomIconUpload = (e: Event) => {
  const target = e.target as HTMLInputElement;
  const file = target.files?.[0];
  if (!file || !selectedButton.value) return;

  if (!file.type.startsWith('image/')) {
    layoutStore.lastToast = { kind: 'error', message: t('toast.pngJpgOnly'), at: Date.now() };
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 96;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, size, size);
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const dataURL = canvas.toDataURL('image/png');
        if (dataURL.length > 28057) {
          layoutStore.lastToast = {
            kind: 'info',
            message: t('toast.imageCompressedWarning'),
            at: Date.now(),
          };
        }
        selectedButton.value!.icon = dataURL;
        saveButtonSettings();
      }
    };
    img.src = event.target?.result as string;
  };
  reader.readAsDataURL(file);
};

// --- Shortcut Recording ---
const isRecording = ref(false);
const pendingMods = ref({ ctrl: false, shift: false, alt: false, meta: false });
const heldKeys = ref<Set<string>>(new Set());
const manualKey = ref('');

const metaLabel = computed(() => (props.isMac ? 'Cmd' : 'Win'));
const altLabel = computed(() => (props.isMac ? 'Opt' : 'Alt'));

const toggleMod = (mod: 'ctrl' | 'shift' | 'alt' | 'meta') => {
  pendingMods.value[mod] = !pendingMods.value[mod];
};

const buildModifiers = (e?: KeyboardEvent): string[] => {
  const mods: string[] = [];
  if (pendingMods.value.ctrl || e?.ctrlKey) mods.push('Ctrl');
  if (pendingMods.value.shift || e?.shiftKey) mods.push('Shift');
  if (pendingMods.value.alt || e?.altKey) mods.push('Alt');
  if (pendingMods.value.meta || e?.metaKey) mods.push('Meta');
  return mods;
};

const currentRecordingPreview = computed(() => {
  const m = buildModifiers();
  const b = Array.from(heldKeys.value);
  return m.length === 0 && b.length === 0 ? '...' : [...m, ...b].join(' + ');
});

const stopRecordingListeners = () => {
  isRecording.value = false;
  pendingMods.value = { ctrl: false, shift: false, alt: false, meta: false };
  heldKeys.value.clear();
  window.removeEventListener('keydown', handleKeyDown, true);
  window.removeEventListener('keyup', handleKeyUp, true);
  window.removeEventListener('blur', handleWindowBlur);
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (!isRecording.value || !selectedButton.value) return;
  e.preventDefault();
  e.stopPropagation();
  let keyName = e.key;
  if (keyName === 'Control') {
    pendingMods.value.ctrl = true;
    return;
  }
  if (keyName === 'Shift') {
    pendingMods.value.shift = true;
    return;
  }
  if (keyName === 'Alt') {
    pendingMods.value.alt = true;
    return;
  }
  if (keyName === 'Meta') {
    pendingMods.value.meta = true;
    return;
  }
  if (keyName === ' ') keyName = 'Space';
  else if (keyName === 'Escape') keyName = 'Esc';
  else if (keyName.length === 1) keyName = keyName.toUpperCase();
  heldKeys.value.add(keyName);
};

const handleKeyUp = (e: KeyboardEvent) => {
  if (!isRecording.value || !selectedButton.value) return;
  let keyName = e.key;
  if (keyName === 'Control') {
    pendingMods.value.ctrl = false;
    return;
  }
  if (keyName === 'Shift') {
    pendingMods.value.shift = false;
    return;
  }
  if (keyName === 'Alt') {
    pendingMods.value.alt = false;
    return;
  }
  if (keyName === 'Meta') {
    pendingMods.value.meta = false;
    return;
  }
  if (keyName === ' ') keyName = 'Space';
  else if (keyName === 'Escape') keyName = 'Esc';
  else if (keyName.length === 1) keyName = keyName.toUpperCase();
  if (keyName === 'PrintScreen') heldKeys.value.add(keyName);

  if (heldKeys.value.size > 0) {
    e.preventDefault();
    e.stopPropagation();
    selectedButton.value.shortcutValue = [...buildModifiers(e), ...Array.from(heldKeys.value)].join('+');
    stopRecordingListeners();
    saveButtonSettings();
  }
};

const handleWindowBlur = () => {
  if (isRecording.value) stopRecordingListeners();
};

const toggleRecording = () => {
  if (isRecording.value) {
    stopRecordingListeners();
  } else {
    isRecording.value = true;
    manualKey.value = '';
    heldKeys.value.clear();
    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', handleWindowBlur);
  }
};

const applyManualKey = (keyName: string) => {
  if (!selectedButton.value) return;
  const mods = buildModifiers();
  if (mods.length === 0 && !keyName) return;
  selectedButton.value.shortcutValue = [...mods, keyName].filter(Boolean).join('+');
  stopRecordingListeners();
  saveButtonSettings();
};

onUnmounted(() => {
  stopRecordingListeners();
  iconObserver?.disconnect();
});

const shortcutPresets = [
  { label: 'Copiar (Ctrl+C)', value: 'Ctrl+C' },
  { label: 'Pegar (Ctrl+V)', value: 'Ctrl+V' },
  { label: 'Deshacer (Ctrl+Z)', value: 'Ctrl+Z' },
  { label: 'Guardar (Ctrl+S)', value: 'Ctrl+S' },
  { label: 'Captura (Win+Shift+S)', value: 'Win+Shift+S' },
  { label: 'Escritorio (Win+D)', value: 'Win+D' },
  { label: 'Bloquear (Win+L)', value: 'Win+L' },
  { label: 'Adm. Tareas', value: 'Ctrl+Shift+Escape' },
];

const appPresets = computed(() =>
  props.isMac
    ? [
        { name: 'Chrome', path: '/Applications/Google Chrome.app', icon: 'lucide:chrome' },
        { name: 'Terminal', path: '/System/Applications/Utilities/Terminal.app', icon: 'lucide:terminal' },
        { name: 'Spotify', path: '/Applications/Spotify.app', icon: 'lucide:music' },
      ]
    : [
        { name: 'Ordenar Descargas', path: 'C:\\Tools\\Organize\\ordenar_descargas.bat', icon: 'lucide:folder-sync' },
        { name: 'Chrome', path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', icon: 'lucide:chrome' },
        { name: 'Terminal', path: 'C:\\Windows\\System32\\cmd.exe', icon: 'lucide:terminal' },
        { name: 'Explorador', path: 'C:\\Windows\\explorer.exe', icon: 'lucide:folder' },
      ],
);

const applyAppPreset = (preset: { name: string; path: string; icon: string }) => {
  if (!selectedButton.value) return;
  selectedButton.value.label = preset.name;
  selectedButton.value.icon = preset.icon;
  selectedButton.value.appPath = preset.path;
  saveButtonSettings();
};

const handleAppPathPaste = async (e: ClipboardEvent) => {
  const raw = e.clipboardData?.getData('text') ?? '';
  const text = raw.trim().replace(/^"|"$/g, '');
  if (!selectedButton.value || !window.__TAURI_INTERNALS__) return;

  if (text.toLowerCase().endsWith('.lnk')) {
    e.preventDefault();
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      selectedButton.value.appPath = await invoke<string>('resolve_shortcut', { lnkPath: text });
      saveButtonSettings();
      appPathHint.value = t('toast.shortcutResolved');
    } catch {
      appPathHint.value = t('toast.shortcutReadFailed');
    }
    setTimeout(() => (appPathHint.value = ''), 3000);
  }
};

const linkUrlValidation = computed<LinkUrlValidation>(() => {
  if (!selectedButton.value || selectedButton.value.actionType !== 'link') return { ok: false };
  const trimmed = (selectedButton.value.linkUrl ?? '').trim();
  if (!trimmed) return { ok: false, reason: t('link.enterUrl') };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false, reason: t('link.onlyHttp') };
    }
    if (!parsed.hostname) return { ok: false, reason: t('link.missingHostname') };
    if (parsed.username || parsed.password) return { ok: false, reason: t('link.noCredentials') };
    return { ok: true, domain: parsed.hostname, normalized: parsed.toString() };
  } catch {
    return { ok: false, reason: t('link.invalidUrl') };
  }
});

const testOpenLink = async () => {
  if (!linkUrlValidation.value.ok || !linkUrlValidation.value.normalized) return;
  const url = linkUrlValidation.value.normalized;
  if (window.__TAURI_INTERNALS__) {
    const { invoke } = await import('@tauri-apps/api/core');
    await invoke('open_external_link', { url }).catch(console.error);
  } else {
    window.open(url, '_blank', 'noopener');
  }
};
</script>

<template>
  <aside
    class="w-[340px] shrink-0 bg-[#181A20]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col gap-4 overflow-y-auto cyber-scroll shadow-xl"
  >
    <!-- Header -->
    <div class="flex items-center justify-between border-b border-white/10 pb-3">
      <div class="flex items-center gap-2">
        <Icon icon="lucide:sliders-horizontal" class="text-sm text-blue-400" />
        <h2 class="cyber-section-title">{{ t('inspector.title') }}</h2>
      </div>

      <div v-if="selectedButton" class="flex items-center gap-1">
        <button
          type="button"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold transition-colors cursor-pointer"
          @click="testSelectedButton"
        >
          <Icon icon="lucide:play" class="text-[11px]" />
          <span>{{ t('inspector.test') }}</span>
        </button>
        <button
          type="button"
          class="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
          :title="t('inspector.copy')"
          @click="layoutStore.copyButtonConfig(selectedButton)"
        >
          <Icon icon="lucide:copy" class="text-xs" />
        </button>
        <button
          v-if="layoutStore.hasCopiedButton"
          type="button"
          class="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
          :title="t('inspector.paste')"
          @click="layoutStore.pasteButtonConfig(selectedButton.id)"
        >
          <Icon icon="lucide:clipboard-paste" class="text-xs" />
        </button>
        <button
          type="button"
          class="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
          :title="t('inspector.dup')"
          @click="duplicateSelected"
        >
          <Icon icon="lucide:copy-plus" class="text-xs" />
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-if="!selectedButton"
      class="flex-1 flex flex-col items-center justify-center text-center px-4 gap-3 text-zinc-500"
    >
      <div class="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
        <Icon icon="lucide:mouse-pointer-click" class="text-xl text-zinc-400" />
      </div>
      <p class="text-xs leading-relaxed">{{ t('inspector.emptyHint') }}</p>
    </div>

    <!-- Inspector Form -->
    <template v-else>
      <!-- Label + Cell Size -->
      <div class="grid grid-cols-3 gap-2.5">
        <div class="col-span-2 flex flex-col gap-1">
          <label class="cyber-input-label">{{ t('inspector.label') }}</label>
          <Input
            v-model="selectedButton.label"
            :placeholder="t('inspector.labelPlaceholder')"
            @input="saveButtonSettings"
          />
        </div>
        <div class="flex flex-col gap-1">
          <label class="cyber-input-label">{{ t('inspector.cellSize') }}</label>
          <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10 h-9">
            <button
              type="button"
              class="rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
              :class="
                (selectedButton.colSpan ?? 1) === 1
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              "
              @click="setColSpan(1)"
            >
              1×1
            </button>
            <button
              type="button"
              class="rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
              :class="
                selectedButton.colSpan === 2
                  ? 'bg-white/15 text-white'
                  : 'text-zinc-400 hover:text-zinc-200'
              "
              @click="setColSpan(2)"
            >
              2×1
            </button>
          </div>
        </div>
      </div>

      <!-- Color Palette -->
      <div class="flex flex-col gap-2">
        <div class="flex items-center justify-between">
          <label class="cyber-input-label">{{ t('inspector.colorPalette') }}</label>
          <div class="flex items-center gap-1.5">
            <input
              v-model="hexDraft"
              type="text"
              maxlength="7"
              :placeholder="t('inspector.hexPlaceholder')"
              class="w-20 px-2 py-0.5 rounded-lg bg-[#0B0C0F] border text-[11px] font-mono text-zinc-200 focus:outline-none"
              :class="hexDraftValid ? 'border-white/10' : 'border-rose-500/60'"
              @input="onHexDraftInput"
              @focus="onHexDraftFocus"
              @blur="onHexDraftBlur"
              @keydown.enter="($event.target as HTMLInputElement).blur()"
            />
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <button
            v-for="swatch in STUDIO_SWATCHES"
            :key="swatch.value"
            type="button"
            class="h-7 w-7 rounded-xl border transition-transform cursor-pointer hover:scale-105"
            :class="
              selectedButton.backgroundColor.toLowerCase() === swatch.value.toLowerCase()
                ? 'border-white ring-2 ring-white/40'
                : 'border-white/15'
            "
            :style="{ backgroundColor: swatch.value }"
            :title="swatch.name"
            @click="selectSwatch(swatch.value)"
          />
        </div>
      </div>

      <!-- Vector Icon Picker -->
      <div class="flex flex-col gap-2 border-t border-white/10 pt-3">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1 bg-[#0B0C0F]/75 border border-white/10 rounded-xl p-1">
            <button
              v-for="grp in (['lucide', 'mdi', 'material', 'si'] as const)"
              :key="grp"
              type="button"
              class="px-2 py-0.5 rounded-lg text-[10px] font-semibold uppercase cursor-pointer transition-colors"
              :class="
                activeIconGroup === grp ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'
              "
              @click="activeIconGroup = grp"
            >
              {{ grp === 'si' ? 'Brand' : grp }}
            </button>
          </div>

          <label
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-zinc-200 cursor-pointer"
          >
            <Icon icon="lucide:image-plus" class="text-xs" />
            <span>{{ t('inspector.upload') }}</span>
            <input type="file" accept="image/png,image/jpeg" class="hidden" @change="handleCustomIconUpload" />
          </label>
        </div>

        <input
          v-model="searchQuery"
          type="text"
          :placeholder="t('inspector.iconSearch')"
          class="w-full px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/60"
        />

        <div
          ref="iconScrollRef"
          class="grid grid-cols-6 gap-1.5 max-h-36 overflow-y-auto cyber-scroll p-1.5 rounded-xl bg-[#0B0C0F]/60 border border-white/10"
        >
          <button
            v-for="ico in visibleIcons"
            :key="ico"
            type="button"
            class="h-9 rounded-lg flex items-center justify-center transition-all cursor-pointer"
            :class="
              selectedButton.icon === ico
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-white/5 hover:bg-white/10 text-zinc-300'
            "
            :title="ico"
            @click="selectIconForButton(ico)"
          >
            <Icon :icon="ico" class="text-base" />
          </button>
          <div ref="sentinelRef" class="col-span-6 h-2" />
          <div v-if="visibleIcons.length === 0" class="col-span-6 py-4 text-center text-[11px] text-zinc-500">
            {{ t('inspector.noIcons') }}
          </div>
        </div>
      </div>

      <!-- Cell Mode & Action Type -->
      <div class="flex flex-col gap-2.5 border-t border-white/10 pt-3">
        <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
          <button
            type="button"
            class="py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
            :class="
              (selectedButton.buttonKind ?? 'action') === 'action'
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonKind('action')"
          >
            {{ t('inspector.modeAction') }}
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors"
            :class="
              selectedButton.buttonKind === 'monitor'
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonKind('monitor')"
          >
            {{ t('inspector.modeMonitor') }}
          </button>
        </div>

        <!-- Monitor Mode -->
        <div v-if="selectedButton.buttonKind === 'monitor' && selectedButton.monitorConfig" class="flex flex-col gap-2">
          <label class="cyber-input-label">{{ t('inspector.metricLabel') }}</label>
          <select
            v-model="selectedButton.monitorConfig.metricType"
            class="cyber-select px-3 py-2 text-xs"
            @change="saveButtonSettings"
          >
            <option value="cpu_percent">{{ t('inspector.metricCpu') }}</option>
            <option value="ram_percent">{{ t('inspector.metricRam') }}</option>
          </select>
        </div>

        <!-- Action Mode -->
        <template v-else>
          <div class="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
            <button
              v-for="tab in ([
                { id: 'shortcut', label: t('inspector.tabShortcut') },
                { id: 'media', label: t('inspector.tabMedia') },
                { id: 'app', label: t('inspector.tabApp') },
                { id: 'command', label: t('inspector.tabCommand') },
                { id: 'link', label: t('inspector.tabLink') },
              ] as const)"
              :key="tab.id"
              type="button"
              class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors truncate px-1"
              :class="
                activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-zinc-200'
              "
              @click="
                activeTab = tab.id;
                saveButtonSettings();
              "
            >
              {{ tab.label }}
            </button>
          </div>

          <!-- Shortcut Tab -->
          <div v-if="activeTab === 'shortcut'" class="flex flex-col gap-2">
            <label class="cyber-input-label">{{ t('shortcut.label') }}</label>
            <div class="flex items-center gap-1.5">
              <input
                v-model="selectedButton.shortcutValue"
                type="text"
                :placeholder="t('shortcut.placeholder')"
                class="flex-1 px-3 py-2 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-blue-500/60"
                @input="saveButtonSettings"
              />
              <button
                type="button"
                class="px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
                :class="
                  isRecording
                    ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                    : 'bg-white/10 hover:bg-white/15 text-white'
                "
                @click="toggleRecording"
              >
                {{ isRecording ? t('shortcut.recording') : t('shortcut.record') }}
              </button>
            </div>
            <p v-if="isRecording" class="text-[11px] text-amber-300">
              {{ t('shortcut.holding', { preview: currentRecordingPreview }) }}
            </p>

            <div class="flex items-center gap-1 flex-wrap mt-1">
              <button
                v-for="mod in ([
                  { key: 'ctrl', label: 'Ctrl' },
                  { key: 'shift', label: 'Shift' },
                  { key: 'alt', label: altLabel },
                  { key: 'meta', label: metaLabel },
                ] as const)"
                :key="mod.key"
                type="button"
                class="px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer"
                :class="
                  pendingMods[mod.key]
                    ? 'bg-blue-600/25 border-blue-500/50 text-blue-200'
                    : 'bg-white/5 border-white/10 text-zinc-400'
                "
                @click="toggleMod(mod.key)"
              >
                {{ mod.label }}
              </button>
              <input
                v-model="manualKey"
                type="text"
                :placeholder="t('shortcut.finalKey')"
                class="flex-1 min-w-[90px] px-2 py-1 rounded-lg bg-[#0B0C0F] border border-white/10 text-[11px] text-zinc-200"
              />
              <button
                type="button"
                class="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-semibold text-white cursor-pointer"
                @click="applyManualKey(manualKey)"
              >
                {{ t('shortcut.apply') }}
              </button>
            </div>

            <div class="flex flex-wrap gap-1.5 mt-1">
              <button
                v-for="preset in shortcutPresets"
                :key="preset.value"
                type="button"
                class="cyber-preset-btn px-2 py-1 text-[10px] font-medium"
                @click="
                  selectedButton.shortcutValue = preset.value;
                  saveButtonSettings();
                "
              >
                {{ preset.label }}
              </button>
            </div>
          </div>

          <!-- Media Tab -->
          <div v-else-if="activeTab === 'media'" class="flex flex-col gap-2">
            <label class="cyber-input-label">{{ t('media.label') }}</label>
            <select
              v-model="selectedButton.mediaAction"
              class="cyber-select px-3 py-2 text-xs"
              @change="saveButtonSettings"
            >
              <option value="play_pause">{{ t('media.playPause') }}</option>
              <option value="volume_up">{{ t('media.volumeUp') }}</option>
              <option value="volume_down">{{ t('media.volumeDown') }}</option>
              <option value="mute">{{ t('media.mute') }}</option>
              <option value="next">{{ t('media.next') }}</option>
              <option value="prev">{{ t('media.prev') }}</option>
            </select>
          </div>

          <!-- App / .bat Tab -->
          <div v-else-if="activeTab === 'app'" class="flex flex-col gap-2">
            <label class="cyber-input-label">{{ t('app.label') }}</label>
            <input
              v-model="selectedButton.appPath"
              type="text"
              :placeholder="t('app.placeholder')"
              class="w-full px-3 py-2 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-blue-500/60"
              @input="saveButtonSettings"
              @paste="handleAppPathPaste"
            />
            <p v-if="appPathHint" class="text-[11px] text-emerald-300">{{ appPathHint }}</p>
            <button
              type="button"
              class="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer flex items-center justify-center gap-1.5"
              @click="emit('openAppPicker')"
            >
              <Icon icon="lucide:app-window" class="text-xs" />
              <span>{{ t('app.browse') }}</span>
            </button>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="preset in appPresets"
                :key="preset.name"
                type="button"
                class="cyber-preset-btn px-2 py-1 text-[10px] font-medium inline-flex items-center gap-1"
                @click="applyAppPreset(preset)"
              >
                <Icon :icon="preset.icon" class="text-[11px]" />
                <span>{{ preset.name }}</span>
              </button>
            </div>
          </div>

          <!-- Command Tab -->
          <div v-else-if="activeTab === 'command'" class="flex flex-col gap-2">
            <div class="flex items-center justify-between">
              <label class="cyber-input-label">{{ t('command.label') }}</label>
              <button
                type="button"
                class="text-[10px] text-blue-400 hover:underline cursor-pointer"
                @click="emit('openGuideCenter', 'shortcut')"
              >
                {{ t('command.examples') }}
              </button>
            </div>
            <textarea
              v-model="selectedButton.commandValue"
              rows="3"
              :placeholder="t('command.placeholder')"
              class="w-full px-3 py-2 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-blue-500/60"
              @input="saveButtonSettings"
            />
            <p class="text-[10px] text-zinc-500">{{ t('command.warning') }}</p>
          </div>

          <!-- Link Tab -->
          <div v-else-if="activeTab === 'link'" class="flex flex-col gap-2">
            <label class="cyber-input-label">{{ t('link.label') }}</label>
            <input
              v-model="selectedButton.linkUrl"
              type="url"
              :placeholder="t('link.placeholder')"
              class="w-full px-3 py-2 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-zinc-100 focus:outline-none focus:border-blue-500/60"
              @input="saveButtonSettings"
            />
            <p v-if="linkUrlValidation.reason" class="text-[11px] text-rose-400">
              {{ linkUrlValidation.reason }}
            </p>
            <button
              type="button"
              :disabled="!linkUrlValidation.ok"
              class="py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-zinc-200 cursor-pointer disabled:opacity-40"
              @click="testOpenLink"
            >
              {{ t('link.testOpen') }}
            </button>
          </div>
        </template>
      </div>
    </template>
  </aside>
</template>
