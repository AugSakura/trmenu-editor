"use client";

import { PluginComponentProps } from "@/types/plugin";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PanelTop, Square } from "lucide-react";
import { useConfirm } from "@/hooks/use-confirm";
import { toast } from "sonner";

interface ColorScheme {
  id: string;
  name: string;
  description: string;
  colors: string[];
  preview: string[];
  theme: "light" | "dark" | "colorful";
}

const COLOR_SCHEMES: ColorScheme[] = [
  {
    id: "ocean",
    name: "海洋",
    description: "深邃的海洋蓝色主题",
    colors: ["LIGHT_BLUE", "CYAN", "BLUE", "PURPLE"],
    preview: ["#87CEEB", "#00CED1", "#0000FF", "#800080"],
    theme: "dark",
  },
  {
    id: "forest",
    name: "森林",
    description: "清新的绿色自然主题",
    colors: ["LIME", "GREEN", "DARK_GREEN", "BROWN"],
    preview: ["#7FFF00", "#00FF00", "#006400", "#8B4513"],
    theme: "light",
  },
  {
    id: "sunset",
    name: "日落",
    description: "温暖的日落色调",
    colors: ["ORANGE", "RED", "PINK", "MAGENTA"],
    preview: ["#FFA500", "#FF0000", "#FFC0CB", "#FF00FF"],
    theme: "colorful",
  },
  {
    id: "monochrome",
    name: "黑白",
    description: "简约的黑白灰主题",
    colors: ["WHITE", "LIGHT_GRAY", "GRAY", "BLACK"],
    preview: ["#FFFFFF", "#D3D3D3", "#808080", "#000000"],
    theme: "light",
  },
  {
    id: "neon",
    name: "霓虹",
    description: "鲜艳的霓虹灯效果",
    colors: ["PINK", "MAGENTA", "PURPLE", "CYAN"],
    preview: ["#FFC0CB", "#FF00FF", "#800080", "#00CED1"],
    theme: "colorful",
  },
  {
    id: "earth",
    name: "大地",
    description: "沉稳的大地色系",
    colors: ["BROWN", "ORANGE", "YELLOW", "GREEN"],
    preview: ["#8B4513", "#FFA500", "#FFFF00", "#00FF00"],
    theme: "light",
  },
  {
    id: "ice",
    name: "冰霜",
    description: "冷酷的冰蓝色调",
    colors: ["WHITE", "LIGHT_BLUE", "CYAN", "BLUE"],
    preview: ["#FFFFFF", "#87CEEB", "#00CED1", "#0000FF"],
    theme: "light",
  },
  {
    id: "fire",
    name: "烈焰",
    description: "炽热的火焰色彩",
    colors: ["YELLOW", "ORANGE", "RED", "BLACK"],
    preview: ["#FFFF00", "#FFA500", "#FF0000", "#000000"],
    theme: "dark",
  },
];

export function ColorSchemePlugin({ onItemCreate }: PluginComponentProps) {
  const { confirm, ConfirmDialog } = useConfirm();

  const applyScheme = async (scheme: ColorScheme) => {
    const shouldApply = await confirm({
      title: "应用配色方案",
      description: `确定要应用"${scheme.name}"配色方案吗？\n这将在顶部行应用该配色。`,
    });

    if (!shouldApply) return;

    // 在顶部行应用配色
    for (let i = 0; i < 9; i++) {
      const colorIndex = Math.floor((i / 9) * scheme.colors.length);
      const color =
        scheme.colors[Math.min(colorIndex, scheme.colors.length - 1)];

      onItemCreate?.({
        slot: i,
        material: `${color}_STAINED_GLASS_PANE`,
        displayName: " ",
      });
    }

    await confirm({
      title: "成功",
      description: `已应用"${scheme.name}"配色方案！`,
      confirmText: "知道了",
      cancelText: "",
    });
  };

  const applyFullScheme = async (scheme: ColorScheme) => {
    const shouldApply = await confirm({
      title: "完整应用配色",
      description: `确定要完整应用"${scheme.name}"配色吗？\n这将用该配色填充所有边框。`,
    });

    if (!shouldApply) return;

    // 顶部边框
    for (let i = 0; i < 9; i++) {
      const colorIndex = Math.floor((i / 9) * scheme.colors.length);
      const color =
        scheme.colors[Math.min(colorIndex, scheme.colors.length - 1)];
      onItemCreate?.({
        slot: i,
        material: `${color}_STAINED_GLASS_PANE`,
        displayName: " ",
      });
    }

    // 底部边框
    for (let i = 45; i < 54; i++) {
      const colorIndex = Math.floor(((i - 45) / 9) * scheme.colors.length);
      const color =
        scheme.colors[Math.min(colorIndex, scheme.colors.length - 1)];
      onItemCreate?.({
        slot: i,
        material: `${color}_STAINED_GLASS_PANE`,
        displayName: " ",
      });
    }

    // 左右边框
    for (let row = 1; row < 5; row++) {
      const colorIndex = Math.floor((row / 5) * scheme.colors.length);
      const color =
        scheme.colors[Math.min(colorIndex, scheme.colors.length - 1)];

      // 左边
      onItemCreate?.({
        slot: row * 9,
        material: `${color}_STAINED_GLASS_PANE`,
        displayName: " ",
      });

      // 右边
      onItemCreate?.({
        slot: row * 9 + 8,
        material: `${color}_STAINED_GLASS_PANE`,
        displayName: " ",
      });
    }

    toast.success(`已完整应用"${scheme.name}"配色方案！`);
  };

  const groups = [
    { theme: "light", label: "明亮主题" },
    { theme: "dark", label: "深色主题" },
    { theme: "colorful", label: "彩色主题" },
  ];

  return (
    <>
      <ScrollArea className="h-full">
        <div className="space-y-4 p-3 text-sm">
          {groups.map(({ theme, label }) => (
            <section key={theme} className="space-y-2">
              <h4 className="text-muted-foreground text-sm font-medium">
                {label}
              </h4>
              {COLOR_SCHEMES.filter((scheme) => scheme.theme === theme).map(
                (scheme) => (
                  <SchemeCard
                    key={scheme.id}
                    scheme={scheme}
                    onApply={applyScheme}
                    onApplyFull={applyFullScheme}
                  />
                )
              )}
            </section>
          ))}
        </div>
      </ScrollArea>
      {ConfirmDialog}
    </>
  );
}

function SchemeCard({
  scheme,
  onApply,
  onApplyFull,
}: {
  scheme: ColorScheme;
  onApply: (scheme: ColorScheme) => void;
  onApplyFull: (scheme: ColorScheme) => void;
}) {
  return (
    <article className="hover:bg-accent/40 flex items-center gap-2 rounded-md border p-2 transition-colors">
      <div
        aria-hidden
        className="ring-border flex size-12 shrink-0 overflow-hidden rounded-md ring-1"
      >
        {scheme.preview.map((color) => (
          <span
            key={color}
            className="flex-1"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h5 className="text-sm font-medium">{scheme.name}</h5>
        <p className="text-muted-foreground text-xs">{scheme.description}</p>
      </div>
      <div className="flex shrink-0 flex-col gap-1">
        <Button
          variant="outline"
          size="sm"
          className="h-7 justify-start gap-1.5 px-2 text-xs"
          onClick={() => onApply(scheme)}
        >
          <PanelTop />
          应用顶部
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 justify-start gap-1.5 px-2 text-xs"
          onClick={() => onApplyFull(scheme)}
        >
          <Square />
          完整应用
        </Button>
      </div>
    </article>
  );
}
