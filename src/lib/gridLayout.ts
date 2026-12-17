import type { ButtonConfig } from '../types';

export const GRID_GAP = 10;

export function getEffectiveCols(
  baseCols: number,
  baseRows: number,
  isLandscape: boolean,
): number {
  const c = Math.max(1, baseCols || 5);
  const r = Math.max(1, baseRows || 3);
  if (isLandscape) {
    return Math.min(8, Math.max(6, c, r));
  }
  return Math.max(3, Math.min(4, Math.min(c, r)));
}

export function getEffectiveRows(
  baseCols: number,
  baseRows: number,
  isLandscape: boolean,
): number {
  const c = Math.max(1, baseCols || 5);
  const r = Math.max(1, baseRows || 3);
  return isLandscape ? Math.min(3, Math.min(c, r)) : Math.max(c, r);
}

export function isSlotEmpty(btn: ButtonConfig): boolean {
  if (
    btn.buttonKind === 'widget' ||
    btn.buttonKind === 'mascot' ||
    btn.buttonKind === 'monitor'
  ) {
    return false;
  }
  const hasAction = Boolean(
    btn.shortcutValue?.trim() ||
      btn.mediaAction?.trim() ||
      btn.appPath?.trim() ||
      btn.commandValue?.trim() ||
      btn.linkUrl?.trim(),
  );
  const hasLabel = Boolean(btn.label && btn.label.trim().length > 0);
  const hasIcon = Boolean(btn.icon && btn.icon.trim().length > 0);
  return !hasAction && !hasLabel && !hasIcon;
}

export function computeActualRows(
  buttons: ButtonConfig[],
  effectiveCols: number,
  minRows: number,
): number {
  if (!buttons || buttons.length === 0) return Math.max(1, minRows);

  const occupied: boolean[][] = [];
  const ensureRow = (r: number) => {
    while (occupied.length <= r) occupied.push(new Array(effectiveCols).fill(false));
  };
  const fits = (r: number, c: number, w: number, h: number) => {
    if (c + w > effectiveCols) return false;
    for (let dy = 0; dy < h; dy++) {
      ensureRow(r + dy);
      for (let dx = 0; dx < w; dx++) {
        if (occupied[r + dy][c + dx]) return false;
      }
    }
    return true;
  };
  const place = (r: number, c: number, w: number, h: number) => {
    for (let dy = 0; dy < h; dy++) {
      ensureRow(r + dy);
      for (let dx = 0; dx < w; dx++) {
        occupied[r + dy][c + dx] = true;
      }
    }
  };

  let maxRow = 0;
  for (const btn of buttons) {
    const w = Math.min(btn.colSpan ?? 1, effectiveCols);
    const h = Math.max(1, btn.rowSpan ?? 1);
    let placed = false;
    for (let r = 0; !placed; r++) {
      ensureRow(r);
      for (let c = 0; c <= effectiveCols - w; c++) {
        if (fits(r, c, w, h)) {
          place(r, c, w, h);
          maxRow = Math.max(maxRow, r + h);
          placed = true;
          break;
        }
      }
    }
  }
  return Math.max(minRows, maxRow);
}

export function computeCellSize(
  buttons: ButtonConfig[],
  effectiveCols: number,
  minRows: number,
  availWidth: number,
  availHeight: number,
  gap: number = GRID_GAP,
): number {
  if (availWidth <= 0 || availHeight <= 0) return 64;
  const rows = computeActualRows(buttons, effectiveCols, minRows);
  const byW = (availWidth - gap * (effectiveCols - 1)) / effectiveCols;
  const byH = (availHeight - gap * (rows - 1)) / rows;
  return Math.max(28, Math.floor(Math.min(byW, byH)));
}
