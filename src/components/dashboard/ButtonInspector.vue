<script setup lang="ts">
import { ref, watch, computed, onUnmounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useLayoutStore } from '../../stores/layout';
import type { ActionType, WidgetType } from '../../types';
import { Icon } from '@iconify/vue';
import { normalizeHex } from '../../lib/color';
import Input from '../ui/Input.vue';
import StudioIcon from '../StudioIcon.vue';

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
  (e: 'testButton'): void;
}>();

const layoutStore = useLayoutStore();

const { t } = useI18n({
  useScope: 'local',
  messages: {
    es: {
      inspector: {
        title: 'Inspector de tecla',
        emptyHint: 'Selecciona una tecla del hardware KOM en el centro para editar su ícono, tamaño, estilo y acción.',
        test: 'Probar',
        delete: 'Eliminar',
        moveBack: 'Mover atrás',
        moveForward: 'Mover adelante',
        copy: 'Copiar',
        paste: 'Pegar',
        dup: 'Duplicar',
        label: 'Etiqueta',
        labelPlaceholder: 'Nombre de la tecla',
        showLabel: 'Mostrar texto',
        bentoSize: 'Tamaño Bento',
        keyStyle: 'Estilo de tecla',
        styleElgato: 'Retroiluminado',
        styleSolid: 'Sólido',
        hexPlaceholder: '#3b82f6',
        tabApps: 'Apps y Marcas',
        tabSystem: 'Sistema',
        tabCustom: 'Imagen',
        iconifyPlaceholder: 'Buscar miles de logos (Spotify, Twitch, Notion...)',
        iconifySearching: 'Buscando en Iconify...',
        upload: 'Subir PNG / JPG / GIF',
        uploadHint: 'Sube un ícono o GIF desde tu equipo.',
        modeAction: 'Acción',
        modeMonitor: 'Monitor',
        modeWidget: 'Widget',
        metricLabel: 'Métrica en vivo',
        metricCpu: 'Uso de CPU (%)',
        metricRam: 'Uso de RAM (%)',
        widgetTypeLabel: 'Tipo de Widget',
        widgetClock: 'Reloj',
        widgetWeather: 'Clima',
        widgetClockWeather: 'Reloj + Clima',
        widgetSysStats: 'CPU / RAM',
        widgetSocial: 'Redes',
        widgetCalendar: 'Calendario',
        widgetGmail: 'Gmail',
        widgetNotes: 'Notas',
        widgetMascot: 'Mascota KOM',
        widgetPhoto: 'Foto / GIF',
        widgetEmbed: 'Web / Video',
        cityLabel: 'Ciudad (Open-Meteo)',
        showSeconds: 'Mostrar segundos',
        imageUrlLabel: 'URL de imagen o GIF (o sube abajo)',
        embedUrlLabel: 'URL de YouTube, Twitch o web embebible',
        calendarIcsLabel: 'URL secreta iCal (.ics) de Google Calendar (opcional)',
        gmailEndpointLabel: 'Endpoint / Webhook de Gmail (opcional)',
        notesLabel: 'Recordatorios (uno por línea)',
        mascotAutoHint: 'KOM reacciona automáticamente por voz, IA e inactividad.',
        tabShortcut: 'Atajo',
        tabMedia: 'Media',
        tabApp: 'App / .bat',
        tabCommand: 'Cmd',
        tabLink: 'Link',
      },
      shortcut: {
        label: 'Combinación de teclas',
        placeholder: 'Ej. Ctrl+Shift+T o pulsa Grabar',
        record: 'Grabar',
        recording: 'Grabando...',
        holding: 'Pulsa las teclas... ({preview})',
        finalKey: 'Tecla (ej. Q, F4, Space)',
        apply: 'Aplicar',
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
        label: 'Ruta de programa o script (.exe / .bat)',
        placeholder: 'Ej. C:\\Tools\\Organize\\ordenar_descargas.bat',
        browse: 'Elegir programa de mi PC',
      },
      command: {
        label: 'Comando de consola',
        placeholder: 'Ej. explorer.exe',
        examples: 'Ver ejemplos',
        warning: 'Se ejecuta con los permisos de tu usuario.',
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
        duplicated: 'Tecla duplicada en el primer espacio vacío.',
        noEmptySlots: 'No quedan espacios vacíos en esta página.',
        pngJpgOnly: 'Selecciona una imagen PNG, JPG o GIF.',
        shortcutResolved: 'Acceso directo resuelto',
        shortcutReadFailed: 'No se pudo leer el acceso directo',
      },
    },
    en: {
      inspector: {
        title: 'Key Inspector',
        emptyHint: 'Select a key on the KOM canvas to edit its icon, size, style, and action.',
        test: 'Test',
        delete: 'Delete',
        moveBack: 'Move back',
        moveForward: 'Move forward',
        copy: 'Copy',
        paste: 'Paste',
        dup: 'Duplicate',
        label: 'Label',
        labelPlaceholder: 'Key label',
        showLabel: 'Show text',
        bentoSize: 'Bento Size',
        keyStyle: 'Key Style',
        styleElgato: 'Backlit LCD',
        styleSolid: 'Solid',
        hexPlaceholder: '#3b82f6',
        tabApps: 'Apps & Brands',
        tabSystem: 'System',
        tabCustom: 'Image',
        iconifyPlaceholder: 'Search thousands of icons (Spotify, Twitch, Notion...)',
        iconifySearching: 'Searching Iconify...',
        upload: 'Upload PNG / JPG / GIF',
        uploadHint: 'Upload an icon or GIF from your computer.',
        modeAction: 'Action',
        modeMonitor: 'Monitor',
        modeWidget: 'Widget',
        metricLabel: 'Live Metric',
        metricCpu: 'CPU Usage (%)',
        metricRam: 'RAM Usage (%)',
        widgetTypeLabel: 'Widget Type',
        widgetClock: 'Clock & Date',
        widgetWeather: 'Weather',
        widgetMascot: 'KOM Mascot',
        widgetPhoto: 'Photo / GIF',
        widgetEmbed: 'Mini Player / Embed',
        cityLabel: 'City (Open-Meteo)',
        showSeconds: 'Show seconds',
        imageUrlLabel: 'Image or GIF URL (or upload below)',
        embedUrlLabel: 'YouTube, Twitch or embeddable URL',
        testGesturesTitle: 'Test KOM gestures',
        tabShortcut: 'Shortcut',
        tabMedia: 'Media',
        tabApp: 'App / .bat',
        tabCommand: 'Cmd',
        tabLink: 'Link',
      },
      shortcut: {
        label: 'Keyboard shortcut',
        placeholder: 'e.g. Ctrl+Shift+T or press Record',
        record: 'Record',
        recording: 'Recording...',
        holding: 'Press keys... ({preview})',
        finalKey: 'Key (e.g. Q, F4, Space)',
        apply: 'Apply',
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
        browse: 'Choose program from PC',
      },
      command: {
        label: 'Shell command',
        placeholder: 'e.g. explorer.exe',
        examples: 'View examples',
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
        duplicated: 'Duplicated key to first empty slot.',
        noEmptySlots: 'No empty slots left on this page.',
        pngJpgOnly: 'Please select a PNG, JPG or GIF.',
        shortcutResolved: 'Shortcut resolved',
        shortcutReadFailed: 'Could not read shortcut',
      },
    },
  },
});

const BRAND_COLORS: Record<string, string> = {
  'studio:ps': '#31A8FF',
  'studio:pr': '#9999FF',
  'studio:ae': '#9999FF',
  'studio:ai': '#FF9A00',
  'studio:lr': '#31A8FF',
  'studio:obs': '#E4E4E7',
  'studio:spotify': '#1DB954',
  'studio:discord': '#5865F2',
  'studio:youtube': '#FF0000',
  'studio:chrome': '#4285F4',
  'studio:vscode': '#007ACC',
  'studio:terminal': '#4ADE80',
  youtube: '#FF0000',
  spotify: '#1DB954',
  discord: '#5865F2',
  twitch: '#9146FF',
  steam: '#66C0F4',
  notion: '#E4E4E7',
  figma: '#F24E1E',
  obs: '#E4E4E7',
  netflix: '#E50914',
  github: '#E4E4E7',
  vscode: '#007ACC',
  visualstudiocode: '#007ACC',
  photoshop: '#31A8FF',
  premiere: '#9999FF',
  illustrator: '#FF9A00',
  chrome: '#4285F4',
  whatsapp: '#25D366',
  telegram: '#26A5E4',
  slack: '#E01E5A',
  tiktok: '#FE2C55',
  x: '#E4E4E7',
};

const STUDIO_APPS = [
  { id: 'studio:ps', label: 'Photoshop' },
  { id: 'studio:pr', label: 'Premiere' },
  { id: 'studio:ae', label: 'After Effects' },
  { id: 'studio:ai', label: 'Illustrator' },
  { id: 'studio:lr', label: 'Lightroom' },
  { id: 'studio:obs', label: 'OBS Studio' },
  { id: 'studio:spotify', label: 'Spotify' },
  { id: 'studio:discord', label: 'Discord' },
  { id: 'studio:youtube', label: 'YouTube' },
  { id: 'studio:chrome', label: 'Chrome' },
  { id: 'studio:vscode', label: 'VS Code' },
  { id: 'studio:terminal', label: 'Terminal' },
];

const SYSTEM_ICON_GROUPS = [
  {
    name: 'Edición y Ventanas',
    icons: [
      'lucide:copy',
      'lucide:clipboard',
      'lucide:scissors',
      'lucide:save',
      'lucide:undo-2',
      'lucide:redo-2',
      'lucide:search',
      'lucide:camera',
      'lucide:maximize-2',
      'lucide:layout-grid',
      'lucide:lock',
      'lucide:folder-sync',
    ],
  },
  {
    name: 'Multimedia y Stream',
    icons: [
      'lucide:play',
      'lucide:pause',
      'lucide:volume-2',
      'lucide:volume-1',
      'lucide:volume-x',
      'lucide:skip-forward',
      'lucide:skip-back',
      'lucide:mic',
      'lucide:mic-off',
      'lucide:headphones',
      'lucide:video',
      'lucide:radio',
    ],
  },
];

const BENTO_SIZES: Array<{ label: string; cols: 1 | 2 | 3; rows: 1 | 2 }> = [
  { label: '1×1', cols: 1, rows: 1 },
  { label: '2×1', cols: 2, rows: 1 },
  { label: '1×2', cols: 1, rows: 2 },
  { label: '2×2', cols: 2, rows: 2 },
  { label: '3×1', cols: 3, rows: 1 },
  { label: '3×2', cols: 3, rows: 2 },
];

const BRAND_SWATCHES = [
  { name: 'Azul', value: '#2563eb' },
  { name: 'Esmeralda', value: '#059669' },
  { name: 'Rojo YouTube', value: '#ef4444' },
  { name: 'Morado Twitch', value: '#9146ff' },
  { name: 'Ámbar', value: '#f59e0b' },
  { name: 'Discord', value: '#5865f2' },
  { name: 'Grafito', value: '#27272a' },
  { name: 'Blanco', value: '#e4e4e7' },
];

const activeTab = ref<ActionType>('shortcut');
const iconTab = ref<'apps' | 'system' | 'custom'>('apps');
const appPathHint = ref('');

// Iconify live API search
const iconifyQuery = ref('');
const iconifyResults = ref<string[]>([]);
const iconifyLoading = ref(false);
let iconifyDebounce: number | null = null;

watch(iconifyQuery, (q) => {
  if (iconifyDebounce !== null) clearTimeout(iconifyDebounce);
  const trimmed = q.trim();
  if (!trimmed) {
    iconifyResults.value = [];
    iconifyLoading.value = false;
    return;
  }
  iconifyLoading.value = true;
  iconifyDebounce = window.setTimeout(async () => {
    try {
      const res = await fetch(
        `https://api.iconify.design/search?query=${encodeURIComponent(trimmed)}&prefixes=simple-icons,logos,mdi,lucide&limit=36`,
      );
      const data = await res.json();
      iconifyResults.value = Array.isArray(data?.icons) ? data.icons : [];
    } catch {
      iconifyResults.value = [];
    } finally {
      iconifyLoading.value = false;
    }
  }, 300);
});

const selectedButton = computed(() => {
  return layoutStore.currentButtons.find((btn) => btn.id === props.selectedButtonId) || null;
});

watch(selectedButton, (newVal) => {
  if (newVal) {
    activeTab.value = newVal.actionType;
  }
});

const saveButtonSettings = () => {
  if (selectedButton.value && (selectedButton.value.buttonKind ?? 'action') === 'action') {
    selectedButton.value.actionType = activeTab.value;
  }
  layoutStore.updateLayout({ ...layoutStore.layout });
};

const testSelectedButton = () => {
  if (!selectedButton.value) return;
  emit('testButton');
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

const setBentoSize = (cols: 1 | 2 | 3, rows: 1 | 2) => {
  if (!selectedButton.value) return;
  selectedButton.value.colSpan = cols;
  selectedButton.value.rowSpan = rows;
  saveButtonSettings();
};

const setButtonStyle = (style: 'elgato' | 'solid') => {
  if (!selectedButton.value) return;
  selectedButton.value.buttonStyle = style;
  saveButtonSettings();
};

const setButtonKind = (kind: 'action' | 'monitor' | 'widget') => {
  if (!selectedButton.value) return;
  selectedButton.value.buttonKind = kind;
  if (kind === 'monitor') {
    if (!selectedButton.value.monitorConfig) {
      selectedButton.value.monitorConfig = { metricType: 'cpu_percent', intervalMs: 5000 };
    }
  } else if (kind === 'widget') {
    if (!selectedButton.value.widgetType) {
      selectedButton.value.widgetType = 'clock';
    }
    if (!selectedButton.value.widgetConfig) {
      selectedButton.value.widgetConfig = { city: 'Lima', showSeconds: false };
    }
  }
  saveButtonSettings();
};

const setWidgetType = (wType: WidgetType) => {
  if (!selectedButton.value) return;
  selectedButton.value.widgetType = wType;
  if (wType === 'mascot') {
    if ((selectedButton.value.colSpan ?? 1) < 2) selectedButton.value.colSpan = 2;
    if ((selectedButton.value.rowSpan ?? 1) < 2) selectedButton.value.rowSpan = 2;
  } else if (
    wType === 'clock_weather' ||
    wType === 'sys_stats' ||
    wType === 'social' ||
    wType === 'calendar' ||
    wType === 'gmail' ||
    wType === 'notes'
  ) {
    if ((selectedButton.value.colSpan ?? 1) < 2) selectedButton.value.colSpan = 2;
    if ((wType === 'calendar' || wType === 'gmail') && (selectedButton.value.rowSpan ?? 1) < 2) {
      selectedButton.value.rowSpan = 2;
    }
  }
  if (!selectedButton.value.widgetConfig) {
    selectedButton.value.widgetConfig = {
      city: 'Lima',
      showSeconds: false,
      socialPlatform: 'youtube',
      socialFollowers: '12.4K',
      socialViews: '348K vistas',
    };
  }
  if (wType === 'social') {
    const socialColors: Record<string, string> = {
      youtube: '#FF0000',
      tiktok: '#FE2C55',
      instagram: '#E1306C',
      twitch: '#9146FF',
    };
    const p = selectedButton.value.widgetConfig.socialPlatform || 'youtube';
    selectedButton.value.backgroundColor = socialColors[p] || '#FF0000';
  }
  saveButtonSettings();
};

const ensureWidgetConfig = () => {
  if (selectedButton.value && !selectedButton.value.widgetConfig) {
    selectedButton.value.widgetConfig = {};
  }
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

const selectIconForButton = (icoName: string) => {
  if (!selectedButton.value) return;
  selectedButton.value.icon = icoName;
  // Auto-apply official brand color if recognized
  if (BRAND_COLORS[icoName]) {
    selectedButton.value.backgroundColor = BRAND_COLORS[icoName];
    hexDraft.value = BRAND_COLORS[icoName];
  } else {
    const slug = icoName.split(':')[1]?.toLowerCase() ?? '';
    const matchedKey = Object.keys(BRAND_COLORS).find((k) => !k.includes(':') && slug.includes(k));
    if (matchedKey) {
      selectedButton.value.backgroundColor = BRAND_COLORS[matchedKey];
      hexDraft.value = BRAND_COLORS[matchedKey];
    }
  }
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
    const dataURL = event.target?.result as string;
    if (file.type === 'image/gif') {
      if (selectedButton.value?.buttonKind === 'widget' && selectedButton.value.widgetType === 'photo') {
        ensureWidgetConfig();
        selectedButton.value.widgetConfig!.imageUrl = dataURL;
      } else {
        selectedButton.value!.icon = dataURL;
      }
      saveButtonSettings();
      return;
    }

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 96;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        const scale = Math.max(size / img.width, size / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
        const outUrl = canvas.toDataURL('image/png');
        if (selectedButton.value?.buttonKind === 'widget' && selectedButton.value.widgetType === 'photo') {
          ensureWidgetConfig();
          selectedButton.value.widgetConfig!.imageUrl = outUrl;
        } else {
          selectedButton.value!.icon = outUrl;
        }
        saveButtonSettings();
      }
    };
    img.src = dataURL;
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
  if (iconifyDebounce !== null) clearTimeout(iconifyDebounce);
});

const shortcutPresets = [
  { label: 'Copiar', value: 'Ctrl+C' },
  { label: 'Pegar', value: 'Ctrl+V' },
  { label: 'Captura', value: 'Win+Shift+S' },
  { label: 'Escritorio', value: 'Win+D' },
  { label: 'Bloquear', value: 'Win+L' },
];

const appPresets = computed(() =>
  props.isMac
    ? [
        { name: 'Chrome', path: '/Applications/Google Chrome.app', icon: 'studio:chrome' },
        { name: 'Terminal', path: '/System/Applications/Utilities/Terminal.app', icon: 'studio:terminal' },
        { name: 'Spotify', path: '/Applications/Spotify.app', icon: 'studio:spotify' },
      ]
    : [
        { name: 'Ordenar Descargas', path: 'C:\\Tools\\Organize\\ordenar_descargas.bat', icon: 'lucide:folder-sync' },
        { name: 'Chrome', path: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', icon: 'studio:chrome' },
        { name: 'Terminal', path: 'C:\\Windows\\System32\\cmd.exe', icon: 'studio:terminal' },
      ],
);

const applyAppPreset = (preset: { name: string; path: string; icon: string }) => {
  if (!selectedButton.value) return;
  selectedButton.value.label = preset.name;
  selectedButton.value.appPath = preset.path;
  selectIconForButton(preset.icon);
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
    class="w-[345px] shrink-0 bg-[#181A20]/90 backdrop-blur-xl border border-white/10 rounded-2xl p-4 flex flex-col gap-3.5 overflow-y-auto cyber-scroll shadow-xl"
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
        <button
          type="button"
          class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 text-[11px] font-semibold transition-colors cursor-pointer"
          :title="t('inspector.delete')"
          @click="layoutStore.clearButton(selectedButton.id)"
        >
          <Icon icon="lucide:trash-2" class="text-[11px]" />
          <span>{{ t('inspector.delete') }}</span>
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
      <!-- Label + Show Label Toggle -->
      <div class="flex flex-col gap-1.5">
        <div class="flex items-center justify-between">
          <label class="cyber-input-label">{{ t('inspector.label') }}</label>
          <label class="inline-flex items-center gap-1.5 text-[10px] font-medium text-zinc-300 cursor-pointer">
            <input
              v-model="selectedButton.showLabel"
              type="checkbox"
              class="accent-blue-500"
              @change="saveButtonSettings"
            />
            <span>{{ t('inspector.showLabel') }}</span>
          </label>
        </div>
        <Input
          v-model="selectedButton.label"
          :placeholder="t('inspector.labelPlaceholder')"
          @input="saveButtonSettings"
        />
      </div>

      <!-- 6 Bento Sizes -->
      <div class="flex flex-col gap-1.5">
        <label class="cyber-input-label">{{ t('inspector.bentoSize') }}</label>
        <div class="grid grid-cols-6 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
          <button
            v-for="sz in BENTO_SIZES"
            :key="sz.label"
            type="button"
            class="py-1 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="
              (selectedButton.colSpan ?? 1) === sz.cols && (selectedButton.rowSpan ?? 1) === sz.rows
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setBentoSize(sz.cols, sz.rows)"
          >
            {{ sz.label }}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-1.5 mt-1">
          <button
            type="button"
            class="py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-zinc-300 flex items-center justify-center gap-1 cursor-pointer"
            @click="layoutStore.moveButtonStep(selectedButton.id, -1)"
          >
            <Icon icon="lucide:arrow-left" class="text-xs" />
            <span>{{ t('inspector.moveBack') }}</span>
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-zinc-300 flex items-center justify-center gap-1 cursor-pointer"
            @click="layoutStore.moveButtonStep(selectedButton.id, 1)"
          >
            <span>{{ t('inspector.moveForward') }}</span>
            <Icon icon="lucide:arrow-right" class="text-xs" />
          </button>
        </div>
      </div>

      <!-- Style (Backlit vs Solid) + Color Swatches -->
      <div class="flex flex-col gap-2">
        <div class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="
              (selectedButton.buttonStyle ?? 'elgato') === 'elgato'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonStyle('elgato')"
          >
            {{ t('inspector.styleElgato') }}
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="
              selectedButton.buttonStyle === 'solid'
                ? 'bg-white/15 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonStyle('solid')"
          >
            {{ t('inspector.styleSolid') }}
          </button>
        </div>

        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 flex-wrap">
            <button
              v-for="swatch in BRAND_SWATCHES"
              :key="swatch.value"
              type="button"
              class="h-6 w-6 rounded-lg border transition-transform cursor-pointer hover:scale-105"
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
          <input
            v-model="hexDraft"
            type="text"
            maxlength="7"
            :placeholder="t('inspector.hexPlaceholder')"
            class="w-[72px] px-2 py-1 rounded-lg bg-[#0B0C0F] border text-[11px] font-mono text-zinc-200 focus:outline-none"
            :class="hexDraftValid ? 'border-white/10' : 'border-rose-500/60'"
            @input="onHexDraftInput"
            @focus="onHexDraftFocus"
            @blur="onHexDraftBlur"
            @keydown.enter="($event.target as HTMLInputElement).blur()"
          />
        </div>
      </div>

      <!-- 3-Tab Professional Icon Library + Iconify Search -->
      <div class="flex flex-col gap-2 border-t border-white/10 pt-3">
        <div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="iconTab === 'apps' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'"
            @click="iconTab = 'apps'"
          >
            {{ t('inspector.tabApps') }}
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="iconTab === 'system' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'"
            @click="iconTab = 'system'"
          >
            {{ t('inspector.tabSystem') }}
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="iconTab === 'custom' ? 'bg-white/15 text-white' : 'text-zinc-400 hover:text-zinc-200'"
            @click="iconTab = 'custom'"
          >
            {{ t('inspector.tabCustom') }}
          </button>
        </div>

        <!-- Tab 1: Apps & Brands + Live Iconify Search -->
        <div v-if="iconTab === 'apps'" class="flex flex-col gap-2">
          <input
            v-model="iconifyQuery"
            type="text"
            :placeholder="t('inspector.iconifyPlaceholder')"
            class="w-full px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-blue-500/60"
          />

          <div
            class="grid grid-cols-6 gap-1.5 max-h-40 overflow-y-auto cyber-scroll p-2 rounded-xl bg-[#0B0C0F]/60 border border-white/10"
          >
            <template v-if="iconifyQuery.trim()">
              <div v-if="iconifyLoading" class="col-span-6 py-4 text-center text-[11px] text-zinc-400">
                {{ t('inspector.iconifySearching') }}
              </div>
              <button
                v-for="ico in iconifyResults"
                :key="ico"
                type="button"
                class="h-10 rounded-lg flex items-center justify-center p-1.5 transition-all cursor-pointer"
                :class="
                  selectedButton.icon === ico
                    ? 'bg-blue-600/30 ring-1 ring-blue-400'
                    : 'bg-white/5 hover:bg-white/10'
                "
                :title="ico"
                @click="selectIconForButton(ico)"
              >
                <Icon :icon="ico" class="text-xl text-zinc-100" />
              </button>
            </template>

            <template v-else>
              <button
                v-for="app in STUDIO_APPS"
                :key="app.id"
                type="button"
                class="h-10 rounded-lg flex items-center justify-center p-1.5 transition-all cursor-pointer"
                :class="
                  selectedButton.icon === app.id
                    ? 'bg-blue-600/30 ring-1 ring-blue-400'
                    : 'bg-white/5 hover:bg-white/10'
                "
                :title="app.label"
                @click="selectIconForButton(app.id)"
              >
                <StudioIcon :name="app.id" />
              </button>
            </template>
          </div>
        </div>

        <!-- Tab 2: System -->
        <div
          v-else-if="iconTab === 'system'"
          class="flex flex-col gap-2.5 max-h-40 overflow-y-auto cyber-scroll p-2 rounded-xl bg-[#0B0C0F]/60 border border-white/10"
        >
          <div v-for="grp in SYSTEM_ICON_GROUPS" :key="grp.name" class="flex flex-col gap-1">
            <span class="text-[9px] font-semibold uppercase tracking-wider text-zinc-500 px-0.5">
              {{ grp.name }}
            </span>
            <div class="grid grid-cols-6 gap-1.5">
              <button
                v-for="ico in grp.icons"
                :key="ico"
                type="button"
                class="h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                :class="
                  selectedButton.icon === ico
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/5 hover:bg-white/10 text-zinc-300'
                "
                :title="ico"
                @click="selectIconForButton(ico)"
              >
                <Icon :icon="ico" class="text-sm" />
              </button>
            </div>
          </div>
        </div>

        <!-- Tab 3: Custom Image -->
        <div
          v-else
          class="flex flex-col items-center gap-2 p-3 rounded-xl bg-[#0B0C0F]/60 border border-white/10 text-center"
        >
          <p class="text-[11px] text-zinc-400">{{ t('inspector.uploadHint') }}</p>
          <label
            class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            <Icon icon="lucide:image-plus" class="text-sm" />
            <span>{{ t('inspector.upload') }}</span>
            <input type="file" accept="image/png,image/jpeg,image/gif" class="hidden" @change="handleCustomIconUpload" />
          </label>
        </div>
      </div>

      <!-- Cell Mode: Action / Monitor / Widget -->
      <div class="flex flex-col gap-2.5 border-t border-white/10 pt-3">
        <div class="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0B0C0F]/75 border border-white/10">
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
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
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="
              selectedButton.buttonKind === 'monitor'
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonKind('monitor')"
          >
            {{ t('inspector.modeMonitor') }}
          </button>
          <button
            type="button"
            class="py-1.5 rounded-lg text-[10px] font-semibold cursor-pointer transition-colors"
            :class="
              selectedButton.buttonKind === 'widget'
                ? 'bg-white/12 text-white'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="setButtonKind('widget')"
          >
            {{ t('inspector.modeWidget') }}
          </button>
        </div>

        <!-- Widget Mode -->
        <div v-if="selectedButton.buttonKind === 'widget'" class="flex flex-col gap-2.5">
          <label class="cyber-input-label">{{ t('inspector.widgetTypeLabel') }}</label>
          <div class="grid grid-cols-4 gap-1">
            <button
              v-for="wt in ([
                { id: 'clock', label: t('inspector.widgetClock') },
                { id: 'weather', label: t('inspector.widgetWeather') },
                { id: 'clock_weather', label: t('inspector.widgetClockWeather') },
                { id: 'sys_stats', label: t('inspector.widgetSysStats') },
                { id: 'social', label: t('inspector.widgetSocial') },
                { id: 'calendar', label: t('inspector.widgetCalendar') },
                { id: 'gmail', label: t('inspector.widgetGmail') },
                { id: 'notes', label: t('inspector.widgetNotes') },
                { id: 'mascot', label: t('inspector.widgetMascot') },
                { id: 'photo', label: t('inspector.widgetPhoto') },
                { id: 'embed', label: t('inspector.widgetEmbed') },
              ] as const)"
              :key="wt.id"
              type="button"
              class="px-1.5 py-1.5 rounded-lg text-[9.5px] font-semibold border cursor-pointer transition-colors truncate"
              :class="
                selectedButton.widgetType === wt.id
                  ? 'bg-blue-600/25 border-blue-500/50 text-white'
                  : 'bg-white/5 border-white/10 text-zinc-400 hover:text-zinc-200'
              "
              @click="setWidgetType(wt.id)"
            >
              {{ wt.label }}
            </button>
          </div>

          <!-- Clock config -->
          <label
            v-if="selectedButton.widgetType === 'clock'"
            class="flex items-center justify-between text-xs text-zinc-300 p-2 rounded-xl bg-[#0B0C0F]/60 border border-white/10 cursor-pointer"
          >
            <span>{{ t('inspector.showSeconds') }}</span>
            <input
              type="checkbox"
              :checked="selectedButton.widgetConfig?.showSeconds"
              class="accent-blue-500"
              @change="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.showSeconds = ($event.target as HTMLInputElement).checked;
                saveButtonSettings();
              "
            />
          </label>

          <!-- Weather / Clock+Weather config -->
          <div
            v-else-if="selectedButton.widgetType === 'weather' || selectedButton.widgetType === 'clock_weather'"
            class="flex flex-col gap-1"
          >
            <label class="cyber-input-label">{{ t('inspector.cityLabel') }}</label>
            <input
              :value="selectedButton.widgetConfig?.city || 'Lima'"
              type="text"
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.city = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>

          <!-- Social Media Metrics config -->
          <div v-else-if="selectedButton.widgetType === 'social'" class="flex flex-col gap-2">
            <select
              :value="selectedButton.widgetConfig?.socialPlatform || 'youtube'"
              class="cyber-select px-3 py-1.5 text-xs"
              @change="
                ensureWidgetConfig();
                const p = ($event.target as HTMLSelectElement).value as 'youtube' | 'tiktok' | 'instagram' | 'twitch';
                selectedButton.widgetConfig!.socialPlatform = p;
                const colors = { youtube: '#FF0000', tiktok: '#FE2C55', instagram: '#E1306C', twitch: '#9146FF' };
                selectedButton.backgroundColor = colors[p];
                saveButtonSettings();
              "
            >
              <option value="youtube">YouTube</option>
              <option value="tiktok">TikTok</option>
              <option value="instagram">Instagram</option>
              <option value="twitch">Twitch</option>
            </select>
            <div class="grid grid-cols-2 gap-1.5">
              <input
                :value="selectedButton.widgetConfig?.socialHandle || ''"
                type="text"
                placeholder="@canal"
                class="px-2.5 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
                @input="
                  ensureWidgetConfig();
                  selectedButton.widgetConfig!.socialHandle = ($event.target as HTMLInputElement).value;
                  saveButtonSettings();
                "
              />
              <input
                :value="selectedButton.widgetConfig?.socialFollowers || '12.4K'"
                type="text"
                placeholder="12.4K"
                class="px-2.5 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
                @input="
                  ensureWidgetConfig();
                  selectedButton.widgetConfig!.socialFollowers = ($event.target as HTMLInputElement).value;
                  saveButtonSettings();
                "
              />
            </div>
            <input
              :value="selectedButton.widgetConfig?.socialApiKey || ''"
              type="password"
              placeholder="API Key opcional (ej. YouTube Data API)"
              class="px-2.5 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.socialApiKey = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>

          <!-- Calendar config -->
          <div v-else-if="selectedButton.widgetType === 'calendar'" class="flex flex-col gap-1">
            <label class="cyber-input-label">{{ t('inspector.calendarIcsLabel') }}</label>
            <input
              :value="selectedButton.widgetConfig?.calendarIcsUrl || ''"
              type="url"
              placeholder="https://calendar.google.com/calendar/ical/.../basic.ics"
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.calendarIcsUrl = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>

          <!-- Gmail config -->
          <div v-else-if="selectedButton.widgetType === 'gmail'" class="flex flex-col gap-1">
            <label class="cyber-input-label">{{ t('inspector.gmailEndpointLabel') }}</label>
            <input
              :value="selectedButton.widgetConfig?.gmailEndpoint || ''"
              type="url"
              placeholder="https://..."
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs font-mono text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.gmailEndpoint = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>

          <!-- Notes config -->
          <div v-else-if="selectedButton.widgetType === 'notes'" class="flex flex-col gap-1">
            <label class="cyber-input-label">{{ t('inspector.notesLabel') }}</label>
            <textarea
              :value="(selectedButton.widgetConfig?.notesItems || ['Revisar correos', 'Exportar video', 'Subir build']).join('\n')"
              rows="3"
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.notesItems = ($event.target as HTMLTextAreaElement).value
                  .split(/\r?\n/)
                  .map(s => s.trim())
                  .filter(Boolean);
                saveButtonSettings();
              "
            />
          </div>

          <!-- Mascot Auto Info (no manual gesture buttons) -->
          <div
            v-else-if="selectedButton.widgetType === 'mascot'"
            class="p-3 rounded-xl bg-[#0B0C0F]/60 border border-white/10"
          >
            <p class="text-[11px] text-zinc-400 leading-relaxed">{{ t('inspector.mascotAutoHint') }}</p>
          </div>

          <!-- Photo config -->
          <div v-else-if="selectedButton.widgetType === 'photo'" class="flex flex-col gap-1.5">
            <label class="cyber-input-label">{{ t('inspector.imageUrlLabel') }}</label>
            <input
              :value="selectedButton.widgetConfig?.imageUrl || ''"
              type="url"
              placeholder="https://..."
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.imageUrl = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>

          <!-- Embed config -->
          <div v-else-if="selectedButton.widgetType === 'embed'" class="flex flex-col gap-1.5">
            <label class="cyber-input-label">{{ t('inspector.embedUrlLabel') }}</label>
            <input
              :value="selectedButton.widgetConfig?.embedUrl || ''"
              type="url"
              placeholder="https://www.youtube.com/watch?v=..."
              class="px-3 py-1.5 rounded-xl bg-[#0B0C0F]/80 border border-white/10 text-xs text-white"
              @input="
                ensureWidgetConfig();
                selectedButton.widgetConfig!.embedUrl = ($event.target as HTMLInputElement).value;
                saveButtonSettings();
              "
            />
          </div>
        </div>

        <!-- Monitor Mode -->
        <div v-else-if="selectedButton.buttonKind === 'monitor' && selectedButton.monitorConfig" class="flex flex-col gap-2">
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
                class="flex-1 min-w-[85px] px-2 py-1 rounded-lg bg-[#0B0C0F] border border-white/10 text-[11px] text-zinc-200"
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
              class="w-full py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/35 text-xs font-semibold text-blue-200 cursor-pointer flex items-center justify-center gap-1.5"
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
                class="cyber-preset-btn px-2 py-1 text-[10px] font-medium"
                @click="applyAppPreset(preset)"
              >
                {{ preset.name }}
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
