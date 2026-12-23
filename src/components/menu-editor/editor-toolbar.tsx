"use client";

import { Save, FileDown, FileUp, Undo, Redo } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface EditorToolbarProps {
  menuName: string;
  onSave: () => void;
  onExport: () => void;
  onImport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  hasUnsavedChanges?: boolean;
}

export function EditorToolbar({
  menuName,
  onSave,
  onExport,
  onImport,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  hasUnsavedChanges = false,
}: EditorToolbarProps) {
  return (
    <div className="flex h-12 items-center justify-between gap-3 border-b px-4">
      {/* 左侧：文件名和主要操作 */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{menuName}</span>
          {hasUnsavedChanges && (
            <span className="text-muted-foreground text-xs">• 未保存</span>
          )}
        </div>
        <Separator orientation="vertical" className="h-4" />
        <TooltipProvider delayDuration={300}>
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onSave}
                  className="gap-1 text-sm"
                >
                  <Save className="h-4 w-4" />
                  保存
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>Ctrl+S</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onExport}
                  className="gap-1 text-sm"
                >
                  <FileDown className="h-4 w-4" />
                  导出
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>导出为 YAML</p>
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onImport}
                  className="gap-1 text-sm"
                >
                  <FileUp className="h-4 w-4" />
                  导入
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>从 YAML 导入</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </TooltipProvider>
      </div>

      {/* 中间：编辑操作 */}
      <div className="flex items-center gap-1">
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="撤销"
              >
                <Undo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Ctrl+Z</p>
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                disabled={!canRedo}
                onClick={onRedo}
                aria-label="恢复"
              >
                <Redo className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>Ctrl+Y</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );
}
