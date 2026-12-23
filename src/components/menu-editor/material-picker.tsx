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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getMaterialValue,
  matchesCustomMaterial,
  type CustomMaterial,
} from "@/lib/custom-materials";
import { useCustomMaterialStore } from "@/store/custom-material-store";
import { CustomMaterialIcon } from "./custom-material-icon";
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
  background = false,
  previewUrl,
}: {
  value: string;
  onChange: (value: string, custom?: CustomMaterial) => void;
  background?: boolean;
  previewUrl?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = background ? undefined : getMaterial(value);
  const customMaterials = useCustomMaterialStore((state) => state.materials);
  const custom = customMaterials.find(
    (entry) =>
      (entry.kind === "BACKGROUND") === background &&
      getMaterialValue(entry) === value
  );
  const label = background ? "选择背景材质" : "选择材质";
  const currentName = selected?.name ?? custom?.name ?? value;

  function choose(material: string, entry?: CustomMaterial) {
    onChange(material, entry);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`${label}, 当前材质 ${currentName}`}
          className="h-auto w-full justify-start gap-2 px-2 py-1.5 text-left font-normal"
        >
          <CustomMaterialIcon
            material={custom}
            value={value}
            previewUrl={previewUrl}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{currentName || label}</span>
            {(selected || custom) && (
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
          <DialogTitle className="font-bold">{label}</DialogTitle>
          <DialogDescription>
            {background
              ? "选择资源包标题字形作为菜单背景"
              : "Minecraft Java " +
                materialVersion +
                " · 按材质 ID 或中文名称搜索"}
          </DialogDescription>
        </DialogHeader>
        <MaterialResults
          open={open}
          value={value}
          onChoose={choose}
          background={background}
          customMaterials={customMaterials}
        />
      </DialogContent>
    </Dialog>
  );
}

function MaterialResults({
  open,
  value,
  onChoose,
  background,
  customMaterials,
}: {
  open: boolean;
  value: string;
  onChoose: (material: string, custom?: CustomMaterial) => void;
  background: boolean;
  customMaterials: CustomMaterial[];
}) {
  const [tab, setTab] = useState(
    background || !getMaterial(value) ? "custom" : "vanilla"
  );
  const [input, setInput] = useState("");
  const [isComposing, setIsComposing] = useState(false);
  const [query, setQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const selectedId = normalizeMaterialId(value);
  const [custom, setCustom] = useState(
    !background && getMaterial(value) ? "" : value
  );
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

  const customMatches = useMemo(
    () =>
      customMaterials.filter(
        (entry) =>
          (entry.kind === "BACKGROUND") === background &&
          matchesCustomMaterial(entry, query)
      ),
    [background, customMaterials, query]
  );
  const count = tab === "vanilla" ? matches.length : customMatches.length;

  return (
    <>
      {!background && (
        <Tabs
          value={tab}
          onValueChange={(tab) => {
            setTab(tab);
            setVisibleCount(PAGE_SIZE);
          }}
        >
          <TabsList aria-label="材质类型">
            <TabsTrigger value="vanilla">原版</TabsTrigger>
            <TabsTrigger value="custom">自定义材质</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      <div className="relative shrink-0">
        <Search
          aria-hidden
          className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4"
        />
        <Input
          type="search"
          aria-label="搜索材质"
          placeholder={
            tab === "vanilla"
              ? "搜索材质 ID 或中文名称"
              : "搜索名称、分类或材质内容"
          }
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
        {count
          ? "共 " + count + " 项材质"
          : tab === "custom" && !query
            ? "暂无自定义材质，可在右侧材质管理中添加"
            : "没有找到匹配的材质"}
      </p>
      {count > 0 && (
        <div key={tab + query} className="min-h-0 overflow-y-auto p-1">
          <div className="grid gap-2 sm:grid-cols-2">
            {tab === "vanilla" &&
              matches.slice(0, visibleCount).map((material) => (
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
            {tab === "custom" &&
              customMatches.slice(0, visibleCount).map((entry) => {
                const materialValue = getMaterialValue(entry);
                return (
                  <Button
                    key={entry.id}
                    type="button"
                    variant="outline"
                    aria-pressed={materialValue === value}
                    title={materialValue}
                    onClick={() => onChoose(materialValue, entry)}
                    className="aria-pressed:border-primary h-auto min-w-0 justify-start gap-2 px-2 py-1.5 text-left font-normal"
                  >
                    <CustomMaterialIcon
                      material={entry}
                      value={materialValue}
                    />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {entry.name}
                      </span>
                      <span className="text-muted-foreground block truncate text-xs">
                        {entry.category} · {materialValue}
                      </span>
                    </span>
                  </Button>
                );
              })}
          </div>
          {visibleCount < count && (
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
        <summary className="cursor-pointer font-medium">
          {background ? "手动输入背景字形" : "手动输入材质"}
        </summary>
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
