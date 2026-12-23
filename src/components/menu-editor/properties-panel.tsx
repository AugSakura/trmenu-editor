"use client";

import { useState, useRef, useEffect } from "react";
import type {
  MenuConfig,
  MenuItem,
  MenuSize,
  MenuType,
  MenuAction,
} from "@/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Trash2, Pencil, Plus, ChevronLeft, Play, Pause } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ActionEditor } from "./action-editor";
import { ColorPicker } from "./color-picker";
import { MaterialPicker } from "./material-picker";
import {
  backgroundFromMaterial,
  resolveBackgroundMaterial,
} from "@/lib/custom-materials";
import { useCustomMaterialStore } from "@/store/custom-material-store";
import { getDefaultMenuSize } from "@/lib/menu-geometry";
import { cn } from "@/lib/utils";
import { useConfirm } from "@/hooks/use-confirm";
import { parseMinecraftText, hasMinecraftColors } from "@/lib/minecraft-colors";

interface PropertiesPanelProps {
  menu: MenuConfig;
  selectedItem: MenuItem | null;
  onMenuUpdate: (updates: Partial<MenuConfig>) => void;
  onItemUpdate: (itemId: string, updates: Partial<MenuItem>) => void;
  onItemDelete: (itemId: string) => void;
  onClose: () => void;
}

export function PropertiesPanel({
  menu,
  selectedItem,
  onMenuUpdate,
  onItemUpdate,
  onItemDelete,
  onClose,
}: PropertiesPanelProps) {
  const title = selectedItem ? `物品属性 #${selectedItem.slot}` : "菜单设置";

  return (
    <aside
      aria-label={title}
      className="bg-background z-20 flex h-full w-[min(320px,28vw)] shrink-0 flex-col border-r"
    >
      <header className="flex h-10 shrink-0 items-center justify-between border-b px-3">
        <h2 className="text-sm font-medium">{title}</h2>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="收起属性面板"
        >
          <ChevronLeft />
        </Button>
      </header>
      <div className="flex-1 overflow-y-auto p-3">
        {selectedItem ? (
          <ItemProperties
            key={selectedItem.id}
            item={selectedItem}
            onUpdate={(updates) => onItemUpdate(selectedItem.id, updates)}
            onDelete={() => onItemDelete(selectedItem.id)}
          />
        ) : (
          <MenuProperties menu={menu} onUpdate={onMenuUpdate} />
        )}
      </div>
    </aside>
  );
}

function MenuProperties({
  menu,
  onUpdate,
}: {
  menu: MenuConfig;
  onUpdate: (updates: Partial<MenuConfig>) => void;
}) {
  const customMaterials = useCustomMaterialStore((state) => state.materials);
  const resolvedBackground = resolveBackgroundMaterial(
    menu.background,
    customMaterials
  );
  const [newTitleInput, setNewTitleInput] = useState("");
  const { confirm, ConfirmDialog } = useConfirm();
  const [currentTitleIndex, setCurrentTitleIndex] = useState(0);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(true);
  const titleInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const newTitleInputRef = useRef<HTMLInputElement>(null);
  const titles = Array.isArray(menu.title) ? menu.title : [menu.title];
  const isDynamic = Array.isArray(menu.title);

  const handleChestRowsChange = async (rows: number) => {
    const newSize = (rows * 9) as MenuSize;
    if (newSize < menu.size) {
      const hiddenItems = menu.items.filter((item) => item.slot >= newSize);
      if (hiddenItems.length > 0) {
        const confirmed = await confirm({
          title: "确认缩小菜单",
          description:
            "缩小菜单将删除 " + hiddenItems.length + " 个物品，确定要继续吗？",
          confirmText: "确认删除",
          cancelText: "取消",
          variant: "destructive",
        });
        if (!confirmed) return;
        onUpdate({
          size: newSize,
          items: menu.items.filter((item) => item.slot < newSize),
        });
        return;
      }
    }
    onUpdate({ size: newSize });
  };

  const handleAddTitle = () => {
    if (newTitleInput.trim()) {
      const currentTitles = Array.isArray(menu.title)
        ? menu.title
        : [menu.title];
      const newTitles = [...currentTitles, newTitleInput.trim()];
      onUpdate({
        title: newTitles,
        titleUpdate: menu.titleUpdate || 40, // 默认周期为 40 ticks
      });
      setNewTitleInput("");
    }
  };

  const handleRemoveTitle = (index: number) => {
    const currentTitles = Array.isArray(menu.title) ? menu.title : [menu.title];
    const newTitles = currentTitles.filter((_, i) => i !== index);

    onUpdate({ title: newTitles.length ? newTitles : [""] });
  };

  const handleUpdateTitle = (index: number, value: string) => {
    const currentTitles = Array.isArray(menu.title) ? menu.title : [menu.title];
    const newTitles = [...currentTitles];
    newTitles[index] = value;

    if (newTitles.length === 1 && !isDynamic) {
      // 如果只有一个标题，保存为字符串
      onUpdate({ title: newTitles[0] });
    } else {
      onUpdate({ title: newTitles });
    }
  };

  // 处理颜色代码插入到标题输入框
  const handleTitleColorSelect = (index: number, colorCode: string) => {
    const input = titleInputRefs.current[index];
    if (!input) return;

    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const currentValue = titles[index] || "";
    const newValue =
      currentValue.slice(0, start) + colorCode + currentValue.slice(end);

    handleUpdateTitle(index, newValue);

    // 恢复光标位置
    setTimeout(() => {
      input.focus();
      const newPos = start + colorCode.length;
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  // 处理颜色代码插入到新标题输入框
  const handleNewTitleColorSelect = (colorCode: string) => {
    const input = newTitleInputRef.current;
    if (!input) return;

    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const newValue =
      newTitleInput.slice(0, start) + colorCode + newTitleInput.slice(end);

    setNewTitleInput(newValue);

    // 恢复光标位置
    setTimeout(() => {
      input.focus();
      const newPos = start + colorCode.length;
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleToggleDynamic = () => {
    if (isDynamic) {
      // 切换到单标题模式
      onUpdate({
        title: titles[0] || "箱子菜单",
        titleUpdate: undefined,
      });
    } else {
      // 切换到多标题模式
      onUpdate({
        title: [titles[0]],
        titleUpdate: 40,
      });
    }
  };

  // 动态标题预览动画 - 模拟 MC 原版的直接切换效果
  useEffect(() => {
    if (!isDynamic || titles.length <= 1 || !isPreviewPlaying) {
      return;
    }

    const updatePeriod = menu.titleUpdate || 40;
    // 将 ticks 转换为毫秒（1 tick = 50ms）
    const intervalMs = updatePeriod * 50;

    const interval = setInterval(() => {
      setCurrentTitleIndex((prev) => {
        // 确保索引始终在有效范围内
        if (titles.length === 0) return 0;
        return (prev + 1) % titles.length;
      });
    }, intervalMs);

    return () => clearInterval(interval);
  }, [isDynamic, titles.length, menu.titleUpdate, isPreviewPlaying]);

  // 确保当前索引在有效范围内
  const safeCurrentIndex = Math.min(
    currentTitleIndex,
    Math.max(0, titles.length - 1)
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="order-4 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label className="text-sm">标题</Label>
          <div className="text-muted-foreground flex items-center gap-2 text-xs">
            <span className={!isDynamic ? "text-foreground font-medium" : ""}>
              单标题
            </span>
            <button
              type="button"
              role="switch"
              aria-label="标题展示模式"
              aria-checked={isDynamic}
              onClick={handleToggleDynamic}
              className="bg-muted focus-visible:ring-ring relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <span
                className={cn(
                  "bg-background pointer-events-none block size-5 rounded-full shadow-sm transition-transform",
                  isDynamic ? "translate-x-5" : "translate-x-0.5"
                )}
              />
            </button>
            <span className={isDynamic ? "text-foreground font-medium" : ""}>
              动态标题
            </span>
          </div>
        </div>

        {/* 动态标题预览 */}
        {isDynamic && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-muted-foreground text-xs">预览</Label>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
                onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                title={isPreviewPlaying ? "暂停预览" : "播放预览"}
              >
                {isPreviewPlaying ? (
                  <Pause className="h-3 w-3" />
                ) : (
                  <Play className="h-3 w-3" />
                )}
              </Button>
            </div>
            <div className="bg-muted/30 relative flex h-14 items-center justify-center overflow-hidden rounded-md border">
              {/* 直接切换，无动画效果，模拟 MC 原版 */}
              <div className="text-center">
                <div className="font-medium">
                  {titles[safeCurrentIndex] &&
                  hasMinecraftColors(titles[safeCurrentIndex])
                    ? parseMinecraftText(titles[safeCurrentIndex])
                    : titles[safeCurrentIndex] || "标题"}
                </div>
                <div className="mt-1 flex items-center justify-center gap-1">
                  {titles.map((_, index) => (
                    <div
                      key={index}
                      className={cn(
                        "h-1 w-1 rounded-full transition-all duration-300",
                        index === safeCurrentIndex
                          ? "bg-primary w-2"
                          : "bg-muted-foreground/30"
                      )}
                    />
                  ))}
                </div>
              </div>
              {/* 播放/暂停状态指示 */}
              {!isPreviewPlaying && (
                <div className="bg-background/50 absolute inset-0 flex items-center justify-center backdrop-blur-sm">
                  <Pause className="text-muted-foreground h-6 w-6" />
                </div>
              )}
            </div>
            <p className="text-muted-foreground text-center text-xs">
              {safeCurrentIndex + 1} / {titles.length} • 每{" "}
              {menu.titleUpdate || 40} ticks (
              {((menu.titleUpdate || 40) * 0.05).toFixed(2)}秒) 切换一次
            </p>
          </div>
        )}

        {/* 标题更新周期 */}
        {isDynamic && (
          <div className="space-y-2">
            <Label htmlFor="title-update" className="text-sm">
              更新周期 (ticks)
            </Label>
            <Input
              id="title-update"
              type="number"
              min={1}
              value={menu.titleUpdate || 40}
              onChange={(e) =>
                onUpdate({ titleUpdate: Number(e.target.value) })
              }
              placeholder="40"
              className="text-sm"
            />
            <p className="text-muted-foreground text-xs">1 tick = 0.05 秒</p>
          </div>
        )}

        {/* 标题列表 */}
        <div className="space-y-2">
          {titles.map((title, index) => (
            <div key={index} className="space-y-2">
              <div className="flex gap-2">
                <Input
                  ref={(el) => {
                    titleInputRefs.current[index] = el;
                  }}
                  value={title}
                  onChange={(e) => handleUpdateTitle(index, e.target.value)}
                  placeholder={`标题 ${index + 1}`}
                  className="text-sm"
                />
                <ColorPicker
                  onColorSelect={(code) => handleTitleColorSelect(index, code)}
                />
                {isDynamic && titles.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    onClick={() => handleRemoveTitle(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
              {/* 颜色预览 */}
              {title && hasMinecraftColors(title) && (
                <div className="bg-muted/50 rounded-md border p-2 text-sm">
                  <div className="text-muted-foreground mb-1 text-xs">
                    预览：
                  </div>
                  <div className="font-medium">{parseMinecraftText(title)}</div>
                </div>
              )}
            </div>
          ))}

          {/* 添加新标题 */}
          {isDynamic && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  ref={newTitleInputRef}
                  value={newTitleInput}
                  onChange={(e) => setNewTitleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleAddTitle();
                    }
                  }}
                  placeholder="添加新标题"
                  className="text-sm"
                />
                <ColorPicker onColorSelect={handleNewTitleColorSelect} />
                <Button
                  size="icon"
                  variant="outline"
                  className="h-9 w-9 shrink-0"
                  onClick={handleAddTitle}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              {/* 新标题输入框预览 */}
              {newTitleInput && hasMinecraftColors(newTitleInput) && (
                <div className="bg-muted/50 rounded-md border p-2 text-sm">
                  <div className="text-muted-foreground mb-1 text-xs">
                    预览：
                  </div>
                  <div className="font-medium">
                    {parseMinecraftText(newTitleInput)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="order-1 space-y-2">
        <Label htmlFor="menu-type" className="text-sm">
          类型
        </Label>
        <Select
          value={menu.type}
          onValueChange={(value: string) => {
            const type = value as MenuType;
            const size =
              type === "CHEST"
                ? menu.type === "CHEST"
                  ? menu.size
                  : getDefaultMenuSize(type)
                : getDefaultMenuSize(type);
            onUpdate({ type, size });
          }}
        >
          <SelectTrigger id="menu-type" className="text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="CHEST" className="text-sm">
              箱子 (CHEST)
            </SelectItem>
            <SelectItem value="DISPENSER" className="text-sm">
              发射器 (DISPENSER)
            </SelectItem>
            <SelectItem value="DROPPER" className="text-sm">
              投掷器 (DROPPER)
            </SelectItem>
            <SelectItem value="HOPPER" className="text-sm">
              漏斗 (HOPPER)
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {menu.type === "CHEST" && (
        <div className="order-2 space-y-2">
          <Label htmlFor="menu-size" className="text-sm">
            行
          </Label>
          <Select
            value={String(Math.min(6, Math.max(1, Math.round(menu.size / 9))))}
            onValueChange={(value) => void handleChestRowsChange(Number(value))}
          >
            <SelectTrigger id="menu-size" className="text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[1, 2, 3, 4, 5, 6].map((rows) => (
                <SelectItem key={rows} value={String(rows)} className="text-sm">
                  {rows} 行 ({rows * 9} 格)
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="order-3 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium">菜单背景</span>
          {menu.background && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onUpdate({ background: undefined })}
            >
              清除
            </Button>
          )}
        </div>
        <MaterialPicker
          background
          previewUrl={resolvedBackground?.previewUrl}
          value={resolvedBackground?.titlePrefix ?? ""}
          onChange={(titlePrefix, entry) =>
            onUpdate({
              background: backgroundFromMaterial(titlePrefix, entry),
            })
          }
        />
      </div>

      <Separator className="order-5" />

      <div className="order-6 grid grid-cols-2 gap-4 text-sm">
        <div className="space-y-1">
          <div className="text-muted-foreground">已使用</div>
          <div className="text-2xl font-semibold">{menu.items.length}</div>
        </div>
        <div className="space-y-1">
          <div className="text-muted-foreground">空位</div>
          <div className="text-2xl font-semibold">
            {menu.size * (menu.pages || 1) - menu.items.length}
          </div>
        </div>
      </div>
      {ConfirmDialog}
    </div>
  );
}

// 物品属性编辑组件
function ItemProperties({
  item,
  onUpdate,
  onDelete,
}: {
  item: MenuItem;
  onUpdate: (updates: Partial<MenuItem>) => void;
  onDelete: () => void;
}) {
  const [loreInput, setLoreInput] = useState("");
  const [editingLoreIndex, setEditingLoreIndex] = useState<number | null>(null);
  const displayNameInputRef = useRef<HTMLInputElement>(null);
  const loreInputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (editingLoreIndex !== null) {
      loreInputRef.current?.focus();
      loreInputRef.current?.select();
    }
  }, [editingLoreIndex]);

  const handleAddLore = () => {
    if (!loreInput.trim()) return;
    if (editingLoreIndex !== null) {
      const currentLore = [...(item.lore ?? [])];
      currentLore[editingLoreIndex] = loreInput.trim();
      onUpdate({ lore: currentLore });
      setEditingLoreIndex(null);
      setLoreInput("");
    } else {
      const currentLore = item.lore || [];
      onUpdate({ lore: [...currentLore, loreInput.trim()] });
      setLoreInput("");
    }
  };

  // 处理颜色代码插入到显示名称
  const handleDisplayNameColorSelect = (colorCode: string) => {
    const input = displayNameInputRef.current;
    if (!input) return;

    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const currentValue = item.displayName || "";
    const newValue =
      currentValue.slice(0, start) + colorCode + currentValue.slice(end);

    onUpdate({ displayName: newValue });

    // 恢复光标位置
    setTimeout(() => {
      input.focus();
      const newPos = start + colorCode.length;
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  // 处理颜色代码插入到 Lore 输入框
  const handleLoreColorSelect = (colorCode: string) => {
    const input = loreInputRef.current;
    if (!input) return;

    const start = input.selectionStart || 0;
    const end = input.selectionEnd || 0;
    const newValue =
      loreInput.slice(0, start) + colorCode + loreInput.slice(end);

    setLoreInput(newValue);

    // 恢复光标位置
    setTimeout(() => {
      input.focus();
      const newPos = start + colorCode.length;
      input.setSelectionRange(newPos, newPos);
    }, 0);
  };

  const handleRemoveLore = (index: number) => {
    const currentLore = item.lore || [];
    onUpdate({ lore: currentLore.filter((_, i) => i !== index) });
  };

  const handleEditLore = (index: number) => {
    setEditingLoreIndex(index);
    setLoreInput(item.lore?.[index] ?? "");
    loreInputRef.current?.focus();
  };

  const handleSaveLore = () => {
    if (editingLoreIndex === null || !loreInput.trim()) return;
    const currentLore = [...(item.lore ?? [])];
    currentLore[editingLoreIndex] = loreInput.trim();
    onUpdate({ lore: currentLore });
    setEditingLoreIndex(null);
    setLoreInput("");
  };

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="text-sm">选择材质</div>
        <MaterialPicker
          value={item.material}
          previewUrl={item.materialPreviewUrl}
          onChange={(material, entry) =>
            onUpdate({ material, materialPreviewUrl: entry?.previewUrl })
          }
        />
      </div>

      {/* 显示名称 */}
      <div className="space-y-2">
        <Label htmlFor="item-display-name" className="text-sm">
          显示名称
        </Label>
        <div className="flex gap-2">
          <Input
            ref={displayNameInputRef}
            id="item-display-name"
            value={item.displayName || ""}
            onChange={(e) => onUpdate({ displayName: e.target.value })}
            placeholder="自定义名称"
            className="text-sm"
          />
          <ColorPicker onColorSelect={handleDisplayNameColorSelect} />
        </div>
        {/* 颜色预览 */}
        {item.displayName && hasMinecraftColors(item.displayName) && (
          <div className="bg-muted/50 mt-2 rounded-md border p-2 text-sm">
            <div className="text-muted-foreground mb-1 text-xs">预览：</div>
            <div className="font-medium">
              {parseMinecraftText(item.displayName)}
            </div>
          </div>
        )}
      </div>

      {/* 数量和槽位 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="item-amount" className="text-sm">
            数量
          </Label>
          <Input
            id="item-amount"
            type="number"
            min={1}
            max={64}
            value={item.amount || 1}
            onChange={(e) => onUpdate({ amount: Number(e.target.value) })}
            className="text-sm"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="item-slot" className="text-sm">
            槽位
          </Label>
          <Input
            id="item-slot"
            type="number"
            value={item.slot}
            className="text-sm"
            disabled
          />
        </div>
      </div>

      {/* 自定义模型数据 */}
      <div className="space-y-2">
        <Label htmlFor="item-custom-model" className="text-sm">
          CustomModelData
        </Label>
        <Input
          id="item-custom-model"
          type="number"
          value={item.customModelData || ""}
          onChange={(e) =>
            onUpdate({
              customModelData: e.target.value
                ? Number(e.target.value)
                : undefined,
            })
          }
          placeholder="留空"
          className="text-sm"
        />
      </div>

      {/* Lore 描述 */}
      <div className="space-y-2">
        <Label className="text-sm">Lore</Label>
        <div className="space-y-2">
          {item.lore && item.lore.length > 0 && (
            <div className="space-y-1.5">
              {item.lore.map((line, index) => (
                <div
                  key={index}
                  className="group bg-muted/30 hover:bg-muted/50 flex items-center gap-2 rounded px-3 py-2 text-sm transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-muted-foreground mb-1 overflow-x-auto font-mono text-xs whitespace-pre">
                      {line}
                    </div>
                    {hasMinecraftColors(line) && (
                      <div className="overflow-x-auto text-sm whitespace-pre">
                        {parseMinecraftText(line)}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => handleEditLore(index)}
                      title="编辑 Lore"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive h-7 w-7"
                      onClick={() => handleRemoveLore(index)}
                      title="删除 Lore"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <textarea
              ref={loreInputRef}
              rows={1}
              wrap="off"
              aria-label={editingLoreIndex === null ? "新增 Lore" : "编辑 Lore"}
              value={loreInput}
              onChange={(e) => setLoreInput(e.target.value.replace(/\n/g, " "))}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  if (editingLoreIndex === null) handleAddLore();
                  else handleSaveLore();
                }
              }}
              placeholder={
                editingLoreIndex === null ? "输入描述行" : "编辑描述行"
              }
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 field-sizing-fixed h-10 min-w-0 flex-1 resize-none overflow-x-auto overflow-y-hidden rounded-md border bg-transparent px-3 pt-1 font-mono text-sm leading-5 whitespace-pre shadow-xs outline-none focus-visible:ring-[3px]"
            />
            <ColorPicker onColorSelect={handleLoreColorSelect} />
            <Button
              type="button"
              size="icon"
              variant="outline"
              className="h-9 w-9 shrink-0"
              onClick={handleAddLore}
            >
              {editingLoreIndex === null ? (
                <Plus className="h-4 w-4" />
              ) : (
                <Pencil className="h-4 w-4" />
              )}
            </Button>
          </div>
          {editingLoreIndex !== null && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => {
                setEditingLoreIndex(null);
                setLoreInput("");
              }}
            >
              取消编辑
            </Button>
          )}
          {/* Lore 输入框预览 */}
          {loreInput && hasMinecraftColors(loreInput) && (
            <div className="bg-muted/50 rounded-md border p-2 text-sm">
              <div className="text-muted-foreground mb-1 text-xs">预览：</div>
              <div className="overflow-x-auto whitespace-pre">
                {parseMinecraftText(loreInput)}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 点击动作 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm">动作</Label>
          {item.actions && item.actions.length > 0 && (
            <span className="text-muted-foreground text-xs">
              {item.actions.length} 项
            </span>
          )}
        </div>
        <ActionEditor
          actions={item.actions || []}
          onUpdate={(actions: MenuAction[]) => onUpdate({ actions })}
        />
      </div>

      <Separator className="my-4" />

      {/* 删除按钮 */}
      <Button
        variant="destructive"
        size="sm"
        className="w-full text-sm"
        onClick={onDelete}
      >
        <Trash2 className="mr-2 h-4 w-4" />
        删除物品
      </Button>
    </div>
  );
}
