"use client";

import { useParams, useRouter } from "next/navigation";
import { SidebarInset } from "@/components/ui/sidebar";
import { useMenuStore } from "@/store/menu-store";
import { useEditorStore } from "@/store/editor-store";
import { useCallback, useEffect, useRef, useState } from "react";
import type { MenuItem, MenuConfig } from "@/types";
import { EditorToolbar } from "@/components/menu-editor/editor-toolbar";
import { MenuCanvas } from "@/components/menu-editor/menu-canvas";
import { EditorSidePanel } from "@/components/menu-editor/editor-side-panel";
import { AddItemAssetDialog } from "@/components/menu-editor/add-item-asset-dialog";
import { PropertiesPanel } from "@/components/menu-editor/properties-panel";
import { MaterialLibrary } from "@/components/menu-editor/plugins/material-library";
import { exportMenuToYAML, downloadYAML } from "@/lib/yaml-exporter";
import { importMenuFromFile, validateYAML } from "@/lib/yaml-importer";
import { navigateToMenu } from "@/lib/config";
import { getMenuDimensions } from "@/lib/menu-geometry";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/hooks/use-confirm";
import { usePrompt } from "@/hooks/use-prompt";
import { toast } from "sonner";

export default function MenuEditorClient() {
  const params = useParams();
  const router = useRouter();
  const menus = useMenuStore((state) => state.menus);
  const setSelectedMenuId = useMenuStore((state) => state.setSelectedMenuId);
  const addToRecent = useMenuStore((state) => state.addToRecent);
  const updateMenu = useMenuStore((state) => state.updateMenu);
  const addMenuItem = useMenuStore((state) => state.addMenuItem);
  const updateMenuItem = useMenuStore((state) => state.updateMenuItem);
  const deleteMenuItem = useMenuStore((state) => state.deleteMenuItem);

  // Hooks for modal dialogs
  const { confirm, ConfirmDialog } = useConfirm();
  const { prompt, PromptDialog } = usePrompt();

  // 获取菜单 ID：优先使用 sessionStorage 中的目标 ID（用于 GitHub Pages 路由恢复）
  const [menuId, setMenuId] = useState<string>("");
  const history = useMenuStore((state) => state.menuHistory[menuId]);
  const [fullscreen, setFullscreen] = useState(false);
  const ownsFullscreen = useRef(false);

  const toggleFullscreen = async () => {
    if (fullscreen) {
      if (ownsFullscreen.current && document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {
          toast.error("退出全屏失败");
          return;
        }
      }
      setFullscreen(false);
      return;
    }

    setFullscreen(true);
    if (document.fullscreenElement || !document.fullscreenEnabled) return;
    try {
      await document.documentElement.requestFullscreen();
      ownsFullscreen.current = true;
    } catch {
      // Keep the editor expanded when native fullscreen is unavailable.
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (ownsFullscreen.current && !document.fullscreenElement) {
        ownsFullscreen.current = false;
        setFullscreen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.fullscreenElement
      ) {
        setFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    window.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      window.removeEventListener("keydown", handleEscape);
      if (ownsFullscreen.current && document.fullscreenElement) {
        ownsFullscreen.current = false;
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);
  const [itemToSave, setItemToSave] = useState<MenuItem | null>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const targetMenuId = sessionStorage.getItem("targetMenuId");
      if (targetMenuId) sessionStorage.removeItem("targetMenuId");
      setMenuId(targetMenuId ?? (params.id as string));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [params.id]);

  // 在生产环境中，监听 storage 事件以支持同页面切换菜单
  useEffect(() => {
    const handleStorageChange = () => {
      const targetMenuId = sessionStorage.getItem("targetMenuId");
      if (targetMenuId) {
        sessionStorage.removeItem("targetMenuId");
        setMenuId(targetMenuId);
      }
    };

    // 监听自定义事件（同页面内的 sessionStorage 变化）
    window.addEventListener("menuChange", handleStorageChange);

    return () => {
      window.removeEventListener("menuChange", handleStorageChange);
    };
  }, []);

  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [propertiesPanel, setPropertiesPanel] = useState<{
    view: "menu" | "item";
    open: boolean;
  }>({ view: "menu", open: true });
  const [libraryOpen, setLibraryOpen] = useState(true);

  const selectItem = useCallback((itemId: string | null) => {
    setSelectedItemId(itemId);
    setPropertiesPanel((panel) => {
      if (itemId) return { view: "item", open: true };
      return panel.view === "item" ? { ...panel, view: "menu" } : panel;
    });
  }, []);

  const [clipboard, setClipboard] = useState<MenuItem | null>(null);

  // 查找当前菜单
  const currentMenu = menus.find((m) => m.id === menuId);
  const selectedItem = currentMenu?.items.find(
    (item) => item.id === selectedItemId
  );
  const showsItemProperties =
    propertiesPanel.view === "item" && Boolean(selectedItem);
  const menuSettingsOpen = propertiesPanel.open && !showsItemProperties;

  // 更新选中状态并添加到最近打开
  useEffect(() => {
    if (currentMenu) {
      setSelectedMenuId(menuId);
      addToRecent(menuId);
    }
  }, [menuId, currentMenu, setSelectedMenuId, addToRecent]);

  // 如果菜单不存在且不是 default 占位路由，重定向到首页
  useEffect(() => {
    // menuId 为空或是 default 占位符时，不检查
    if (!menuId || menuId === "default") return;

    // 有 menuId，但找不到对应菜单，且已有其他菜单存在，说明菜单确实不存在
    if (!currentMenu && menus.length > 0) {
      router.push("/");
    }
  }, [currentMenu, menus.length, router, menuId]);

  // 处理保存
  const handleSave = () => {
    // 实际上 zustand 已经自动持久化了
    toast.success("保存成功！数据已自动同步到本地存储。");
  };

  // 处理导出
  const handleExport = () => {
    if (!currentMenu) return;

    try {
      const yaml = exportMenuToYAML(currentMenu);
      const filename = currentMenu.name.replace(/[^\w\s\u4e00-\u9fa5]/g, "_");
      downloadYAML(filename, yaml);
      toast.success("导出成功！");
    } catch (error) {
      console.error("导出失败:", error);
      toast.error(
        `导出失败: ${error instanceof Error ? error.message : "未知错误"}`
      );
    }
  };

  // 处理导入
  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".yml,.yaml";

    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        // 先读取文件内容验证
        const reader = new FileReader();
        reader.onload = async (event) => {
          const content = event.target?.result as string;

          // 验证 YAML
          const validation = validateYAML(content);
          if (!validation.valid) {
            toast.error(`YAML 格式错误: ${validation.error}`);
            return;
          }

          if (validation.warnings && validation.warnings.length > 0) {
            const proceed = await confirm({
              title: "检测到警告",
              description: `检测到以下警告:\n${validation.warnings.join(
                "\n"
              )}\n\n是否继续导入？`,
            });
            if (!proceed) return;
          }

          // 导入菜单
          const importedMenu = await importMenuFromFile(file);

          // 询问是否覆盖当前菜单或创建新菜单
          const shouldReplace = await confirm({
            title: "导入方式",
            description: `是否用导入的配置替换当前菜单 "${currentMenu?.name}"?\n\n点击"确认"替换当前菜单\n点击"取消"创建新菜单`,
          });

          if (shouldReplace && currentMenu) {
            // 替换当前菜单
            updateMenu(menuId, {
              title: importedMenu.title,
              titleUpdate: importedMenu.titleUpdate,
              background: importedMenu.background,
              playerInventory: importedMenu.playerInventory,
              options: importedMenu.options,
              pages: importedMenu.pages,
              size: importedMenu.size,
              type: importedMenu.type,
              items: importedMenu.items,
            });
            toast.success("导入成功！已替换当前菜单。");
          } else {
            // 创建新菜单
            const createMenu = useMenuStore.getState().createMenu;
            const newMenuId = createMenu(currentMenu?.groupId);
            updateMenu(newMenuId, {
              name: importedMenu.name,
              title: importedMenu.title,
              titleUpdate: importedMenu.titleUpdate,
              background: importedMenu.background,
              playerInventory: importedMenu.playerInventory,
              options: importedMenu.options,
              pages: importedMenu.pages,
              size: importedMenu.size,
              type: importedMenu.type,
              items: importedMenu.items,
            });
            router.push(navigateToMenu(newMenuId));
            toast.success("导入成功！已创建新菜单。");
          }
        };

        reader.readAsText(file, "utf-8");
      } catch (error) {
        console.error("导入失败:", error);
        toast.error(
          `导入失败: ${error instanceof Error ? error.message : "未知错误"}`
        );
      }
    };

    input.click();
  };

  // 获取当前页码
  const currentPage = useEditorStore((state) => state.currentPage);
  const setCurrentPage = useEditorStore((state) => state.setCurrentPage);
  const [historyRevision, setHistoryRevision] = useState(0);
  const changeHistory = useCallback(
    (direction: "undo" | "redo") => {
      const state = useMenuStore.getState();
      const history = state.menuHistory[menuId];
      if (
        !(direction === "undo" ? history?.past.length : history?.future.length)
      ) {
        return;
      }
      if (direction === "undo") state.undoMenu(menuId);
      else state.redoMenu(menuId);
      selectItem(null);
      setHistoryRevision((revision) => revision + 1);
    },
    [menuId, selectItem]
  );

  useEffect(() => {
    const handleHistoryShortcut = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        !(event.ctrlKey || event.metaKey)
      )
        return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest(
            "input, textarea, select, [role='dialog'], [role='alertdialog']"
          ))
      )
        return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      changeHistory(key === "y" || event.shiftKey ? "redo" : "undo");
    };
    window.addEventListener("keydown", handleHistoryShortcut);
    return () => window.removeEventListener("keydown", handleHistoryShortcut);
  }, [changeHistory]);

  // 切换菜单时重置页码
  useEffect(() => {
    setCurrentPage(0);
  }, [menuId, setCurrentPage]);

  const handleAssetDrop = (template: Partial<MenuItem>, slot: number) => {
    void placeItem(template, slot, true);
  };

  // 处理菜单更新
  const handleMenuUpdate = (updates: Partial<MenuConfig>) => {
    updateMenu(menuId, updates);
  };

  // 处理物品更新
  const handleItemUpdate = (itemId: string, updates: Partial<MenuItem>) => {
    updateMenuItem(menuId, itemId, updates);
  };

  // 处理物品删除
  const handleItemDelete = (itemId: string) => {
    deleteMenuItem(menuId, itemId);
    selectItem(null);
  };

  // 处理物品移动
  const handleItemMove = (itemId: string, newSlot: number) => {
    if (!currentMenu) return;
    const source = currentMenu.items.find((item) => item.id === itemId);
    if (!source || source.slot === newSlot) return;
    const target = currentMenu.items.find(
      (item) => item.slot === newSlot && (item.page ?? 0) === (source.page ?? 0)
    );
    updateMenu(menuId, {
      items: currentMenu.items.map((item) => {
        if (item.id === itemId) return { ...item, slot: newSlot };
        if (item === target) return { ...item, slot: source.slot };
        return item;
      }),
    });
  };

  const handleBatchDragMove = (slotMap: Map<number, number>) => {
    if (!currentMenu) return;
    const items = currentMenu.items.map((item) => {
      if ((item.page ?? 0) !== currentPage) return item;
      const slot = slotMap.get(item.slot);
      return slot === undefined || slot === item.slot
        ? item
        : { ...item, slot };
    });
    if (items.some((item, index) => item !== currentMenu.items[index])) {
      updateMenu(menuId, { items });
    }
  };

  // 处理复制物品
  const handleCopyItem = (item: MenuItem) => {
    setClipboard({ ...item });
  };

  // 处理粘贴物品
  const handlePasteItem = async (slot: number) => {
    if (clipboard) await placeItem(clipboard, slot);
  };

  async function placeItem(
    template: Partial<MenuItem>,
    slot: number,
    select = false
  ) {
    if (!currentMenu) return;

    // 检查目标槽位是否已有物品
    const existingItem = currentMenu.items.find(
      (item) => item.slot === slot && (item.page ?? 0) === currentPage
    );
    if (existingItem) {
      const shouldReplace = await confirm({
        description: "目标槽位已有物品, 是否替换？",
        variant: "destructive",
      });
      if (!shouldReplace) return;
    }

    const newItem: MenuItem = {
      ...structuredClone(template),
      material: template.material ?? "STONE",
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      slot,
      page: currentPage,
    };

    const latestMenu = useMenuStore
      .getState()
      .menus.find((menu) => menu.id === menuId);
    if (!latestMenu) return;
    if (
      slot < 0 ||
      slot >= getMenuDimensions(latestMenu.type, latestMenu.size).slots ||
      currentPage >= (latestMenu.pages ?? 1)
    )
      return;
    const latestItem = latestMenu.items.find(
      (item) => item.slot === slot && (item.page ?? 0) === currentPage
    );
    if (latestItem?.id !== existingItem?.id) return;
    updateMenu(menuId, {
      items: [
        ...latestMenu.items.filter((item) => item !== latestItem),
        newItem,
      ],
    });
    if (select) selectItem(newItem.id);
  }

  // 处理克隆物品
  const handleCloneItem = async (item: MenuItem, sourceSlot: number) => {
    if (!currentMenu) return;

    const targetSlotStr = await prompt({
      title: "克隆物品",
      description: "请输入目标槽位号 (0-" + (currentMenu.size - 1) + ")",
      defaultValue: String(sourceSlot + 1),
      placeholder: "输入槽位号",
    });

    if (!targetSlotStr) return;

    const targetSlot = parseInt(targetSlotStr);
    if (isNaN(targetSlot) || targetSlot < 0 || targetSlot >= currentMenu.size) {
      await confirm({
        title: "错误",
        description: "无效的槽位号",
        confirmText: "知道了",
        cancelText: "",
      });
      return;
    }

    // 检查目标槽位是否已有物品
    const existingItem = currentMenu.items.find((i) => i.slot === targetSlot);
    if (existingItem) {
      await confirm({
        title: "提示",
        description: "目标槽位已有物品",
        confirmText: "知道了",
        cancelText: "",
      });
      return;
    }

    // 克隆物品到目标槽位
    const clonedItem: MenuItem = {
      ...item,
      id: `item-${Date.now()}`,
      slot: targetSlot,
    };

    addMenuItem(menuId, clonedItem);
  };

  // 批量删除
  const handleBatchDelete = async (itemIds: string[]) => {
    if (!currentMenu) return;

    const shouldDelete = await confirm({
      title: "批量删除",
      description: `确定要删除选中的 ${itemIds.length} 个物品吗？`,
      variant: "destructive",
      confirmText: "删除",
    });
    if (!shouldDelete) return;

    const latestMenu = useMenuStore
      .getState()
      .menus.find((menu) => menu.id === menuId);
    if (!latestMenu) return;
    const items = latestMenu.items.filter((item) => !itemIds.includes(item.id));
    if (items.length === latestMenu.items.length) return;
    updateMenu(menuId, { items });
    selectItem(null);
  };

  // 批量移动
  const handleBatchMove = (
    slots: number[],
    direction: "up" | "down" | "left" | "right"
  ) => {
    if (!currentMenu) return;

    const { columns: cols, rows } = getMenuDimensions(
      currentMenu.type,
      currentMenu.size
    );

    // 计算每个槽位的新位置
    const movements = slots.map((slot) => {
      let newSlot = slot;
      const currentRow = Math.floor(slot / cols);
      const currentCol = slot % cols;

      switch (direction) {
        case "up":
          if (currentRow > 0) newSlot = slot - cols;
          break;
        case "down":
          if (currentRow < rows - 1) newSlot = slot + cols;
          break;
        case "left":
          if (currentCol > 0) newSlot = slot - 1;
          break;
        case "right":
          if (currentCol < cols - 1) newSlot = slot + 1;
          break;
      }

      return { oldSlot: slot, newSlot };
    });

    // 检查是否有冲突
    const targetSlots = new Set(movements.map((m) => m.newSlot));
    const hasConflict =
      targetSlots.size !== movements.length ||
      currentMenu.items.some(
        (item) =>
          (item.page ?? 0) === currentPage &&
          targetSlots.has(item.slot) &&
          !slots.includes(item.slot)
      );

    if (hasConflict) {
      toast.error("目标位置有物品，无法移动");
      return false;
    }

    // 执行移动
    handleBatchDragMove(
      new Map(movements.map(({ oldSlot, newSlot }) => [oldSlot, newSlot]))
    );
    return true;
  };

  // 等待 menuId 加载
  if (!menuId) {
    return (
      <SidebarInset>
        <div className="flex h-screen items-center justify-center">
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </SidebarInset>
    );
  }

  if (!currentMenu) {
    return (
      <SidebarInset>
        <div className="flex h-screen items-center justify-center">
          <p className="text-muted-foreground">加载中...</p>
        </div>
      </SidebarInset>
    );
  }

  return (
    <SidebarInset>
      {/* 编辑器主体 */}
      <div
        className={cn(
          "flex h-screen flex-col",
          fullscreen && "bg-background fixed inset-0 z-40 h-dvh"
        )}
      >
        {/* 工具栏 */}
        <EditorToolbar
          menuName={currentMenu.name}
          onSave={handleSave}
          onExport={handleExport}
          onImport={handleImport}
          onUndo={() => changeHistory("undo")}
          onRedo={() => changeHistory("redo")}
          canUndo={Boolean(history?.past.length)}
          canRedo={Boolean(history?.future.length)}
        />

        {/* 编辑器内容区 */}
        <div className="z-0 flex flex-1 overflow-hidden">
          {/* 左侧：菜单画布 */}
          <MenuCanvas
            menu={currentMenu}
            selectedItemId={selectedItemId}
            onSelectItem={selectItem}
            onOpenMenuSettings={() =>
              setPropertiesPanel({ view: "menu", open: !menuSettingsOpen })
            }
            menuSettingsOpen={menuSettingsOpen}
            libraryOpen={libraryOpen}
            onToggleLibrary={() => setLibraryOpen((open) => !open)}
            propertiesPanel={
              <EditorSidePanel
                edge="right"
                label="调整属性面板宽度"
                open={propertiesPanel.open}
              >
                <PropertiesPanel
                  menu={currentMenu}
                  selectedItem={
                    showsItemProperties ? (selectedItem ?? null) : null
                  }
                  onMenuUpdate={handleMenuUpdate}
                  onItemUpdate={handleItemUpdate}
                  onItemDelete={handleItemDelete}
                  onClose={() =>
                    setPropertiesPanel((panel) => ({ ...panel, open: false }))
                  }
                />
              </EditorSidePanel>
            }
            onItemMove={handleItemMove}
            onItemCopy={handleCopyItem}
            onItemPaste={handlePasteItem}
            onAssetDrop={handleAssetDrop}
            onItemDelete={handleItemDelete}
            onItemClone={handleCloneItem}
            onAddItemAsset={setItemToSave}
            onBatchDelete={handleBatchDelete}
            onBatchMove={handleBatchMove}
            onBatchDragMove={handleBatchDragMove}
            fullscreen={fullscreen}
            onToggleFullscreen={toggleFullscreen}
            historyRevision={historyRevision}
            onMenuUpdate={handleMenuUpdate}
            clipboard={clipboard}
          >
            <EditorSidePanel
              edge="left"
              label="调整素材库宽度"
              open={libraryOpen}
            >
              <MaterialLibrary />
            </EditorSidePanel>
          </MenuCanvas>
        </div>
      </div>

      {/* Modal Dialogs */}
      {ConfirmDialog}
      {PromptDialog}
      {itemToSave && (
        <AddItemAssetDialog
          item={itemToSave}
          onClose={() => setItemToSave(null)}
        />
      )}
    </SidebarInset>
  );
}
