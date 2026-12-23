"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useDraggable } from "@dnd-kit/core";
import { Pencil, Search, SlidersHorizontal, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { MenuItem } from "@/types";
import type { ItemAsset } from "@/types/plugin";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useConfirm } from "@/hooks/use-confirm";
import {
  getMaterialValue,
  matchesCustomMaterial,
} from "@/lib/custom-materials";
import { cn } from "@/lib/utils";
import { useItemAssetStore } from "@/store/item-asset-store";
import { useCustomMaterialStore } from "@/store/custom-material-store";
import { CategoryLabel } from "./category-label";
import { MaterialManagerPlugin } from "./material-manager-plugin";
import { getMaterial, materials, normalizeMaterialId } from "../material-icon";
import { CustomMaterialIcon } from "../custom-material-icon";
import { MenuItemTooltip } from "../menu-item";
import { AddItemAssetDialog } from "../add-item-asset-dialog";

const PAGE_SIZE = 60;
type LibraryTab = "vanilla" | "custom" | "assets";

interface LibraryEntry {
  id: string;
  name: string;
  category?: string;
  template: Partial<MenuItem>;
  asset?: ItemAsset;
}

function LibraryRow({
  entry,
  children,
}: {
  entry: LibraryEntry;
  children?: ReactNode;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: entry.id,
    data: { template: entry.template },
  });
  return useMemo(() => {
    const material = entry.template.material ?? "STONE";
    const materialName = getMaterial(material)?.name;

    const icon = (
      <CustomMaterialIcon
        value={material}
        previewUrl={entry.template.materialPreviewUrl}
        className="pointer-events-none size-10"
      />
    );
    if (!entry.asset) {
      return (
        <MenuItemTooltip
          item={{ material, displayName: entry.name }}
          disabled={isDragging}
          showMaterialId
        >
          <button
            ref={setNodeRef}
            type="button"
            className={cn(
              "hover:bg-accent/40 focus-visible:ring-ring flex aspect-square min-w-0 cursor-grab touch-none items-center justify-center rounded-md border focus-visible:ring-2 focus-visible:outline-none",
              isDragging && "cursor-grabbing opacity-50"
            )}
            {...attributes}
            {...listeners}
            aria-label={entry.name}
          >
            {icon}
          </button>
        </MenuItemTooltip>
      );
    }

    return (
      <article
        className={cn(
          "hover:bg-accent/40 flex min-w-0 items-center rounded-md border transition-colors",
          isDragging && "opacity-50"
        )}
        ref={setNodeRef}
      >
        <button
          type="button"
          className={cn(
            "flex min-h-[68px] min-w-0 flex-1 cursor-grab touch-none items-center gap-2 px-2 py-2.5 text-left",
            isDragging && "cursor-grabbing"
          )}
          {...attributes}
          {...listeners}
          aria-label={entry.name}
          title={entry.name}
        >
          {icon}
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="flex min-w-0 items-center gap-1.5">
              {entry.category && (
                <Badge
                  title={entry.category}
                  className="max-w-[45%] shrink-0 truncate border-blue-300 bg-blue-100 px-1.5 py-0 text-[10px] leading-4 font-normal text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
                >
                  <span className="truncate">{entry.category}</span>
                </Badge>
              )}
              <span className="truncate text-sm font-medium">{entry.name}</span>
            </span>
            <span
              className="text-muted-foreground block truncate text-xs"
              title={material}
            >
              {materialName && `${materialName} · `}
              {material}
            </span>
          </span>
        </button>
        {children}
      </article>
    );
  }, [attributes, children, entry, isDragging, listeners, setNodeRef]);
}

export function MaterialLibrary() {
  const assets = useItemAssetStore((state) => state.assets);
  const loadAssets = useItemAssetStore((state) => state.load);
  const removeAsset = useItemAssetStore((state) => state.remove);
  const customMaterials = useCustomMaterialStore((state) => state.materials);
  const { confirm, ConfirmDialog } = useConfirm();
  const [tab, setTab] = useState<LibraryTab>("vanilla");
  const [searchInput, setSearchInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [managerOpen, setManagerOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<ItemAsset | null>(null);

  useEffect(() => {
    try {
      loadAssets();
    } catch {
      toast.error("无法读取资产库");
    }
  }, [loadAssets]);

  useEffect(() => {
    if (isComposing) return;
    const timer = window.setTimeout(
      () => setQuery(searchInput.trim().toLowerCase()),
      300
    );
    return () => window.clearTimeout(timer);
  }, [isComposing, searchInput]);

  const itemMaterials = useMemo(
    () => customMaterials.filter((entry) => entry.kind !== "BACKGROUND"),
    [customMaterials]
  );
  const categories = [
    ...new Set(
      (tab === "custom" ? itemMaterials : tab === "assets" ? assets : []).map(
        (entry) => entry.category
      )
    ),
  ];
  const activeCategory = categories.includes(category) ? category : "";
  const entries = useMemo<LibraryEntry[]>(() => {
    if (tab === "vanilla") {
      const idQuery = normalizeMaterialId(query);
      return materials
        .filter(
          (material) =>
            material.id.includes(idQuery) || material.name.includes(query)
        )
        .map((material) => ({
          id: `vanilla:${material.id}`,
          name: material.name,
          template: { material: material.id.toUpperCase() },
        }));
    }
    if (tab === "custom") {
      return itemMaterials
        .filter(
          (entry) =>
            (!activeCategory || entry.category === activeCategory) &&
            matchesCustomMaterial(entry, query)
        )
        .map((entry) => ({
          id: `custom:${entry.id}`,
          name: entry.name,
          template: {
            material: getMaterialValue(entry),
            materialPreviewUrl: entry.previewUrl,
          },
        }));
    }
    return assets
      .filter((asset) => {
        if (activeCategory && asset.category !== activeCategory) return false;
        if (!query) return true;
        return [
          asset.name,
          asset.description,
          asset.category,
          ...asset.tags,
          asset.template.material,
          getMaterial(asset.template.material ?? "STONE")?.name,
        ].some((value) => value?.toLowerCase().includes(query));
      })
      .map((asset) => ({
        id: `asset:${asset.id}`,
        name: asset.name,
        category: asset.category,
        template: asset.template,
        asset,
      }));
  }, [activeCategory, assets, itemMaterials, query, tab]);

  async function deleteAsset(assetId: string) {
    if (
      !(await confirm({
        title: "删除资产",
        description: "确定要删除这个资产吗？",
        variant: "destructive",
        confirmText: "删除",
      }))
    )
      return;
    try {
      removeAsset(assetId);
    } catch {
      toast.error("无法保存资产库");
    }
  }

  return (
    <aside
      aria-label="素材库"
      className="bg-background flex h-full min-w-[200px] flex-col border-l text-sm"
    >
      <div className="shrink-0 space-y-2 border-b p-2">
        <h2 className="flex h-7 items-center px-1 font-medium">素材库</h2>
        <Tabs
          value={tab}
          onValueChange={(value) => {
            setTab(value as LibraryTab);
            setCategory("");
          }}
        >
          <TabsList aria-label="素材来源" className="w-full">
            <TabsTrigger value="vanilla">原版</TabsTrigger>
            <TabsTrigger value="custom">自定义</TabsTrigger>
            <TabsTrigger value="assets">资产</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-1.5">
          {categories.length > 0 && (
            <Select
              value={activeCategory ? `category:${activeCategory}` : "all"}
              onValueChange={(value) =>
                setCategory(
                  value === "all" ? "" : value.slice("category:".length)
                )
              }
            >
              <SelectTrigger
                aria-label="素材分类"
                title={activeCategory || "全部"}
                className="w-20 shrink-0 px-2"
              >
                <SelectValue>
                  <CategoryLabel label={activeCategory || "全部"} />
                </SelectValue>
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                <SelectItem value="all">全部</SelectItem>
                {categories.map((name) => (
                  <SelectItem key={name} value={`category:${name}`}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden
              className="text-muted-foreground pointer-events-none absolute top-2.5 left-2 size-4"
            />
            <Input
              type="search"
              aria-label="搜索素材"
              placeholder="搜索名称或 ID"
              className="pl-7 text-sm"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onCompositionStart={() => setIsComposing(true)}
              onCompositionEnd={(event) => {
                setSearchInput(event.currentTarget.value);
                setIsComposing(false);
              }}
            />
          </div>
        </div>
      </div>
      <div
        key={tab}
        className="motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 flex min-h-0 flex-1 flex-col motion-safe:duration-200 motion-safe:ease-out"
      >
        <LibraryResults
          key={JSON.stringify([query, activeCategory])}
          entries={entries}
          grid={tab !== "assets"}
        >
          {({ asset }) =>
            asset && (
              <div className="flex shrink-0 flex-col gap-1.5 pr-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-6"
                  title="编辑资产"
                  aria-label="编辑资产"
                  onClick={() => setEditingAsset(asset)}
                >
                  <Pencil />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-6"
                  title="删除资产"
                  aria-label="删除资产"
                  onClick={() => void deleteAsset(asset.id)}
                >
                  <Trash2 />
                </Button>
              </div>
            )
          }
        </LibraryResults>
      </div>
      {tab === "custom" && (
        <div className="shrink-0 border-t p-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            className="h-9 w-full text-sm"
            onClick={() => setManagerOpen(true)}
          >
            <SlidersHorizontal className="mr-2 size-4" />
            管理材质
          </Button>
        </div>
      )}
      {editingAsset && (
        <AddItemAssetDialog
          asset={editingAsset}
          onClose={() => setEditingAsset(null)}
        />
      )}
      <Dialog open={managerOpen} onOpenChange={setManagerOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="flex h-[min(640px,85dvh)] flex-col gap-0 overflow-hidden p-0"
        >
          <DialogHeader className="shrink-0 border-b p-4">
            <DialogTitle>材质管理</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1">
            <MaterialManagerPlugin />
          </div>
        </DialogContent>
      </Dialog>
      {ConfirmDialog}
    </aside>
  );
}

function LibraryResults({
  entries,
  grid,
  children,
}: {
  entries: LibraryEntry[];
  grid: boolean;
  children: (entry: LibraryEntry) => ReactNode;
}) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const viewport = useRef<HTMLDivElement>(null);
  const nextPage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (limit >= entries.length || !nextPage.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setLimit((current) => current + PAGE_SIZE);
        }
      },
      { root: viewport.current, rootMargin: "160px 0px" }
    );
    observer.observe(nextPage.current);
    return () => observer.disconnect();
  }, [entries.length, limit]);

  return (
    <div
      ref={viewport}
      className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2"
    >
      {entries.length === 0 && (
        <p className="text-muted-foreground py-6 text-center">没有找到素材</p>
      )}
      <div
        className={
          grid
            ? "grid grid-cols-[repeat(auto-fill,minmax(48px,1fr))] gap-1.5"
            : "space-y-1.5"
        }
      >
        {entries.slice(0, limit).map((entry) => (
          <LibraryRow key={entry.id} entry={entry}>
            {children(entry)}
          </LibraryRow>
        ))}
      </div>
      {limit < entries.length && (
        <div ref={nextPage} className="h-px" aria-hidden />
      )}
    </div>
  );
}
