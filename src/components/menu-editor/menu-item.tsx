"use client";

import type { MenuItem } from "@/types";
import { memo, type ReactElement } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { parseMinecraftText } from "@/lib/minecraft-colors";
import { getPreviewUrl } from "@/lib/custom-materials";
import { getMaterial } from "./material-icon";
import { CustomMaterialIcon } from "./custom-material-icon";

interface MenuItemDisplayProps {
  item: Pick<
    MenuItem,
    "material" | "materialPreviewUrl" | "amount" | "customModelData"
  >;
}

export function MenuItemTooltip({
  item,
  children,
  disabled,
  showMaterialId = false,
}: {
  item: Pick<MenuItem, "material" | "displayName" | "lore" | "amount">;
  children: ReactElement;
  disabled?: boolean;
  showMaterialId?: boolean;
}) {
  const title =
    item.displayName || getMaterial(item.material)?.name || item.material;

  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {!disabled && (
        <TooltipContent
          side="right"
          align="start"
          sideOffset={8}
          showArrow={false}
          className="pointer-events-none max-w-[min(24rem,calc(100vw-1rem))] rounded-sm border border-[#5c2390] bg-[#100010]/95 px-2.5 py-1.5 text-left text-sm leading-snug break-words whitespace-pre-wrap text-white shadow-lg [text-shadow:1px_1px_#3f183f]"
        >
          <div>{parseMinecraftText(title)}</div>
          {showMaterialId && (
            <div className="font-mono text-xs text-[#aaaaaa]">
              {item.material}
            </div>
          )}
          {item.lore?.map((line, index) => (
            <div key={index} className="min-h-[1lh] text-[#aaaaaa]">
              {parseMinecraftText(line)}
            </div>
          ))}
          {(item.amount ?? 1) > 1 && (
            <div className="mt-1 text-xs text-[#aaaaaa]">
              数量 {item.amount}
            </div>
          )}
        </TooltipContent>
      )}
    </Tooltip>
  );
}

export const MenuItemDisplay = memo(function MenuItemDisplay({
  item,
}: MenuItemDisplayProps) {
  const material = getMaterial(item.material);
  const previewUrl = getPreviewUrl(item.materialPreviewUrl);
  const isGlassPane =
    material?.id === "glass_pane" ||
    material?.id.endsWith("_stained_glass_pane");

  return (
    <div className="h-full w-full">
      <div className="flex size-full items-center justify-center overflow-hidden">
        <CustomMaterialIcon
          value={item.material}
          previewUrl={previewUrl}
          className={
            previewUrl
              ? "size-[48px]"
              : isGlassPane
                ? "size-[calc(50px*8/7)]"
                : "size-[54px]"
          }
        />
      </div>
      {/* 物品数量 */}
      {item.amount && item.amount > 1 && (
        <span className="pointer-events-none absolute right-[3px] bottom-0 text-[14px] leading-none font-bold text-white [text-shadow:2px_2px_0_#3f3f3f]">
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
});
