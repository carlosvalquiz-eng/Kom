<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import {
  Copy,
  CopyPlus,
  Edit3,
  Play,
  RotateCw,
  Smartphone,
  Trash2,
} from 'lucide-vue-next';
import { useLayoutStore } from '@/stores/layout';
import { useKomAgentStore } from '@/stores/komAgent';
import {
  GRID_GAP,
  getEffectiveCols,
  getEffectiveRows,
  computeActualRows,
  computeCellSize,
} from '@/lib/gridLayout';
import type { ButtonConfig } from '@/types';
import GridButton from '@/components/GridButton.vue';

const props = defineProps<{
  selectedButtonId: string | null;
  clientDeviceSize?: { width: number; height: number } | null;
  clientDeviceName?: string;
}>();

const emit = defineEmits<{
  (e: 'selectButton', id: string): void;
}>();

const layoutStore = useLayoutStore();
const komAgent = useKomAgentStore();

// Simulator state
const orientation = ref<'landscape' | 'portrait'>('landscape');
const isTestMode = ref(false);

const stageRef = ref<HTMLElement | null>(null);
const gridHostRef = ref<HTMLElement | null>(null);
const stageSize = ref({ width: 900, height: 540 });
const gridHostSize = ref({ width: 640, height: 320 });

let stageObserver: ResizeObserver | null = null;
let gridObserver: ResizeObserver | null = null;

onMounted(() => {
  if (stageRef.value) {
    stageObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        stageSize.value = {
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        };
      }
    });
    stageObserver.observe(stageRef.value);
  }
  if (gridHostRef.value) {
    gridObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        gridHostSize.value = {
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        };
      }
    });
    gridObserver.observe(gridHostRef.value);
  }
  window.addEventListener('click', closeContextMenu);
});

onBeforeUnmount(() => {
  stageObserver?.disconnect();
  gridObserver?.disconnect();
  window.removeEventListener('click', closeContextMenu);
  cleanupResizeListeners();
});

const toggleOrientation = () => {
  orientation.value = orientation.value === 'landscape' ? 'portrait' : 'landscape';
};

// Phone frame dimensions scaled cleanly inside center workspace
const phoneFrameStyle = computed(() => {
  const maxW = Math.max(320, stageSize.value.width - 24);
  const maxH = Math.max(240, stageSize.value.height - 20);
  const ratio = orientation.value === 'landscape' ? 19.5 / 9 : 9 / 19.5;

  let w = maxW;
  let h = w / ratio;
  if (h > maxH) {
    h = maxH;
    w = h * ratio;
  }
  return {
    width: `${Math.floor(w)}px`,
    height: `${Math.floor(h)}px`,
  };
});

// Effective columns & rows matching GridArea.vue 1:1
const isLandscape = computed(() => orientation.value === 'landscape');

const effectiveCols = computed(() =>
  getEffectiveCols(
    layoutStore.layout.cols || 5,
    layoutStore.layout.rows || 3,
    isLandscape.value,
  ),
);

const effectiveRows = computed(() =>
  getEffectiveRows(
    layoutStore.layout.cols || 5,
    layoutStore.layout.rows || 3,
    isLandscape.value,
  ),
);

const visibleButtons = computed(() => layoutStore.currentButtons);

function getEffectiveColSpan(btn: ButtonConfig): number {
  return Math.min(btn.colSpan || 1, effectiveCols.value);
}

function getEffectiveRowSpan(btn: ButtonConfig): number {
  return btn.rowSpan || 1;
}

const gridGap = GRID_GAP;

const cellSize = computed(() =>
  computeCellSize(
    visibleButtons.value,
    effectiveCols.value,
    effectiveRows.value,
    Math.max(120, gridHostSize.value.width - 8),
    Math.max(120, gridHostSize.value.height - 8),
    gridGap,
  ),
);

const gridStyle = computed(() => {
  const cols = effectiveCols.value;
  const rows = computeActualRows(visibleButtons.value, cols, effectiveRows.value);
  const size = cellSize.value;
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${cols}, ${size}px)`,
    gridTemplateRows: `repeat(${rows}, ${size}px)`,
    gridAutoRows: `${size}px`,
    gap: `${gridGap}px`,
    gridAutoFlow: 'dense',
    placeContent: 'center',
  };
});

// Drag & Drop (Edit mode)
const dragFromIndex = ref<number | null>(null);
const dragOverIndex = ref<number | null>(null);

const onDragStart = (idx: number, e: DragEvent) => {
  if (isTestMode.value || resizingId.value) {
    e.preventDefault();
    return;
  }
  dragFromIndex.value = idx;
  if (e.dataTransfer) {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(idx));
  }
};

const onDragOver = (idx: number, e: DragEvent) => {
  if (isTestMode.value || dragFromIndex.value === null) return;
  e.preventDefault();
  if (e.dataTransfer) {
    e.dataTransfer.dropEffect = 'move';
  }
  dragOverIndex.value = idx;
};

const onDragLeave = (idx: number) => {
  if (dragOverIndex.value === idx) {
    dragOverIndex.value = null;
  }
};

const onDrop = (idx: number, e: DragEvent) => {
  e.preventDefault();
  if (isTestMode.value) return;
  if (dragFromIndex.value !== null && dragFromIndex.value !== idx) {
    layoutStore.swapButtons(dragFromIndex.value, idx);
  }
  dragFromIndex.value = null;
  dragOverIndex.value = null;
};

const onDragEnd = () => {
  dragFromIndex.value = null;
  dragOverIndex.value = null;
};

// Direct Drag-to-Resize on selected block
const resizingId = ref<string | null>(null);
const resizeStart = ref({ x: 0, y: 0, colSpan: 1, rowSpan: 1 });
const resizePreview = ref<{ colSpan: number; rowSpan: number } | null>(null);

const startResize = (btn: ButtonConfig, e: PointerEvent) => {
  if (isTestMode.value) return;
  e.stopPropagation();
  e.preventDefault();
  resizingId.value = btn.id;
  resizeStart.value = {
    x: e.clientX,
    y: e.clientY,
    colSpan: btn.colSpan || 1,
    rowSpan: btn.rowSpan || 1,
  };
  resizePreview.value = {
    colSpan: btn.colSpan || 1,
    rowSpan: btn.rowSpan || 1,
  };
  window.addEventListener('pointermove', onResizeMove);
  window.addEventListener('pointerup', onResizeEnd);
};

const onResizeMove = (e: PointerEvent) => {
  if (!resizingId.value) return;
  const step = cellSize.value + gridGap;
  const dx = e.clientX - resizeStart.value.x;
  const dy = e.clientY - resizeStart.value.y;

  const deltaCols = Math.round(dx / step);
  const deltaRows = Math.round(dy / step);

  const maxCols = Math.min(3, effectiveCols.value);
  const maxRows = 2;

  const nextColSpan = Math.max(1, Math.min(maxCols, resizeStart.value.colSpan + deltaCols));
  const nextRowSpan = Math.max(1, Math.min(maxRows, resizeStart.value.rowSpan + deltaRows));

  resizePreview.value = { colSpan: nextColSpan, rowSpan: nextRowSpan };

  const target = layoutStore.currentButtons.find((b) => b.id === resizingId.value);
  if (target) {
    target.colSpan = nextColSpan as 1 | 2 | 3;
    target.rowSpan = nextRowSpan as 1 | 2;
  }
};

const onResizeEnd = () => {
  if (resizingId.value) {
    layoutStore.updateLayout({ ...layoutStore.layout });
  }
  resizingId.value = null;
  resizePreview.value = null;
  cleanupResizeListeners();
};

const cleanupResizeListeners = () => {
  window.removeEventListener('pointermove', onResizeMove);
  window.removeEventListener('pointerup', onResizeEnd);
};

// Context Menu (Edit mode)
const contextMenu = ref<{
  visible: boolean;
  x: number;
  y: number;
  button: ButtonConfig | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  button: null,
});

const openContextMenu = (btn: ButtonConfig, e: MouseEvent) => {
  if (isTestMode.value) return;
  e.preventDefault();
  emit('selectButton', btn.id);
  contextMenu.value = {
    visible: true,
    x: e.clientX,
    y: e.clientY,
    button: btn,
  };
};

const closeContextMenu = () => {
  contextMenu.value.visible = false;
};

const copyFromContext = () => {
  if (contextMenu.value.button) {
    layoutStore.copyButtonConfig(contextMenu.value.button);
  }
  closeContextMenu();
};

const dupFromContext = () => {
  if (contextMenu.value.button) {
    layoutStore.duplicateButtonConfig(contextMenu.value.button.id);
  }
  closeContextMenu();
};

const deleteFromContext = () => {
  if (contextMenu.value.button) {
    layoutStore.clearButton(contextMenu.value.button.id);
  }
  closeContextMenu();
};

const handleBlockClick = (btn: ButtonConfig) => {
  if (!isTestMode.value) {
    emit('selectButton', btn.id);
    return;
  }
  // Test Mode interactive feedback
  if (btn.buttonKind === 'widget' && btn.widgetType === 'mascot') {
    komAgent.wakeAndListen();
    return;
  }
  if (btn.buttonKind !== 'widget') {
    komAgent.pulse('happy', 1600);
  }
};
</script>

<template>
  <section class="relative flex h-full w-full flex-col overflow-hidden bg-[#0B0C0F]">
    <!-- Top Simulator Controls Bar -->
    <div
      class="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#111216]/90 px-4 py-2 backdrop-blur-md"
    >
      <!-- Page Tabs -->
      <div class="flex items-center gap-1.5 overflow-x-auto">
        <button
          v-for="(page, idx) in layoutStore.layout.pages"
          :key="page.id"
          type="button"
          class="rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
          :class="
            layoutStore.currentPageIndex === idx
              ? 'bg-white/15 text-white'
              : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-200'
          "
          @click="layoutStore.setPage(idx)"
        >
          {{ page.name }}
        </button>
      </div>

      <!-- Orientation & Mode Toggles -->
      <div class="flex items-center gap-2">
        <div class="flex items-center rounded-lg border border-white/10 bg-[#0B0C0F] p-0.5">
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
            :class="
              !isTestMode
                ? 'bg-indigo-500/20 text-indigo-300'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="isTestMode = false"
          >
            <Edit3 class="h-3.5 w-3.5" />
            <span>Edición</span>
          </button>
          <button
            type="button"
            class="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors"
            :class="
              isTestMode
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-zinc-400 hover:text-zinc-200'
            "
            @click="isTestMode = true"
          >
            <Play class="h-3.5 w-3.5" />
            <span>Prueba</span>
          </button>
        </div>

        <button
          type="button"
          class="flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#181A20] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/10"
          :title="
            orientation === 'landscape'
              ? 'Cambiar a vista vertical'
              : 'Cambiar a vista horizontal'
          "
          @click="toggleOrientation"
        >
          <RotateCw class="h-3.5 w-3.5 text-indigo-400" />
          <span>Rotar ({{ orientation === 'landscape' ? 'Horizontal' : 'Vertical' }})</span>
        </button>
      </div>
    </div>

    <!-- Center Phone Simulator Stage -->
    <div
      ref="stageRef"
      class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4"
    >
      <!-- Smartphone Chassis -->
      <div
        :style="phoneFrameStyle"
        class="relative flex flex-col overflow-hidden rounded-[2.2rem] border-[3px] border-white/15 bg-[#0A0B0E] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.75)] transition-[width,height] duration-300 ease-out"
      >
        <!-- Subtle Top Speaker / Notch Bar -->
        <div
          class="mb-1.5 flex shrink-0 items-center justify-between px-3 text-[10px] font-medium text-zinc-500"
        >
          <span class="flex items-center gap-1.5">
            <Smartphone class="h-3 w-3 text-zinc-400" />
            <span>{{ clientDeviceName || 'Simulador KOM' }}</span>
          </span>
          <div class="h-1.5 w-12 rounded-full bg-white/10" />
          <span>{{ isTestMode ? 'Modo Prueba' : `${effectiveCols} cols` }}</span>
        </div>

        <!-- Screen Grid Host -->
        <div
          ref="gridHostRef"
          class="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-[1.5rem] bg-[#060709] p-1"
        >
          <div :style="gridStyle">
            <div
              v-for="(btn, idx) in visibleButtons"
              :key="btn.id"
              :draggable="!isTestMode && !resizingId"
              :style="{
                gridColumn: `span ${getEffectiveColSpan(btn)} / span ${getEffectiveColSpan(btn)}`,
                gridRow: `span ${getEffectiveRowSpan(btn)} / span ${getEffectiveRowSpan(btn)}`,
              }"
              class="relative select-none transition-transform duration-150"
              :class="[
                !isTestMode && selectedButtonId === btn.id
                  ? 'z-20 rounded-xl ring-2 ring-white/90 ring-offset-2 ring-offset-[#060709]'
                  : '',
                !isTestMode && dragOverIndex === idx && dragFromIndex !== idx
                  ? 'scale-[0.97] rounded-xl ring-2 ring-indigo-400'
                  : '',
                !isTestMode ? 'cursor-grab active:cursor-grabbing' : '',
              ]"
              @click="handleBlockClick(btn)"
              @contextmenu="openContextMenu(btn, $event)"
              @dragstart="onDragStart(idx, $event)"
              @dragover="onDragOver(idx, $event)"
              @dragleave="onDragLeave(idx)"
              @drop="onDrop(idx, $event)"
              @dragend="onDragEnd"
            >
              <GridButton :button="btn" :is-preview="!isTestMode" />

              <!-- Live size badge while resizing -->
              <div
                v-if="!isTestMode && resizingId === btn.id && resizePreview"
                class="pointer-events-none absolute top-1.5 left-1.5 z-30 rounded-md bg-indigo-600/95 px-1.5 py-0.5 text-[10px] font-bold text-white shadow"
              >
                {{ resizePreview.colSpan }}×{{ resizePreview.rowSpan }}
              </div>

              <!-- Bottom-Right Drag-to-Resize Handle (Edit Mode & Selected) -->
              <div
                v-if="!isTestMode && selectedButtonId === btn.id"
                title="Arrastra para redimensionar"
                class="absolute -right-1.5 -bottom-1.5 z-30 flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-full border border-white/40 bg-indigo-500 text-white shadow-lg transition-transform hover:scale-110"
                @pointerdown.stop="startResize(btn, $event)"
                @click.stop
              >
                <svg class="h-2.5 w-2.5" viewBox="0 0 10 10" fill="none">
                  <path
                    d="M9 3L3 9M9 6.5L6.5 9"
                    stroke="currentColor"
                    stroke-width="1.6"
                    stroke-linecap="round"
                  />
                </svg>
              </div>
            </div>
          </div>

          <!-- Discrete 1-line KOM Subtitle in Test Mode -->
          <Transition
            enter-active-class="transition duration-200 ease-out"
            enter-from-class="opacity-0 translate-y-2"
            enter-to-class="opacity-100 translate-y-0"
            leave-active-class="transition duration-150 ease-in"
            leave-from-class="opacity-100 translate-y-0"
            leave-to-class="opacity-0 translate-y-2"
          >
            <div
              v-if="isTestMode && komAgent.subtitleText"
              class="pointer-events-none absolute right-3 bottom-2.5 left-3 z-40 flex justify-center"
            >
              <div
                class="max-w-full truncate rounded-full border border-white/15 bg-black/80 px-3.5 py-1 text-xs font-medium text-white shadow-lg backdrop-blur-md"
              >
                {{ komAgent.subtitleText }}
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>

    <!-- Context Menu -->
    <div
      v-if="contextMenu.visible"
      :style="{ top: `${contextMenu.y}px`, left: `${contextMenu.x}px` }"
      class="fixed z-50 min-w-[160px] rounded-xl border border-white/15 bg-[#181A20] p-1.5 text-xs text-zinc-200 shadow-2xl"
      @click.stop
    >
      <button
        type="button"
        class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
        @click="copyFromContext"
      >
        <Copy class="h-3.5 w-3.5 text-zinc-400" />
        <span>Copiar tecla</span>
      </button>
      <button
        type="button"
        class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
        @click="dupFromContext"
      >
        <CopyPlus class="h-3.5 w-3.5 text-zinc-400" />
        <span>Duplicar</span>
      </button>
      <div class="my-1 border-t border-white/10" />
      <button
        type="button"
        class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-rose-400 hover:bg-rose-500/15"
        @click="deleteFromContext"
      >
        <Trash2 class="h-3.5 w-3.5" />
        <span>Eliminar tecla</span>
      </button>
    </div>
  </section>
</template>
