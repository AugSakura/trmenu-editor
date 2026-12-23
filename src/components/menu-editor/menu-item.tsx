"use client";

import type { MenuItem } from "@/types";
import { getMaterial, MaterialIcon } from "./material-icon";

interface MenuItemDisplayProps {
  item: MenuItem;
}

export function MenuItemDisplay({ item }: MenuItemDisplayProps) {
  const material = getMaterial(item.material);
  const title = material
    ? material.name + " (" + item.material + ")"
    : item.material;

  return (
    <div
      className="flex h-full w-full items-center justify-center p-0.5"
      title={title}
    >
      <MaterialIcon material={material} className="size-auto w-full max-w-11" />
      {/* 物品数量 */}
      {item.amount && item.amount > 1 && (
        <span className="text-foreground/80 bg-background/80 absolute right-1 bottom-1 rounded px-1 text-[10px] leading-none font-medium">
          {item.amount}
        </span>
      )}

      {/* 自定义模型数据标识 */}
      {item.customModelData && (
        <span className="text-muted-foreground/70 bg-background/80 absolute top-1 right-1 rounded px-1 font-mono text-[9px] leading-none">
          #{item.customModelData}
        </span>
      )}
    </div>
  );
}
