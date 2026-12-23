"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { PluginComponentProps, ItemAsset } from "@/types/plugin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Plus, Search, Trash2, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useConfirm } from "@/hooks/use-confirm";
import { usePrompt } from "@/hooks/use-prompt";
import { getMaterial, MaterialIcon } from "../material-icon";

// 本地存储的资产库
const ASSETS_STORAGE_KEY = "trmenu-item-assets";

// 初始化默认资产
const getInitialAssets = (): ItemAsset[] => {
  const stored = localStorage.getItem(ASSETS_STORAGE_KEY);
  if (stored) {
    return JSON.parse(stored);
  }

  // 初始化一些默认资产
  const defaultAssets: ItemAsset[] = [
    {
      id: "asset-1",
      name: "关闭按钮",
      description: "红色玻璃板，点击关闭菜单",
      category: "按钮",
      tags: ["关闭", "按钮", "常用"],
      createdAt: new Date().toISOString(),
      template: {
        material: "RED_STAINED_GLASS_PANE",
        displayName: "§c§l关闭",
        lore: ["§7点击关闭菜单"],
        actions: [
          {
            id: "action-close-1",
            type: "CLOSE",
            clickType: "ALL",
            value: "",
          },
        ],
      },
    },
    {
      id: "asset-2",
      name: "返回按钮",
      description: "箭头，返回上一级菜单",
      category: "按钮",
      tags: ["返回", "按钮", "常用"],
      createdAt: new Date().toISOString(),
      template: {
        material: "ARROW",
        displayName: "§e§l返回",
        lore: ["§7点击返回上一级"],
        actions: [],
      },
    },
    {
      id: "asset-3",
      name: "下一页",
      description: "绿色染料，翻页按钮",
      category: "按钮",
      tags: ["翻页", "按钮"],
      createdAt: new Date().toISOString(),
      template: {
        material: "LIME_DYE",
        displayName: "§a§l下一页",
        lore: ["§7点击查看下一页"],
        actions: [],
      },
    },
    {
      id: "asset-4",
      name: "装饰-黑色玻璃板",
      description: "黑色玻璃板装饰",
      category: "装饰",
      tags: ["装饰", "玻璃"],
      createdAt: new Date().toISOString(),
      template: {
        material: "BLACK_STAINED_GLASS_PANE",
        displayName: " ",
        lore: [],
      },
    },
    {
      id: "asset-5",
      name: "装饰-灰色玻璃板",
      description: "灰色玻璃板装饰",
      category: "装饰",
      tags: ["装饰", "玻璃"],
      createdAt: new Date().toISOString(),
      template: {
        material: "GRAY_STAINED_GLASS_PANE",
        displayName: " ",
        lore: [],
      },
    },
    {
      id: "asset-6",
      name: "信息提示",
      description: "书本，用于显示信息",
      category: "功能",
      tags: ["信息", "提示"],
      createdAt: new Date().toISOString(),
      template: {
        material: "BOOK",
        displayName: "§b§l信息",
        lore: ["§7这是一条信息提示"],
      },
    },
    {
      id: "asset-7",
      name: "确认按钮",
      description: "绿色羊毛，确认操作",
      category: "按钮",
      tags: ["确认", "按钮"],
      createdAt: new Date().toISOString(),
      template: {
        material: "LIME_WOOL",
        displayName: "§a§l✔ 确认",
        lore: ["§7点击确认操作"],
      },
    },
    {
      id: "asset-8",
      name: "取消按钮",
      description: "红色羊毛，取消操作",
      category: "按钮",
      tags: ["取消", "按钮"],
      createdAt: new Date().toISOString(),
      template: {
        material: "RED_WOOL",
        displayName: "§c§l✖ 取消",
        lore: ["§7点击取消操作"],
      },
    },
  ];
  localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(defaultAssets));
  return defaultAssets;
};

export function ItemAssetsPlugin({
  onItemCreate,
  selectedItem,
}: PluginComponentProps) {
  const [assets, setAssets] = useState<ItemAsset[]>(getInitialAssets);
  const { confirm, ConfirmDialog } = useConfirm();
  const { prompt, PromptDialog } = usePrompt();
  const [searchInput, setSearchInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [draggedItem, setDraggedItem] = useState<ItemAsset | null>(null);

  useEffect(() => {
    if (isComposing || searchInput === searchQuery) return;
    const timer = window.setTimeout(() => setSearchQuery(searchInput), 300);
    return () => window.clearTimeout(timer);
  }, [isComposing, searchInput, searchQuery]);

  // 保存资产到本地存储
  const saveAssets = (newAssets: ItemAsset[]) => {
    setAssets(newAssets);
    localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(newAssets));
  };

  // 添加当前选中的物品到资产库
  const addCurrentItem = async () => {
    if (!selectedItem) {
      await confirm({
        title: "提示",
        description: "请先选择一个物品",
        confirmText: "知道了",
        cancelText: "",
      });
      return;
    }

    const name = await prompt({
      title: "添加资产",
      description: "请输入资产名称",
      defaultValue: selectedItem.displayName || "新资产",
      placeholder: "资产名称",
    });
    if (!name) return;

    const category = await prompt({
      title: "资产分类",
      description: "请输入分类",
      defaultValue: "自定义",
      placeholder: "分类名称",
    });
    if (!category) return;

    const newAsset: ItemAsset = {
      id: `asset-${Date.now()}`,
      name,
      description: `来自槽位 ${selectedItem.slot}`,
      category,
      tags: [category],
      createdAt: new Date().toISOString(),
      template: {
        material: selectedItem.material,
        displayName: selectedItem.displayName,
        lore: selectedItem.lore,
        amount: selectedItem.amount,
        customModelData: selectedItem.customModelData,
        actions: selectedItem.actions,
      },
    };

    saveAssets([...assets, newAsset]);
  };

  // 删除资产
  const deleteAsset = async (assetId: string) => {
    const shouldDelete = await confirm({
      title: "删除资产",
      description: "确定要删除这个资产吗？",
      variant: "destructive",
      confirmText: "删除",
    });
    if (!shouldDelete) return;
    saveAssets(assets.filter((a) => a.id !== assetId));
  };

  // 使用资产（创建物品）
  const applyAsset = (asset: ItemAsset) => {
    if (onItemCreate) {
      onItemCreate(asset.template);
    }
  };

  const categoryLabel = selectedCategory === "all" ? "全部" : selectedCategory;
  const categories = [...new Set(assets.map((asset) => asset.category))];
  const filteredAssets = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      if (selectedCategory !== "all" && selectedCategory !== asset.category)
        return false;
      if (!query) return true;
      const material = getMaterial(asset.template.material ?? "STONE");
      return [
        asset.name,
        asset.description,
        asset.category,
        ...asset.tags,
        asset.template.material,
        material?.name,
      ].some((value) => value?.toLowerCase().includes(query));
    });
  }, [assets, searchQuery, selectedCategory]);

  return (
    <div className="flex h-full flex-col text-sm">
      <div className="flex shrink-0 items-center gap-2 border-b p-3">
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger
            aria-label={"资产分类: " + categoryLabel}
            className="w-24 shrink-0 px-2"
            title={categoryLabel}
          >
            <SelectValue>
              <CategoryLabel label={categoryLabel} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            <SelectItem value="all">全部</SelectItem>
            {categories
              .filter((category) => category !== "all")
              .map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 size-4"
          />
          <Input
            type="search"
            aria-label="搜索资产"
            placeholder="搜索资产"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={(event) => {
              setSearchInput(event.currentTarget.value);
              setIsComposing(false);
            }}
            className="pl-8 text-sm"
          />
        </div>
      </div>

      <div className="shrink-0 px-3 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={addCurrentItem}
          disabled={!selectedItem}
        >
          <Plus />
          添加当前物品
        </Button>
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-2 p-3">
          {filteredAssets.length === 0 && (
            <p className="text-muted-foreground py-6 text-center text-sm">
              {assets.length ? "没有找到匹配的资产" : "暂无资产"}
            </p>
          )}
          {filteredAssets.map((asset) => {
            const materialId = asset.template.material ?? "STONE";
            const material = getMaterial(materialId);
            return (
              <article
                key={asset.id}
                className={cn(
                  "hover:bg-accent/40 flex cursor-grab items-center gap-2 rounded-md border p-2 transition-colors",
                  draggedItem?.id === asset.id && "opacity-50"
                )}
                draggable
                onDragStart={() => setDraggedItem(asset)}
                onDragEnd={() => setDraggedItem(null)}
              >
                <MaterialIcon material={material} className="size-12" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Badge
                      variant="secondary"
                      className="h-5 max-w-[45%] items-center justify-center rounded-md border-blue-300 bg-blue-100 px-1.5 py-0 text-center text-xs leading-none font-normal text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
                      title={asset.category}
                    >
                      <span className="min-w-0 truncate">{asset.category}</span>
                    </Badge>
                    <h4
                      className="truncate text-sm font-medium"
                      title={asset.description || asset.name}
                    >
                      {asset.name}
                    </h4>
                  </div>
                  <p
                    className="text-muted-foreground flex flex-wrap items-baseline gap-x-2 text-xs"
                    title={materialId}
                  >
                    <span>{material?.name ?? "自定义材质"}</span>
                    <span className="max-w-full truncate font-mono">
                      {materialId}
                    </span>
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon-sm"
                        className="size-7"
                        aria-label="使用资产"
                        onClick={() => applyAsset(asset)}
                      >
                        <Download />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">使用资产</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="size-7"
                        aria-label="删除资产"
                        onClick={() => deleteAsset(asset.id)}
                      >
                        <Trash2 />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent side="left">删除资产</TooltipContent>
                  </Tooltip>
                </div>
              </article>
            );
          })}
        </div>
      </ScrollArea>

      <div
        role="status"
        className="text-muted-foreground shrink-0 border-t px-3 py-2 text-xs"
      >
        共 {filteredAssets.length} 个资产
      </div>
      {ConfirmDialog}
      {PromptDialog}
    </div>
  );
}

function CategoryLabel({ label }: { label: string }) {
  const viewportRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const viewport = viewportRef.current;
    const text = textRef.current;
    if (!viewport || !text) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animation: Animation | undefined;
    function update() {
      animation?.cancel();
      if (!viewport || !text || reducedMotion.matches) return;
      const overflow = text.offsetWidth - viewport.clientWidth;
      if (overflow <= 0) return;

      const duration = Math.max(2800, overflow * 65 + 1400);
      const end = "translateX(" + -overflow + "px)";
      animation = text.animate(
        [
          { transform: "translateX(0)", offset: 0 },
          { transform: "translateX(0)", offset: 0.14 },
          { transform: end, offset: 0.86 },
          { transform: end, offset: 1 },
        ],
        { duration, direction: "alternate", iterations: Infinity }
      );
    }

    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    observer.observe(text);
    reducedMotion.addEventListener("change", update);
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", update);
      animation?.cancel();
    };
  }, [label]);

  return (
    <span ref={viewportRef} className="block min-w-0 overflow-hidden">
      <span ref={textRef} className="block w-max whitespace-nowrap">
        {label}
      </span>
    </span>
  );
}
