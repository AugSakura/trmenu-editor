import type { MenuSize, MenuType } from "@/types";

export interface MenuDimensions {
  columns: number;
  rows: number;
  slots: number;
}

export function getMenuDimensions(
  type: MenuType,
  size: MenuSize
): MenuDimensions {
  if (type === "HOPPER") return { columns: 5, rows: 1, slots: 5 };
  if (type === "DISPENSER" || type === "DROPPER") {
    return { columns: 3, rows: 3, slots: 9 };
  }
  const rows = Math.max(1, Math.min(6, Math.round(size / 9)));
  return { columns: 9, rows, slots: rows * 9 };
}

export function getDefaultMenuSize(type: MenuType): MenuSize {
  if (type === "HOPPER") return 5;
  if (type === "DISPENSER" || type === "DROPPER") return 9;
  return 54;
}

export function getMenuLayoutWidth(type: MenuType) {
  return type === "HOPPER" ? 5 : type === "CHEST" ? 9 : 3;
}
