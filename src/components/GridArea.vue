<script setup lang="ts">
import { onMounted, onUnmounted, nextTick, ref, watch, computed } from 'vue';
import { useLayoutStore } from '../stores/layout';
import GridButton from './GridButton.vue';

import { useSettingsStore } from '../stores/settings';
import { useKomAgentStore } from '../stores/komAgent';
import { playClick } from '../lib/clicksound';
import {
  GRID_GAP,
  getEffectiveCols,
  getEffectiveRows,
  computeActualRows,
  computeCellSize,
} from '../lib/gridLayout';
import type { DisplayFitMode } from '../stores/settings';

const props = defineProps<{
  viewportKey?: number;
}>();

const layoutStore = useLayoutStore();
const settingsStore = useSettingsStore();
const komAgent = useKomAgentStore();

const fitMode = computed<DisplayFitMode>(() => settingsStore.displayFitMode);
const isFullscreen = computed(() => fitMode.value === 'fullscreen');
const isCover = computed(() => fitMode.value === 'cover');

const scrollerRef = ref<HTMLElement | null>(null);
const gridZoneRef = ref<HTMLElement | null>(null);
const innerWidth = ref(0);
const innerHeight = ref(0);
const GAP = GRID_GAP;

const isLandscape = computed(() => innerWidth.value > innerHeight.value);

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

const actualRowsForPage = (buttons: any[]) =>
  computeActualRows(buttons, effectiveCols.value, effectiveRows.value);

const cellSizeForPage = (buttons: any[]) =>
  computeCellSize(
    buttons,
    effectiveCols.value,
    effectiveRows.value,
    innerWidth.value,
    innerHeight.value,
    GAP,
  );

let resizeObserver: ResizeObserver | null = null;

watch(() => props.viewportKey, () => {
  nextTick(() => {
    scrollToIndex(layoutStore.currentPageIndex);
  });
});

function handlePress(button: Parameters<typeof layoutStore.pressButton>[0]) {
  if (button.buttonKind === 'monitor' || button.buttonKind === 'widget') return;

  if (settingsStore.soundOnClick) {
    playClick();
  }

  if (settingsStore.vibrateOnClick && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(20);
    } catch (_) {}
  }

  komAgent.pulse(button.actionType === 'media' ? 'music' : 'happy', 1200);
  layoutStore.pressButton(button);
}

function pageFromScroll(el: HTMLElement): number {
  if (el.clientWidth === 0) return layoutStore.currentPageIndex;
  return Math.round(el.scrollLeft / el.clientWidth);
}

function scrollToIndex(idx: number) {
  const el = scrollerRef.value;
  if (!el) return;
  el.scrollTo({ left: idx * el.clientWidth, behavior: 'auto' });
}

// Native scroll-snap → layoutStore. Throttle to one pending rAF so a swipe's
// scroll-event burst collapses into a single setPage when it settles.
let rafId = 0;
let rafPending = false;
function onScroll() {
  if (rafPending) return;
  rafPending = true;
  rafId = requestAnimationFrame(() => {
    rafPending = false;
    const el = scrollerRef.value;
    if (!el) return;
    const idx = pageFromScroll(el);
    if (idx !== layoutStore.currentPageIndex) {
      layoutStore.setPage(idx);
    }
  });
}

// Rotate/resize: pages are clientWidth-wide but scrollLeft is in px, so realign
// the snap to currentPageIndex when the viewport changes size.
function onResize() {
  scrollToIndex(layoutStore.currentPageIndex);
}

onMounted(() => {
  const zone = gridZoneRef.value;
  if (zone) {
    const cs = getComputedStyle(zone);
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const padY = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    innerWidth.value = Math.max(0, zone.clientWidth - padX);
    innerHeight.value = Math.max(0, zone.clientHeight - padY);
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver((entries) => {
        const rect = entries[0]?.contentRect;
        if (rect) {
          innerWidth.value = Math.max(0, rect.width);
          innerHeight.value = Math.max(0, rect.height);
        }
      });
      resizeObserver.observe(zone);
    }
  }
  const el = scrollerRef.value;
  if (el) {
    if (el.clientWidth > 0) {
      scrollToIndex(layoutStore.currentPageIndex);
    } else {
      nextTick(() => scrollToIndex(layoutStore.currentPageIndex));
    }
  }
  window.addEventListener('resize', onResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', onResize);
  resizeObserver?.disconnect();
  if (rafId) cancelAnimationFrame(rafId);
});

// Index changed by dot tap / action / Dashboard. Guard: skip scrollTo when the
// snap is already there (swipe-driven change) to avoid fighting native momentum.
watch(
  () => layoutStore.currentPageIndex,
  (newIdx) => {
    const el = scrollerRef.value;
    if (!el) return;
    if (pageFromScroll(el) !== newIdx) {
      scrollToIndex(newIdx);
    }
  }
);

// Pages count changes via broadcast (Dashboard add/remove page). flush:'post'
// runs after the v-for DOM patch so the slide set is realigned to currentPageIndex.
watch(
  () => layoutStore.layout.pages?.length ?? 0,
  () => {
    scrollToIndex(layoutStore.currentPageIndex);
  },
  { flush: 'post' }
);

// Fit mode changes padding/gap → clientWidth changes but doesn't fire a resize
// event, so scrollLeft (px) drifts from the page edge. nextTick waits for the
// new layout then realigns.
watch(fitMode, () => {
  nextTick(() => scrollToIndex(layoutStore.currentPageIndex));
});
</script>

<template>
  <div class="w-full h-full flex flex-col min-h-0 min-w-0 select-none overflow-hidden">
      <!-- Inner Grid Zone (measured by ResizeObserver) -->
    <div
      ref="gridZoneRef"
      class="w-full h-full p-2 flex items-center justify-center overflow-hidden"
    >
      <div
        ref="scrollerRef"
        class="scroller w-full h-full overflow-x-auto overflow-y-hidden relative z-10"
        :class="{ 'scroller--single': (layoutStore.layout.pages || []).length <= 1 }"
        @scroll.passive="onScroll"
      >
        <!-- Horizontal track -->
        <div class="flex h-full w-full">
          <!-- Snap page per layout page -->
          <div
            v-for="page in (layoutStore.layout.pages || [])"
            :key="page.id"
            class="snap-page flex-none w-full h-full flex items-center justify-center"
          >
            <div
              class="grid w-full h-full place-content-center items-stretch justify-items-stretch min-h-0 min-w-0"
              :style="{
                gap: `${GAP}px`,
                gridTemplateColumns: `repeat(${effectiveCols}, ${cellSizeForPage(page.buttons)}px)`,
                gridTemplateRows: `repeat(${actualRowsForPage(page.buttons)}, ${cellSizeForPage(page.buttons)}px)`,
                gridAutoRows: `${cellSizeForPage(page.buttons)}px`,
                gridAutoFlow: 'dense',
              }"
            >
              <div
                v-for="btn in page.buttons"
                :key="btn.id"
                class="relative w-full h-full overflow-hidden min-w-0 min-h-0"
                :style="{
                  gridColumn: `span ${Math.min(btn.colSpan ?? 1, effectiveCols)} / span ${Math.min(btn.colSpan ?? 1, effectiveCols)}`,
                  gridRow: `span ${btn.rowSpan ?? 1} / span ${btn.rowSpan ?? 1}`,
                }"
              >
                <GridButton
                  :button="btn"
                  :compact="isFullscreen || isCover"
                  @press="handlePress"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cyber-shell {
  background:
    radial-gradient(ellipse at 50% 0%, var(--theme-shell-top) 0%, transparent 60%),
    radial-gradient(ellipse at 50% 100%, var(--theme-shell-bottom) 0%, transparent 60%),
    var(--theme-shell-bg);
  border: 1px solid var(--theme-shell-border);
  border-radius: var(--theme-btn-radius);
  box-shadow:
    0 0 0 1px var(--theme-shell-border),
    0 4px 40px -8px rgba(0, 0, 0, 0.6),
    0 0 80px -16px var(--theme-shell-top),
    inset 0 0 40px -16px var(--theme-shell-top);
  clip-path: var(--theme-shell-clip-path);
}

.scroller {
  /* Pages only ever scroll sideways. With the default `auto` a few px of
     vertical finger drift during a tap started a (pointless) vertical pan:
     the browser fired pointercancel and the press was lost. */
  touch-action: pan-x;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

/* One page: nothing to swipe to, so the browser must not claim a touch for
   panning at all. Otherwise a few px of sideways drift during a tap is taken
   as a swipe (pointercancel) and the press is lost. */
.scroller--single {
  touch-action: none;
}

.scroller::-webkit-scrollbar {
  display: none;
}

/* Fullscreen: drop the rounded shell + clip-path so the grid reaches every edge
   of the device viewport. Safe-area handled via env() on the parent. */
.shell--fullscreen {
  border-radius: 0;
  border: none;
  box-shadow: none;
  clip-path: none;
}

.snap-page {
  scroll-snap-align: center;
  scroll-snap-stop: always;
}

.bg-grid-dot {
  background-image: radial-gradient(circle, var(--theme-shell-top) 1px, transparent 1px);
  background-size: 24px 24px;
}

.scanline {
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    var(--theme-shell-top) 2px,
    var(--theme-shell-top) 3px
  );
}

:deep(.cyber-ghost) {
  opacity: 0.25;
  transition: opacity 0.15s;
}

.theme-genshin-shell {
  box-shadow:
    0 10px 30px -10px rgba(0, 0, 0, 0.7),
    inset 0 0 0 1px rgba(211, 188, 142, 0.1) !important;
}
</style>
