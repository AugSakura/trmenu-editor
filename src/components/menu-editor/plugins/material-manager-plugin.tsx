"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useConfirm } from "@/hooks/use-confirm";
import {
  backgroundFromMaterial,
  getMaterialValue,
  getPreviewUrl,
  matchesCustomMaterial,
  materialKinds,
  type CustomMaterial,
  type MaterialKind,
} from "@/lib/custom-materials";
import { useCustomMaterialStore } from "@/store/custom-material-store";
import { BackgroundPreview } from "../background-preview";
import { HeadLookup } from "./head-lookup";
import { CategoryLabel } from "./category-label";
import { CustomMaterialIcon } from "../custom-material-icon";

const placeholders: Record<MaterialKind, string> = {
  IA: "namespace:item",
  CE: "namespace:item",
  ORAXEN: "item_id",
  HDB: "12345",
  SKULLS: "skull_id",
  REPO: "item_id",
  HEAD: "%player_name%",
  RAW: "source:插件标识:物品ID",
  BACKGROUND: "nuocraftplayerinfo",
};

const emptyMaterial: CustomMaterial = {
  id: "",
  name: "",
  category: "",
  kind: "IA",
  value: "",
  backgroundProvider: "CE",
};

export function MaterialManagerPlugin() {
  const { materials, save, remove } = useCustomMaterialStore();
  const [editor, setEditor] = useState<{
    material: CustomMaterial;
    open: boolean;
    revision: number;
  }>();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [category, setCategory] = useState("");
  const { confirm, ConfirmDialog } = useConfirm();

  function openEditor(material: CustomMaterial) {
    setEditor((previous) => ({
      material,
      open: true,
      revision: (previous?.revision ?? 0) + 1,
    }));
  }

  useEffect(() => {
    if (composing) return;
    const timer = window.setTimeout(() => setQuery(search), 300);
    return () => window.clearTimeout(timer);
  }, [search, composing]);

  const categories = [
    ...new Set(materials.map((material) => material.category)),
  ];
  const activeCategory = categories.includes(category) ? category : "";
  const visible = materials.filter(
    (material) =>
      (!activeCategory || material.category === activeCategory) &&
      matchesCustomMaterial(material, query)
  );

  async function deleteMaterial(material: CustomMaterial) {
    if (
      await confirm({
        title: "删除材质",
        description:
          "确定删除「" + material.name + "」吗？已应用的菜单会保留原配置",
        variant: "destructive",
        confirmText: "删除",
      })
    ) {
      remove(material.id);
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col text-sm">
      <div className="flex items-center gap-2 border-b p-3">
        <Select
          value={activeCategory ? "category:" + activeCategory : "all"}
          onValueChange={(value) =>
            setCategory(value === "all" ? "" : value.slice("category:".length))
          }
        >
          <SelectTrigger
            aria-label="材质分类"
            className="w-24 shrink-0 px-2"
            title={activeCategory || "全部"}
          >
            <SelectValue>
              <CategoryLabel label={activeCategory || "全部"} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            <SelectItem value="all">全部</SelectItem>
            {categories.map((value) => (
              <SelectItem key={value} value={"category:" + value}>
                {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-2.5 left-2.5 size-4"
          />
          <Input
            type="search"
            aria-label="搜索自定义材质"
            placeholder="搜索材质"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={(event) => {
              setSearch(event.currentTarget.value);
              setComposing(false);
            }}
            className="pl-8 text-sm"
          />
        </div>
      </div>
      <div className="px-3 pt-3">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => openEditor(emptyMaterial)}
        >
          <Plus />
          添加材质
        </Button>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {!visible.length && (
          <p className="text-muted-foreground py-6 text-center">
            {materials.length ? "没有找到匹配的材质" : "暂无自定义材质"}
          </p>
        )}
        {visible.map((material) => {
          const value = getMaterialValue(material);
          return (
            <article
              key={material.id}
              className="hover:bg-accent/40 flex items-center gap-2 rounded-md border p-2 transition-colors"
            >
              <CustomMaterialIcon
                material={material}
                value={value}
                className="size-12"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <Badge
                    className="h-5 max-w-[45%] rounded-md border-blue-300 bg-blue-100 px-1.5 py-0 text-xs leading-none font-normal text-blue-950 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200"
                    title={material.category}
                  >
                    <span className="min-w-0 truncate">
                      {material.category}
                    </span>
                  </Badge>
                  <h4 className="truncate font-medium" title={material.name}>
                    {material.name}
                  </h4>
                </div>
                <p className="text-muted-foreground text-xs">
                  {materialKinds[material.kind]}
                </p>
                <p
                  className="text-muted-foreground truncate font-mono text-xs"
                  title={value}
                >
                  {value}
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="size-7"
                      aria-label={"编辑 " + material.name}
                      onClick={() => openEditor(material)}
                    >
                      <Pencil />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">编辑材质</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="size-7"
                      aria-label={"删除 " + material.name}
                      onClick={() => void deleteMaterial(material)}
                    >
                      <Trash2 />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="left">删除材质</TooltipContent>
                </Tooltip>
              </div>
            </article>
          );
        })}
      </div>
      <div
        role="status"
        className="text-muted-foreground border-t px-3 py-2 text-xs"
      >
        共 {visible.length} 项材质
      </div>
      {editor && (
        <MaterialForm
          key={editor.revision}
          material={editor.material}
          open={editor.open}
          categories={categories}
          onClose={() =>
            setEditor((current) => current && { ...current, open: false })
          }
          onSave={save}
        />
      )}
      {ConfirmDialog}
    </div>
  );
}

function MaterialForm({
  material,
  open,
  categories,
  onClose,
  onSave,
}: {
  material: CustomMaterial;
  open: boolean;
  categories: string[];
  onClose: () => void;
  onSave: (material: CustomMaterial) => void;
}) {
  const [draft, setDraft] = useState<CustomMaterial>(() => {
    const craftEngineImage =
      material.kind === "BACKGROUND" &&
      material.value.match(/^%shift_raw_(-?\d+)%%image_raw_(.+)%$/);
    if (craftEngineImage)
      return {
        ...material,
        value: craftEngineImage[2],
        offset: Number(craftEngineImage[1]),
        backgroundProvider: "CE",
      };
    const glyph =
      material.kind === "BACKGROUND" &&
      material.value.match(/^:offset_(-?\d+)::([^:]+):$/);
    return glyph
      ? { ...material, value: glyph[2], offset: Number(glyph[1]) }
      : material;
  });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const isBackground = draft.kind === "BACKGROUND";
  const expression = getMaterialValue(draft);

  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError("请上传 5 MB 以内的 PNG、JPEG 或 WebP 图片");
      return;
    }
    setUploading(true);
    try {
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("canvas unavailable");
        const ratio = Math.min(1, 768 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * ratio));
        canvas.height = Math.max(1, Math.round(image.height * ratio));
        context.imageSmoothingEnabled = false;
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL("image/png");
        const previewUrl =
          png.length <= 280_000 ? png : canvas.toDataURL("image/webp", 0.92);
        if (previewUrl.length > 400_000) throw new Error("image too large");
        setDraft((current) => ({
          ...current,
          previewUrl,
          imageWidth: image.width,
          imageHeight: image.height,
        }));
      } finally {
        image.close();
      }
    } catch {
      setError("图片读取失败或压缩后过大，请换一张图片");
    } finally {
      setUploading(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.name.trim();
    const value = draft.value.trim();
    const category = draft.category.trim() || "未分类";
    const previewUrl = getPreviewUrl(draft.previewUrl?.trim());
    if (!name || !value) return setError("请填写名称和材质内容");
    if (
      isBackground &&
      !/^[A-Za-z0-9_./:-]+$/.test(value) &&
      !/^:offset_-?\d+::[^:\s]+:/.test(value)
    )
      return setError("请输入资源包里的字形名称");
    if (draft.previewUrl?.trim() && !previewUrl)
      return setError("请输入有效的 HTTP 或 HTTPS 预览图片地址");
    try {
      onSave({
        ...draft,
        id:
          draft.id ||
          (globalThis.crypto?.randomUUID?.() ??
            "material-" +
              Date.now() +
              "-" +
              Math.random().toString(36).slice(2)),
        name,
        value,
        category,
        previewUrl,
      });
    } catch {
      setError("浏览器存储空间不足，请缩小图片或删除不用的材质");
      return;
    }
    onClose();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"
      >
        <DialogHeader>
          <DialogTitle>{material.id ? "编辑材质" : "添加材质"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4 text-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="custom-material-name">名称</Label>
              <Input
                id="custom-material-name"
                required
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                className="text-sm"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="custom-material-category">分类</Label>
              <Input
                id="custom-material-category"
                list="material-categories"
                placeholder="未分类"
                value={draft.category}
                onChange={(event) =>
                  setDraft({ ...draft, category: event.target.value })
                }
                className="text-sm"
              />
              <datalist id="material-categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-material-kind">材质来源</Label>
            <Select
              value={draft.kind}
              onValueChange={(kind: MaterialKind) =>
                setDraft({ ...draft, kind, value: "" })
              }
            >
              <SelectTrigger id="custom-material-kind" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="w-(--radix-select-trigger-width)"
              >
                {Object.entries(materialKinds).map(([kind, label]) => (
                  <SelectItem key={kind} value={kind}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="custom-material-value">
              {isBackground ? "字形名称" : "材质内容"}
            </Label>
            <Input
              id="custom-material-value"
              required
              placeholder={placeholders[draft.kind]}
              value={draft.value}
              onChange={(event) =>
                setDraft({ ...draft, value: event.target.value })
              }
              className="font-mono text-sm"
            />
            {draft.kind === "HEAD" && (
              <p className="text-muted-foreground text-xs">
                支持玩家名、占位符、皮肤哈希和 Base64 纹理
              </p>
            )}
            {draft.kind === "CE" && (
              <p className="text-muted-foreground text-xs">
                需要服务端的 TrMenu 版本支持 CraftEngine 来源
              </p>
            )}
          </div>
          {draft.kind === "HEAD" && (
            <HeadLookup
              onSelect={(value, previewUrl) =>
                setDraft({ ...draft, value, previewUrl })
              }
            />
          )}
          {isBackground && (
            <div className="space-y-2">
              <Label htmlFor="background-provider">字体图片来源</Label>
              <Select
                value={draft.backgroundProvider ?? "IA"}
                onValueChange={(backgroundProvider: "IA" | "CE") =>
                  setDraft({ ...draft, backgroundProvider })
                }
              >
                <SelectTrigger id="background-provider" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="CE">CraftEngine</SelectItem>
                  <SelectItem value="IA">ItemsAdder</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-muted-foreground text-xs">
                CE 图片 ID 填写完整命名空间，例如 gui:nhkschest
              </p>
            </div>
          )}
          {isBackground && (
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2">
                <Label htmlFor="glyph-offset">横向偏移 (px)</Label>
                <Input
                  id="glyph-offset"
                  type="number"
                  step="1"
                  value={draft.offset ?? -8}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      offset: Math.trunc(Number(event.target.value)),
                    })
                  }
                  className="text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="glyph-ascent">Y Position (px)</Label>
                <Input
                  id="glyph-ascent"
                  type="number"
                  step="1"
                  value={draft.ascent ?? 31}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      ascent: Math.trunc(Number(event.target.value)),
                    })
                  }
                  className="text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="glyph-width">字形宽度 (px)</Label>
                <Input
                  id="glyph-width"
                  type="number"
                  min="1"
                  step="1"
                  value={draft.imageWidth ?? draft.imageHeight ?? 176}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      imageWidth: Math.max(
                        1,
                        Math.trunc(Number(event.target.value))
                      ),
                    })
                  }
                  className="text-sm"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="glyph-height">字形高度 (px)</Label>
                <Input
                  id="glyph-height"
                  type="number"
                  min="1"
                  step="1"
                  value={draft.imageHeight ?? 222}
                  onChange={(event) =>
                    setDraft({
                      ...draft,
                      imageHeight: Math.max(
                        1,
                        Math.trunc(Number(event.target.value))
                      ),
                    })
                  }
                  className="text-sm"
                />
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="generated-material">TrMenu 表达式</Label>
            <Input
              id="generated-material"
              readOnly
              value={draft.value.trim() ? expression : ""}
              className="font-mono text-sm"
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
          <label
            className="border-input flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-3 text-sm"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              if (!uploading) void upload(event.dataTransfer.files[0]);
            }}
          >
            <Upload className="size-4" />
            {uploading ? "正在读取图片" : "拖拽图片到这里，或点击上传"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => void upload(event.target.files?.[0])}
            />
          </label>
          {draft.previewUrl &&
            (isBackground ? (
              <div className="space-y-1">
                <div
                  aria-label="背景位置预览"
                  className="bg-muted [container-type:inline-size] relative mx-auto aspect-[176/222] w-full max-w-64 overflow-hidden rounded-md border"
                >
                  <BackgroundPreview
                    background={backgroundFromMaterial(expression, draft)}
                  />
                  <div className="pointer-events-none absolute top-[calc(17/176*100cqw)] left-[calc(7/176*100cqw)] grid w-[calc(162/176*100cqw)] grid-cols-9">
                    {Array.from({ length: 54 }, (_, slot) => (
                      <span
                        key={slot}
                        className="aspect-square border border-white/25"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-muted-foreground text-xs">
                  以 176 px 宽的箱子界面预览，请填写资源包实际使用的字形宽度和 Y
                  Position
                </p>
              </div>
            ) : (
              <CustomMaterialIcon
                material={draft}
                value={expression}
                className="size-16"
              />
            ))}
          <div className="space-y-2">
            <Label htmlFor="custom-material-preview">预览图片地址 (可选)</Label>
            <Input
              id="custom-material-preview"
              placeholder="https://"
              value={
                draft.previewUrl?.startsWith("data:")
                  ? ""
                  : (draft.previewUrl ?? "")
              }
              onChange={(event) =>
                setDraft({ ...draft, previewUrl: event.target.value })
              }
              className="text-sm"
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive text-xs">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              取消
            </Button>
            <Button type="submit" disabled={uploading}>
              保存材质
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
