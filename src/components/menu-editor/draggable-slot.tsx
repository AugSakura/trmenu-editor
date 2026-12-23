"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useCallback, useMemo } from "react";
import type { MenuItem } from "@/types";
import { cn } from "@/lib/utils";
import { useDndMenu } from "./dnd-context";
import { MenuItemDisplay, MenuItemTooltip } from "./menu-item";

interface DraggableSlotProps {
  slot: number;
  item?: MenuItem;
  isSelected: boolean;
  isInSelection: boolean;
  onSelect?: (e?: React.MouseEvent) => void;
  className?: string;
}

export function DraggableSlot({
  slot,
  item,
  isSelected,
  isInSelection,
  onSelect,
  className,
}: DraggableSlotProps) {
  const { draggedSlots, isDragging } = useDndMenu();

  // 使用 dnd-kit 的 draggable 和 droppable
  const {
    attributes,
    listeners,
    setNodeRef: setDraggableRef,
  } = useDraggable({
    id: slot.toString(),
    disabled: !item, // 空槽位不可拖动
  });

  const { setNodeRef: setDroppableRef, isOver: isDragOver } = useDroppable({
    id: slot.toString(),
  });

  // 合并 refs
  const setRefs = useCallback(
    (element: HTMLDivElement | null) => {
      setDraggableRef(element);
      setDroppableRef(element);
    },
    [setDraggableRef, setDroppableRef]
  );

  const isBeingDragged = draggedSlots.has(slot);

  const isHighlighted = isSelected || isInSelection;

  return useMemo(() => {
    const slotElement = (
      <div
        ref={setRefs}
        data-slot={slot}
        className={cn(
          "bg-background relative aspect-square",
          // 只对背景色和边框色应用过渡，opacity 立即变化
          "transition-[background-color,border-color] duration-150",
          "border",
          // 拖动悬停状态
          isDragOver &&
            "border-primary bg-primary/10 ring-primary z-20 ring-2 ring-offset-1",
          // 正在被拖动 - 立即变化，不使用过渡
          isBeingDragged && "opacity-40! transition-none!",
          // 可拖动光标
          isDragging
            ? "cursor-grabbing"
            : item && "cursor-grab active:cursor-grabbing",
          // 默认状态边框颜色（没有被选中也没有在选区中）
          !isHighlighted &&
            !isDragOver &&
            "border-border/40 hover:border-border hover:bg-accent/50 hover:z-5",
          // 外部传入的自定义样式
          className,
          isHighlighted &&
            "before:pointer-events-none before:absolute before:inset-0 before:bg-blue-300/35"
        )}
        onClick={onSelect}
        {...attributes}
        {...listeners}
      >
        {/* 槽位编号 */}
        <span className="pointer-events-none absolute top-1 left-1 z-1 font-mono text-[10px] leading-none font-medium text-[#292929] select-none [text-shadow:0_0_2px_#ffffffb3]">
          {slot}
        </span>

        {/* 物品内容 */}
        {item && (
          <div className="pointer-events-none absolute inset-0">
            <MenuItemDisplay item={item} />
          </div>
        )}
      </div>
    );

    return item ? (
      <MenuItemTooltip item={item} disabled={isDragging}>
        {slotElement}
      </MenuItemTooltip>
    ) : (
      slotElement
    );
  }, [
    attributes,
    className,
    isBeingDragged,
    isDragOver,
    isDragging,
    isHighlighted,
    item,
    listeners,
    onSelect,
    setRefs,
    slot,
  ]);
}
