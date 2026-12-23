"use client";

import { useState, type ReactNode } from "react";
import { PanelResizeHandle } from "@/components/ui/panel-resize-handle";
import { cn } from "@/lib/utils";

export function EditorSidePanel({
  edge,
  open,
  label,
  children,
}: {
  edge: "left" | "right";
  open: boolean;
  label: string;
  children: ReactNode;
}) {
  const [width, setWidth] = useState(320);
  const [resizing, setResizing] = useState(false);

  return (
    <div
      inert={!open}
      className={cn(
        "relative z-20 h-full max-w-[40%] shrink-0 overflow-hidden",
        !resizing &&
          "motion-safe:transition-[width,opacity] motion-safe:duration-200 motion-safe:ease-in-out",
        open ? "opacity-100" : "opacity-0"
      )}
      style={{ width: open ? width : 0 }}
    >
      {children}
      {open && (
        <PanelResizeHandle
          edge={edge}
          label={label}
          width={width}
          min={200}
          max={540}
          onWidthChange={setWidth}
          onResizingChange={setResizing}
        />
      )}
    </div>
  );
}
