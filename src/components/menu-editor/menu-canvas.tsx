"use client";

import {
  getPreviewUrl,
  resolveBackgroundMaterial,
} from "@/lib/custom-materials";
import { useCustomMaterialStore } from "@/store/custom-material-store";
import { getMenuDimensions } from "@/lib/menu-geometry";
import { BackgroundPreview } from "./background-preview";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { MenuItem, MenuConfig } from "@/types";
import {
  Copy,
  Clipboard,
  Trash2,
  Files,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  FilePlus,
  FileX,
  BookmarkPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { DndMenuProvider } from "./dnd-context";
import { DraggableSlot } from "./draggable-slot";
import { MenuItemDisplay, MenuItemTooltip } from "./menu-item";
import { SelectionToolbar } from "./selection-toolbar";
import { CanvasToolbar } from "./canvas-toolbar";
import { CodeEditor } from "./code-editor";
import { useSelection } from "@/hooks/use-selection";
import { useConfirm } from "@/hooks/use-confirm";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import { parseMinecraftText, hasMinecraftColors } from "@/lib/minecraft-colors";

type ViewMode = "visual" | "code";

const MIN_CANVAS_ZOOM = 0.5;
const DEFAULT_SLOT_STYLE =
  "bg-[#8b8b8b] shadow-[inset_2px_2px_0_#373737,inset_-2px_-2px_0_#fff] hover:bg-[#aeaeae]";
const MAX_CANVAS_ZOOM = 2;
const CANVAS_ZOOM_STEP = 0.1;

interface MenuCanvasProps {
  children?: ReactNode;
  menu: MenuConfig;
  selectedItemId: string | null;
  onSelectItem: (itemId: string | null) => void;
  propertiesPanel?: ReactNode;
  onOpenMenuSettings: () => void;
  menuSettingsOpen: boolean;
  libraryOpen: boolean;
  onToggleLibrary: () => void;
  onItemMove: (itemId: string, newSlot: number) => void;
  onItemCopy?: (item: MenuItem) => void;
  onItemPaste?: (slot: number) => void;
  onAssetDrop?: (template: Partial<MenuItem>, slot: number) => void;
  onItemDelete?: (itemId: string) => void;
  onItemClone?: (item: MenuItem, targetSlot: number) => void;
  onAddItemAsset?: (item: MenuItem) => void;
  onBatchDelete?: (itemIds: string[]) => void;
  onBatchDragMove: (slotMap: Map<number, number>) => void;
  onBatchMove?: (
    slots: number[],
    direction: "up" | "down" | "left" | "right"
  ) => boolean | void;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  historyRevision: number;
  onMenuUpdate?: (updates: Partial<MenuConfig>) => void;
  clipboard?: MenuItem | null;
}

export function MenuCanvas({
  children,
  menu,
  selectedItemId,
  onSelectItem,
  propertiesPanel,
  onOpenMenuSettings,
  menuSettingsOpen,
  libraryOpen,
  onToggleLibrary,
  onItemMove,
  onItemCopy,
  onItemPaste,
  onAssetDrop,
  onItemDelete,
  onItemClone,
  onAddItemAsset,
  onBatchDelete,
  onBatchMove,
  onBatchDragMove,
  fullscreen,
  onToggleFullscreen,
  historyRevision,
  onMenuUpdate,
  clipboard,
}: MenuCanvasProps) {
  const [showPlayerInventory, setShowPlayerInventory] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("visual");
  const [showGrid, setShowGrid] = useState(false);
  const [createPageOpen, setCreatePageOpen] = useState(false);
  const [titleFrame, setTitleFrame] = useState<{
    title: MenuConfig["title"];
    index: number;
  }>();
  const [zoomLimits, setZoomLimits] = useState({ min: false, max: false });
  const fitScale = useRef(1);
  const canvasOffset = useRef({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const [isPanning, setIsPanning] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasContentRef = useRef<HTMLDivElement>(null);
  const lastMouseRef = useRef<{ x: number; y: number } | null>(null);
  const isMouseInsideRef = useRef(false);
  const panStartRef = useRef<{
    x: number;
    y: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);
  const isPanningRef = useRef(false);

  const paintCanvas = useCallback(() => {
    const content = canvasContentRef.current;
    if (!content) return;
    const { x, y } = canvasOffset.current;
    content.style.transform = `translate(${x}px, ${y}px) scale(${zoomRef.current * fitScale.current})`;
  }, []);

  const applyCanvasOffset = useCallback(
    (x: number, y: number) => {
      canvasOffset.current = { x, y };
      paintCanvas();
    },
    [paintCanvas]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const content = canvasContentRef.current;
    if (!canvas || !content) return;

    function fitCanvas() {
      if (!canvas || !content) return;
      const padding = window.getComputedStyle(canvas);
      const width =
        canvas.clientWidth -
        parseFloat(padding.paddingLeft) -
        parseFloat(padding.paddingRight);
      const height =
        canvas.clientHeight -
        parseFloat(padding.paddingTop) -
        parseFloat(padding.paddingBottom);
      if (width > 0 && height > 0) {
        fitScale.current = Math.min(
          1,
          width / content.offsetWidth,
          height / content.offsetHeight
        );
      }
      paintCanvas();
    }

    const observer = new ResizeObserver(fitCanvas);
    observer.observe(canvas);
    observer.observe(content);
    fitCanvas();
    return () => observer.disconnect();
  }, [paintCanvas, viewMode]);

  const pendingZoom = useRef<
    { delta: number; anchor?: { x: number; y: number } }[]
  >([]);
  const zoomFrame = useRef<number | null>(null);

  const queueZoom = useCallback(
    (delta: number, anchor?: { x: number; y: number }) => {
      pendingZoom.current.push({ delta, anchor });
      if (zoomFrame.current !== null) return;

      zoomFrame.current = window.requestAnimationFrame(() => {
        zoomFrame.current = null;
        const requests = pendingZoom.current;
        pendingZoom.current = [];
        const canvas = canvasRef.current;
        const content = canvasContentRef.current;
        if (!canvas || !content) return;

        const rect = canvas.getBoundingClientRect();
        const centerX =
          rect.left + content.offsetLeft + content.offsetWidth / 2;
        const centerY = rect.top + content.offsetTop + content.offsetHeight / 2;
        const initialScale = zoomRef.current;
        let scale = initialScale;
        let { x, y } = canvasOffset.current;
        for (const { delta, anchor } of requests) {
          const nextScale = Math.min(
            MAX_CANVAS_ZOOM,
            Math.max(MIN_CANVAS_ZOOM, Math.round((scale + delta) * 100) / 100)
          );
          if (nextScale === scale) continue;

          const anchorX = (anchor?.x ?? centerX) - centerX;
          const anchorY = (anchor?.y ?? centerY) - centerY;
          const ratio = nextScale / scale;
          x = anchorX - (anchorX - x) * ratio;
          y = anchorY - (anchorY - y) * ratio;
          scale = nextScale;
        }

        if (
          scale === initialScale &&
          x === canvasOffset.current.x &&
          y === canvasOffset.current.y
        ) {
          return;
        }

        zoomRef.current = scale;
        applyCanvasOffset(x, y);
        const min = scale === MIN_CANVAS_ZOOM;
        const max = scale === MAX_CANVAS_ZOOM;
        if (
          min !== (initialScale === MIN_CANVAS_ZOOM) ||
          max !== (initialScale === MAX_CANVAS_ZOOM)
        ) {
          setZoomLimits({ min, max });
        }
      });
    },
    [applyCanvasOffset]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    function handleWheel(event: WheelEvent) {
      if (!event.deltaY) return;
      event.preventDefault();
      queueZoom(Math.sign(-event.deltaY) * CANVAS_ZOOM_STEP, {
        x: event.clientX,
        y: event.clientY,
      });
    }

    canvas.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", handleWheel);
      if (zoomFrame.current !== null)
        window.cancelAnimationFrame(zoomFrame.current);
      zoomFrame.current = null;
      pendingZoom.current = [];
    };
  }, [queueZoom, viewMode]);

  const getZoomAnchor = () =>
    isMouseInsideRef.current ? (lastMouseRef.current ?? undefined) : undefined;

  const handleZoomIn = () => queueZoom(CANVAS_ZOOM_STEP, getZoomAnchor());
  const handleZoomOut = () => queueZoom(-CANVAS_ZOOM_STEP, getZoomAnchor());

  // 获取当前页码
  const currentPage = useEditorStore((state) => state.currentPage);
  const setCurrentPage = useEditorStore((state) => state.setCurrentPage);

  // 确保当前页码在有效范围内
  const pages = menu.pages || 1;
  const menuTitles = Array.isArray(menu.title) ? menu.title : [menu.title];
  const previewTitleIndex =
    titleFrame?.title === menu.title ? titleFrame.index : 0;
  useEffect(() => {
    const title = menu.title;
    if (!Array.isArray(title) || title.length < 2) return;
    const timer = window.setInterval(
      () => {
        setTitleFrame((frame) => ({
          title,
          index:
            ((frame?.title === title ? frame.index : 0) + 1) % title.length,
        }));
      },
      (menu.titleUpdate || 40) * 50
    );
    return () => window.clearInterval(timer);
  }, [menu.title, menu.titleUpdate]);
  useEffect(() => {
    if (currentPage >= pages && pages > 0) {
      setCurrentPage(Math.max(0, pages - 1));
    }
  }, [currentPage, pages, setCurrentPage]);
  const { confirm, ConfirmDialog } = useConfirm();

  const containerRef = useRef<HTMLDivElement>(null);
  const { selectedSlots, clearSelection, toggleSlot, updateSelectedSlots } =
    useSelection();
  useEffect(() => {
    clearSelection();
  }, [clearSelection, historyRevision, menu.id, currentPage]);

  // 处理画布点击，用于取消选中
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement;
      const isInsideMenu = containerRef.current?.contains(target);

      if (isInsideMenu) {
        if (
          e.button === 0 &&
          !target.closest("[data-slot], button, [role='button']")
        ) {
          onSelectItem(null);
          clearSelection();
        }
        return;
      }
      if (!isInsideMenu) {
        const isInteractive = Boolean(
          target.closest("button, [role='button'], input, select, textarea, a")
        );

        if (!isInteractive) {
          if (e.button === 0) {
            e.preventDefault();
            panStartRef.current = {
              x: e.clientX,
              y: e.clientY,
              offsetX: canvasOffset.current.x,
              offsetY: canvasOffset.current.y,
            };
            isPanningRef.current = true;
            setIsPanning(true);
          }
          onSelectItem(null);
          clearSelection();
        }
      }
    },
    [onSelectItem, clearSelection]
  );

  function handleCanvasMouseMove(event: React.MouseEvent<HTMLDivElement>) {
    lastMouseRef.current = { x: event.clientX, y: event.clientY };
  }

  function handleCanvasMouseEnter(event: React.MouseEvent<HTMLDivElement>) {
    isMouseInsideRef.current = true;
    handleCanvasMouseMove(event);
  }

  function handleCanvasMouseLeave() {
    isMouseInsideRef.current = false;
  }

  useEffect(() => {
    let frame: number | null = null;
    let pointer: { x: number; y: number } | undefined;

    function paintPan() {
      frame = null;
      const start = panStartRef.current;
      if (!start || !pointer) return;
      applyCanvasOffset(
        start.offsetX + pointer.x - start.x,
        start.offsetY + pointer.y - start.y
      );
    }

    function handleMouseMove(event: MouseEvent) {
      if (!isPanningRef.current) return;
      pointer = { x: event.clientX, y: event.clientY };
      if (frame === null) frame = window.requestAnimationFrame(paintPan);
    }

    function endPan() {
      if (!isPanningRef.current) return;
      if (frame !== null) {
        window.cancelAnimationFrame(frame);
        paintPan();
      }
      pointer = undefined;
      isPanningRef.current = false;
      panStartRef.current = null;
      setIsPanning(false);
    }

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", endPan);
    window.addEventListener("blur", endPan);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", endPan);
      window.removeEventListener("blur", endPan);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [applyCanvasOffset]);

  // 计算行数和列数（提前计算，供后续使用）
  const {
    rows,
    columns: cols,
    slots,
  } = getMenuDimensions(menu.type, menu.size);

  // 批量操作：复制
  const handleBatchCopy = useCallback(() => {
    const items = menu.items.filter((item) => selectedSlots.has(item.slot));
    if (items.length > 0) {
      // setBatchClipboard({ items, mode: "copy" });
      // TODO: 实现批量复制到剪贴板
      console.log("批量复制:", items);
    }
  }, [menu.items, selectedSlots]);

  // 批量操作：剪切
  const handleBatchCut = useCallback(() => {
    const items = menu.items.filter((item) => selectedSlots.has(item.slot));
    if (items.length > 0) {
      // setBatchClipboard({ items, mode: "cut" });
      // TODO: 实现批量剪切到剪贴板
      console.log("批量剪切:", items);
    }
  }, [menu.items, selectedSlots]);

  // 批量操作：删除
  const handleBatchDelete = useCallback(() => {
    const itemIds = menu.items
      .filter(
        (item) =>
          (item.page ?? 0) === currentPage && selectedSlots.has(item.slot)
      )
      .map((item) => item.id);
    if (itemIds.length > 0 && onBatchDelete) {
      onBatchDelete(itemIds);
      clearSelection();
    }
  }, [menu.items, currentPage, selectedSlots, onBatchDelete, clearSelection]);

  // 批量拖动移动处理（新版本）
  const handleBatchDragMove = useCallback(
    (slotMap: Map<number, number>) => {
      // 执行移动
      onBatchDragMove(slotMap);

      // 更新选区
      const newSelectedSlots = new Set(slotMap.values());
      updateSelectedSlots(newSelectedSlots);
    },
    [onBatchDragMove, updateSelectedSlots]
  );

  // 批量操作：移动（键盘快捷键）
  const handleBatchMove = useCallback(
    (direction: "up" | "down" | "left" | "right") => {
      if (selectedSlots.size > 0 && onBatchMove) {
        if (onBatchMove(Array.from(selectedSlots), direction) === false) return;

        // 移动后更新选区到新位置
        const newSelectedSlots = new Set<number>();
        selectedSlots.forEach((slot) => {
          const row = Math.floor(slot / cols);
          const col = slot % cols;
          let newSlot = slot;

          switch (direction) {
            case "up":
              if (row > 0) newSlot = slot - cols;
              break;
            case "down":
              if (row < rows - 1) newSlot = slot + cols;
              break;
            case "left":
              if (col > 0) newSlot = slot - 1;
              break;
            case "right":
              if (col < cols - 1) newSlot = slot + 1;
              break;
          }

          newSelectedSlots.add(newSlot);
        });

        updateSelectedSlots(newSelectedSlots);
      }
    },
    [selectedSlots, onBatchMove, cols, rows, updateSelectedSlots]
  );

  // 快捷键支持
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 批量选择模式
      if (selectedSlots.size > 0) {
        // Ctrl/Cmd + C - 复制选中的项
        if ((e.ctrlKey || e.metaKey) && e.key === "c") {
          e.preventDefault();
          handleBatchCopy();
          return;
        }

        // Ctrl/Cmd + X - 剪切选中的项
        if ((e.ctrlKey || e.metaKey) && e.key === "x") {
          e.preventDefault();
          handleBatchCut();
          return;
        }

        // Delete - 删除选中的项
        if (e.key === "Delete") {
          e.preventDefault();
          handleBatchDelete();
          return;
        }

        // Escape - 取消选择
        if (e.key === "Escape") {
          e.preventDefault();
          clearSelection();
          return;
        }
      }

      // Escape - 取消单个物品选中
      if (e.key === "Escape" && selectedItemId) {
        e.preventDefault();
        onSelectItem(null);
        return;
      }

      // 单个物品操作
      if (selectedItemId && selectedSlots.size === 0) {
        // Ctrl/Cmd + C - 复制
        if ((e.ctrlKey || e.metaKey) && e.key === "c") {
          const item = menu.items.find((i) => i.id === selectedItemId);
          if (item && onItemCopy) {
            e.preventDefault();
            onItemCopy(item);
          }
        }

        // Ctrl/Cmd + V - 粘贴
        if ((e.ctrlKey || e.metaKey) && e.key === "v") {
          if (clipboard && onItemPaste) {
            e.preventDefault();
            const item = menu.items.find((i) => i.id === selectedItemId);
            const targetSlot = item?.slot ?? 0;
            onItemPaste(targetSlot);
          }
        }

        // Delete - 删除
        if (e.key === "Delete") {
          if (onItemDelete) {
            e.preventDefault();
            onItemDelete(selectedItemId);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    selectedItemId,
    selectedSlots,
    clipboard,
    menu.items,
    onItemCopy,
    onItemPaste,
    onItemDelete,
    onSelectItem,
    handleBatchCopy,
    handleBatchCut,
    handleBatchDelete,
    clearSelection,
  ]);

  // 获取指定槽位的物品
  const getItemAtSlot = useCallback(
    (slot: number): MenuItem | undefined => {
      return menu.items.find(
        (item) =>
          item.slot === slot &&
          (item.page === currentPage || (!item.page && currentPage === 0))
      );
    },
    [menu.items, currentPage]
  );

  // 渲染槽位
  const customMaterials = useCustomMaterialStore((state) => state.materials);
  const resolvedBackground = resolveBackgroundMaterial(
    menu.background,
    customMaterials
  );
  const backgroundPreview = getPreviewUrl(resolvedBackground?.previewUrl);
  function renderInventoryItem(slot: number) {
    const item = menu.playerInventory?.items.find((item) => item.slot === slot);
    if (!item) return null;
    return (
      <MenuItemTooltip item={item}>
        <div className="h-full w-full">
          <MenuItemDisplay item={item} />
        </div>
      </MenuItemTooltip>
    );
  }
  const renderSlot = (slot: number) => {
    const item = getItemAtSlot(slot);
    const isSelected = Boolean(item && item.id === selectedItemId);
    const isInSelection = selectedSlots.has(slot);

    return (
      <ContextMenu key={slot}>
        <ContextMenuTrigger>
          <DraggableSlot
            slot={slot}
            item={item}
            isSelected={isSelected}
            isInSelection={isInSelection}
            className={cn(
              "border-0",
              backgroundPreview ? "bg-transparent" : DEFAULT_SLOT_STYLE
            )}
            onSelect={(e?: React.MouseEvent) => {
              // 阻止事件冒泡，避免触发画布的取消选中逻辑
              e?.stopPropagation();
              if (!item) {
                onSelectItem(null);
                clearSelection();
                return;
              }

              if (e && (e.ctrlKey || e.metaKey)) {
                // Ctrl+点击：添加或移除槽位
                // 如果当前有单独选中的物品，先将其槽位添加到选区
                if (selectedItemId && !selectedSlots.size) {
                  const currentItem = menu.items.find(
                    (i) => i.id === selectedItemId
                  );
                  if (currentItem) {
                    updateSelectedSlots(new Set([currentItem.slot, slot]));
                    onSelectItem(null);
                    return;
                  }
                }
                toggleSlot(slot);
                // 如果添加到选区，清除单独选中的物品
                onSelectItem(null);
                return;
              }
              onSelectItem(item.id);
              clearSelection();
            }}
          />
        </ContextMenuTrigger>

        {/* 右键菜单 */}
        <ContextMenuContent className="w-48">
          {item ? (
            <>
              <ContextMenuItem
                onClick={() => item && onItemCopy?.(item)}
                disabled={!onItemCopy}
              >
                <Copy className="mr-2 h-4 w-4" />
                <span>复制</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  Ctrl+C
                </span>
              </ContextMenuItem>
              <ContextMenuItem
                onClick={() => onItemPaste?.(slot)}
                disabled={!clipboard || !onItemPaste}
              >
                <Clipboard className="mr-2 h-4 w-4" />
                <span>粘贴到此</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  Ctrl+V
                </span>
              </ContextMenuItem>
              <ContextMenuItem
                onClick={() => item && onItemClone?.(item, slot)}
                disabled={!onItemClone}
              >
                <Files className="mr-2 h-4 w-4" />
                <span>克隆到...</span>
              </ContextMenuItem>
              {onAddItemAsset && (
                <ContextMenuItem onSelect={() => onAddItemAsset(item)}>
                  <BookmarkPlus className="mr-2 h-4 w-4" />
                  <span>添加到资产库</span>
                </ContextMenuItem>
              )}
              <ContextMenuSeparator />
              <ContextMenuItem
                onClick={() => item && onItemDelete?.(item.id)}
                disabled={!onItemDelete}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                <span>删除</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  Del
                </span>
              </ContextMenuItem>
            </>
          ) : (
            <>
              <ContextMenuItem
                onClick={() => onItemPaste?.(slot)}
                disabled={!clipboard || !onItemPaste}
              >
                <Clipboard className="mr-2 h-4 w-4" />
                <span>粘贴</span>
                <span className="text-muted-foreground ml-auto text-xs">
                  Ctrl+V
                </span>
              </ContextMenuItem>
            </>
          )}
        </ContextMenuContent>
      </ContextMenu>
    );
  };

  // 检查是否可以调整尺寸（仅 CHEST 类型支持）
  const zoomOutDisabled = zoomLimits.min;
  const zoomInDisabled = zoomLimits.max;

  const createPage = (copyCurrent: boolean) => {
    const newPageIndex = pages;
    const newItems = copyCurrent
      ? menu.items
          .filter(
            (item) =>
              item.page === currentPage || (!item.page && currentPage === 0)
          )
          .map((item) => ({
            ...item,
            id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`,
            page: newPageIndex,
          }))
      : [];
    onMenuUpdate?.({ pages: pages + 1, items: [...menu.items, ...newItems] });
    setCreatePageOpen(false);
    setTimeout(() => setCurrentPage(newPageIndex), 100);
  };

  const pageItems = useMemo(
    () => menu.items.filter((item) => (item.page ?? 0) === currentPage),
    [menu.items, currentPage]
  );

  return (
    <DndMenuProvider
      menuItems={pageItems}
      selectedSlots={selectedSlots}
      cols={cols}
      rows={rows}
      onItemMove={onItemMove}
      onBatchMove={handleBatchDragMove}
      onAssetDrop={onAssetDrop}
    >
      {ConfirmDialog}
      {propertiesPanel}
      <div className="bg-accent relative flex min-w-0 flex-1 flex-col">
        {/* Canvas 工具栏 */}
        <CanvasToolbar
          onOpenMenuSettings={onOpenMenuSettings}
          menuSettingsOpen={menuSettingsOpen}
          libraryOpen={libraryOpen}
          onToggleLibrary={onToggleLibrary}
          fullscreen={fullscreen}
          onToggleFullscreen={onToggleFullscreen}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showGrid={showGrid}
          onToggleGrid={() => setShowGrid(!showGrid)}
          showPlayerInventory={showPlayerInventory}
          onTogglePlayerInventory={() =>
            setShowPlayerInventory(!showPlayerInventory)
          }
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          zoomInDisabled={zoomInDisabled}
          zoomOutDisabled={zoomOutDisabled}
          menuId={menu.id}
        />

        {/* 画布区域 */}
        {viewMode === "code" ? (
          <div className="flex-1 overflow-hidden">
            <CodeEditor menu={menu} />
          </div>
        ) : (
          <div
            className={cn(
              "relative flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden p-3 select-none",
              isPanning ? "cursor-grabbing" : "cursor-grab"
            )}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseEnter={handleCanvasMouseEnter}
            onMouseLeave={handleCanvasMouseLeave}
            ref={canvasRef}
            style={{
              ...(showGrid && {
                backgroundImage:
                  "linear-gradient(rgba(0,0,0,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.05) 1px, transparent 1px)",
                backgroundSize: "20px 20px",
                backgroundPosition: "center center",
              }),
            }}
          >
            <div
              className="pointer-events-none relative z-10 w-[528px] shrink-0 space-y-4"
              ref={canvasContentRef}
            >
              {/* 编辑器页面导航 */}
              <div className="flex h-7 items-center justify-end px-1">
                {/* 多页切换 */}
                <div className="pointer-events-auto flex items-center gap-1">
                  {pages > 1 && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          const newPage = Math.max(0, currentPage - 1);
                          setCurrentPage(newPage);
                        }}
                        disabled={currentPage === 0}
                        title="上一页"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <span className="text-muted-foreground px-2 text-xs">
                        第 {currentPage + 1} / {pages} 页
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={(e) => {
                          e.stopPropagation();
                          const newPage = Math.min(pages - 1, currentPage + 1);
                          setCurrentPage(newPage);
                        }}
                        disabled={currentPage >= pages - 1}
                        title="下一页"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                  {/* 新建页按钮 */}
                  {pages < 10 && onMenuUpdate && (
                    <Popover
                      open={createPageOpen}
                      onOpenChange={setCreatePageOpen}
                    >
                      <PopoverTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="hover:bg-primary/10 h-7 w-7"
                          title="创建新页面"
                        >
                          <FilePlus className="h-4 w-4" />
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent align="end" className="w-56 p-2">
                        <div className="space-y-1">
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm"
                            onClick={() => createPage(true)}
                          >
                            基于当前页面创建
                          </Button>
                          <Button
                            variant="ghost"
                            className="w-full justify-start text-sm"
                            onClick={() => createPage(false)}
                          >
                            创建空白页
                          </Button>
                          <Button
                            variant="outline"
                            className="w-full text-sm"
                            onClick={() => setCreatePageOpen(false)}
                          >
                            取消
                          </Button>
                        </div>
                      </PopoverContent>
                    </Popover>
                  )}
                  {/* 删除页按钮 */}
                  {pages > 1 && onMenuUpdate && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive h-7 w-7"
                      onClick={async (e) => {
                        e.stopPropagation();

                        // 统计当前页的物品数量
                        const currentPageItems = menu.items.filter(
                          (item) =>
                            item.page === currentPage ||
                            (!item.page && currentPage === 0)
                        );

                        const shouldDelete = await confirm({
                          title: "删除当前页",
                          description: `删除第 ${currentPage + 1} 页会移除其中的 ${currentPageItems.length} 个物品，确定要继续吗？`,
                        });

                        if (!shouldDelete) return;

                        // 删除当前页的所有物品
                        const remainingItems = menu.items.filter(
                          (item) =>
                            item.page !== currentPage &&
                            !(item.page === undefined && currentPage === 0)
                        );

                        // 调整后续页面的页码
                        const updatedItems = remainingItems.map((item) => {
                          if (
                            item.page !== undefined &&
                            item.page > currentPage
                          ) {
                            return { ...item, page: item.page - 1 };
                          }
                          return item;
                        });

                        // 更新菜单：减少页数并更新物品列表
                        onMenuUpdate({
                          pages: pages - 1,
                          items: updatedItems,
                        });

                        // 切换到前一页（如果删除的是第一页则保持在第一页）
                        const targetPage = Math.max(0, currentPage - 1);
                        setTimeout(() => setCurrentPage(targetPage), 100);
                      }}
                      title="删除当前页"
                    >
                      <FileX className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Inventory 容器 */}
              <div className="[container-type:inline-size] pointer-events-auto relative isolate w-[528px] space-y-0">
                <BackgroundPreview background={resolvedBackground} />
                <div
                  ref={containerRef}
                  className={cn(
                    "relative box-border overflow-hidden border-[3px] transition-all",
                    backgroundPreview
                      ? "border-transparent"
                      : "border-black bg-[#c6c6c6] shadow-[inset_3px_3px_0_#fff,inset_-3px_-3px_0_#555]",
                    "rounded-sm transition-all duration-200"
                  )}
                  style={{
                    width: "528px",
                  }}
                >
                  <div
                    className={cn(
                      "box-border flex items-center overflow-hidden px-[21px] text-[15px] leading-6 text-[#404040]",
                      menu.type === "HOPPER"
                        ? "h-[54px]"
                        : menu.type === "CHEST"
                          ? "h-[48px]"
                          : "h-[45px]"
                    )}
                    style={{
                      textShadow: backgroundPreview ? undefined : "none",
                    }}
                  >
                    <span className="truncate">
                      {hasMinecraftColors(menuTitles[previewTitleIndex] ?? "")
                        ? parseMinecraftText(
                            menuTitles[previewTitleIndex] ?? ""
                          )
                        : menuTitles[previewTitleIndex]}
                    </span>
                  </div>
                  {/* 渲染当前的槽位 */}
                  <div
                    className="mx-auto grid w-fit"
                    style={{
                      gridTemplateColumns: `repeat(${cols}, 54px)`,
                      gridTemplateRows: `repeat(${rows}, 54px)`,
                    }}
                  >
                    {Array.from({ length: slots }, (_, i) => renderSlot(i))}
                  </div>

                  <div
                    className={cn(
                      "flex h-[39px] items-center justify-between px-[21px] text-[15px] leading-6",
                      backgroundPreview ? "text-foreground" : "text-[#404040]"
                    )}
                  >
                    <span>物品栏</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      className="size-7"
                      aria-expanded={showPlayerInventory}
                      aria-label={
                        showPlayerInventory
                          ? "收起玩家物品栏"
                          : "展开玩家物品栏"
                      }
                      title={
                        showPlayerInventory
                          ? "收起玩家物品栏"
                          : "展开玩家物品栏"
                      }
                      onClick={() =>
                        setShowPlayerInventory((visible) => !visible)
                      }
                    >
                      {showPlayerInventory ? <ChevronUp /> : <ChevronDown />}
                    </Button>
                  </div>

                  {/* 玩家物品栏 */}
                  {showPlayerInventory && (
                    <div className="pb-[18px]">
                      {/* 主物品栏 (3行9列) */}
                      <div
                        className="mx-auto grid w-fit"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(9, 54px)",
                          gridTemplateRows: "repeat(3, 54px)",
                          justifyContent: "center",
                        }}
                      >
                        {Array.from({ length: 27 }, (_, i) => (
                          <div
                            key={`player-${i}`}
                            className={cn(
                              "relative aspect-square",
                              !backgroundPreview && DEFAULT_SLOT_STYLE
                            )}
                          >
                            <span className="pointer-events-none absolute top-1 left-1 z-1 font-mono text-[10px] leading-none font-medium text-[#292929] [text-shadow:0_0_2px_#ffffffb3]">
                              {i}
                            </span>
                            {renderInventoryItem(i)}
                          </div>
                        ))}
                      </div>

                      {/* 快捷栏 (1行9列) */}
                      <div
                        className="mx-auto mt-[12px] grid w-fit"
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(9, 54px)",
                          gridTemplateRows: "54px",
                          justifyContent: "center",
                        }}
                      >
                        {Array.from({ length: 9 }, (_, i) => (
                          <div
                            key={`hotbar-${i}`}
                            className={cn(
                              "relative aspect-square",
                              !backgroundPreview && DEFAULT_SLOT_STYLE
                            )}
                          >
                            <span className="pointer-events-none absolute top-1 left-1 z-1 font-mono text-[10px] leading-none font-medium text-[#292929] [text-shadow:0_0_2px_#ffffffb3]">
                              {i}
                            </span>
                            {renderInventoryItem(27 + i)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* 批量操作工具栏 */}
            {viewMode === "visual" && (
              <SelectionToolbar
                selectedCount={selectedSlots.size}
                onCopy={handleBatchCopy}
                onCut={handleBatchCut}
                onDelete={handleBatchDelete}
                onMove={handleBatchMove}
                onClear={clearSelection}
              />
            )}
          </div>
        )}
      </div>
      {children}
    </DndMenuProvider>
  );
}
