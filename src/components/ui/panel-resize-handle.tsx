"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

interface PanelResizeHandleProps {
  edge: "left" | "right";
  label: string;
  width: number;
  min: number;
  max: number;
  onWidthChange: (width: number) => void;
  onResizingChange: (resizing: boolean) => void;
  className?: string;
}

export function PanelResizeHandle({
  edge,
  label,
  width,
  min,
  max,
  onWidthChange,
  onResizingChange,
  className,
}: PanelResizeHandleProps) {
  const drag = useRef<{
    pointerId: number;
    startX: number;
    width: number;
  } | null>(null);
  const direction = edge === "right" ? 1 : -1;

  function setWidth(next: number) {
    onWidthChange(Math.min(max, Math.max(min, Math.round(next))));
  }

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      title={label}
      className={cn(
        "hover:after:bg-primary/50 focus-visible:after:bg-primary absolute inset-y-0 z-30 w-2 cursor-col-resize touch-none outline-none select-none after:absolute after:inset-y-0 after:w-0.5",
        edge === "right" ? "right-0 after:right-0" : "left-0 after:left-0",
        className
      )}
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.preventDefault();
        const handle = event.currentTarget;
        handle.focus({ preventScroll: true });
        handle.setPointerCapture(event.pointerId);
        drag.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          width: handle.parentElement?.getBoundingClientRect().width ?? width,
        };
        onResizingChange(true);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start || start.pointerId !== event.pointerId) return;
        const distance = (event.clientX - start.startX) * direction;
        if (distance !== 0) setWidth(start.width + distance);
      }}
      onLostPointerCapture={(event) => {
        if (drag.current?.pointerId !== event.pointerId) return;
        drag.current = null;
        onResizingChange(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const actualWidth =
          event.currentTarget.parentElement?.getBoundingClientRect().width ??
          width;
        setWidth(
          actualWidth + (event.key === "ArrowRight" ? 16 : -16) * direction
        );
      }}
    />
  );
}
