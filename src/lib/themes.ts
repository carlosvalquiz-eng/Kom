import { ref } from 'vue';

export type ThemeName = 'cyber' | 'midnight' | 'ember';

export const THEMES: Record<ThemeName, { label: string; accentH: number; previewColor: string }> = {
  cyber: { label: 'Estudio Azul', accentH: 217, previewColor: '#3b82f6' },
  midnight: { label: 'Medianoche', accentH: 262, previewColor: '#8b5cf6' },
  ember: { label: 'Ámbar Cálido', accentH: 38, previewColor: '#f59e0b' },
};

export function isValidTheme(name: string | null | undefined): name is ThemeName {
  return typeof name === 'string' && Object.prototype.hasOwnProperty.call(THEMES, name);
}

const _savedTheme = (() => {
  try {
    const raw = localStorage.getItem('theme');
    if (raw && !isValidTheme(raw)) {
      localStorage.setItem('theme', 'cyber');
      return 'cyber';
    }
    return raw;
  } catch (_) {
    return null;
  }
})();

export const currentAccentH = ref<number>(
  isValidTheme(_savedTheme) ? THEMES[_savedTheme].accentH : 217,
);

export function applyTheme(name: ThemeName): void {
  document.documentElement.setAttribute('data-theme', name);
  try {
    localStorage.setItem('theme', name);
  } catch (_) {}
  currentAccentH.value = THEMES[name].accentH;
}
