"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  getMaterial,
  MaterialIcon,
  materials,
  materialVersion,
  normalizeMaterialId,
} from "./material-icon";

const PAGE_SIZE = 60;
const SEARCH_DELAY_MS = 300;

export function MaterialPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = getMaterial(value);

  function choose(material: string) {
    onChange(material);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`选择材质, 当前材质 ${selected?.name ?? value}`}
          className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-left font-normal"
        >
          <MaterialIcon material={selected} />
          <span className="min-w-0 flex-1">
            <span className="block truncate">
              {selected?.name ?? (value || "选择材质")}
            </span>
            {selected && (
              <span className="text-muted-foreground block truncate font-mono text-xs">
                {value}
              </span>
            )}
          </span>
          <ChevronDown aria-hidden className="text-muted-foreground size-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[90dvh] min-w-0 flex-col gap-3 overflow-y-auto text-sm sm:max-w-2xl">
        <DialogHeader className="shrink-0 pr-6">
          <DialogTitle className="font-bold">选择材质</DialogTitle>
          <DialogDescription>
            Minecraft Java {materialVersion} · 支持按材质 ID 或简体中文名称搜索
          </DialogDescription>
        </DialogHeader>
        <MaterialResults open={open} value={value} onChoose={choose} />
      </DialogContent>
    </Dialog>
  );
}

function MaterialResults({
  open,
  value,
  onChoose,
}: {
  open: boolean;
  value: string;
  onChoose: (material: string) => void;
}) {
  const [input, setInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const selectedId = normalizeMaterialId(value);
  const [custom, setCustom] = useState(getMaterial(value) ? "" : value);
  useEffect(() => {
    if (!open || isComposing || input === query) return;
    const timer = window.setTimeout(() => {
      setQuery(input);
      setVisibleCount(PAGE_SIZE);
    }, SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [input, isComposing, open, query]);

  const matches = useMemo(() => {
    const idQuery = normalizeMaterialId(query);
    const nameQuery = query.trim();
    return materials.filter(
      ({ id, name }) => id.includes(idQuery) || name.includes(nameQuery)
    );
  }, [query]);

  return (
    <>
      <div className="relative shrink-0">
        <Search
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4"
        />
        <Input
          type="search"
          aria-label="搜索材质"
          placeholder="搜索材质 ID 或中文名称"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={(event) => {
            setInput(event.currentTarget.value);
            setIsComposing(false);
          }}
          className="pl-9 text-sm"
        />
      </div>
      <p role="status" className="text-muted-foreground shrink-0 text-xs">
        {matches.length ? `共 ${matches.length} 项材质` : "没有找到匹配的材质"}
      </p>
      {matches.length > 0 && (
        <div key={query} className="min-h-0 overflow-y-auto p-1">
          <div className="grid gap-2 sm:grid-cols-2">
            {matches.slice(0, visibleCount).map((material) => (
              <Button
                key={material.id}
                type="button"
                variant="outline"
                aria-pressed={material.id === selectedId}
                title={`${material.name} (${material.id.toUpperCase()})`}
                onClick={() => onChoose(material.id.toUpperCase())}
                className="aria-pressed:border-primary h-auto min-w-0 justify-start gap-2 px-2 py-1.5 text-left font-normal"
              >
                <MaterialIcon material={material} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {material.name}
                  </span>
                  <span className="text-muted-foreground block truncate font-mono text-xs">
                    {material.id.toUpperCase()}
                  </span>
                </span>
              </Button>
            ))}
          </div>
          {visibleCount < matches.length && (
            <Button
              type="button"
              variant="outline"
              className="mt-3 w-full"
              onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
            >
              显示更多
            </Button>
          )}
        </div>
      )}
      <details className="shrink-0 border-t pt-3 text-sm">
        <summary className="cursor-pointer font-medium">手动输入材质</summary>
        <div className="mt-2 flex gap-2">
          <Input
            aria-label="自定义材质"
            value={custom}
            onChange={(event) => setCustom(event.target.value)}
            className="font-mono text-sm"
          />
          <Button
            type="button"
            disabled={!custom.trim()}
            onClick={() => onChoose(custom.trim())}
          >
            应用
          </Button>
        </div>
      </details>
    </>
  );
}
