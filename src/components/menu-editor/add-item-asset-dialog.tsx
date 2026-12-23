"use client";

import type { FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { stripMinecraftColors } from "@/lib/minecraft-colors";
import { useItemAssetStore } from "@/store/item-asset-store";
import type { MenuItem } from "@/types";
import type { ItemAsset } from "@/types/plugin";

export function AddItemAssetDialog({
  item,
  asset,
  onClose,
}: ({ item: MenuItem; asset?: never } | { asset: ItemAsset; item?: never }) & {
  onClose: () => void;
}) {
  const addAsset = useItemAssetStore((state) => state.add);
  const updateDetails = useItemAssetStore((state) => state.updateDetails);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const category = String(data.get("category") ?? "").trim();
    if (!name || !category) {
      toast.error("请输入资产名称和分类");
      return;
    }

    try {
      if (asset) {
        updateDetails(asset.id, name, category);
      } else {
        addAsset({
          id: `asset-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name,
          description: `来自槽位 ${item.slot}`,
          category,
          tags: [category],
          createdAt: new Date().toISOString(),
          template: {
            material: item.material,
            materialPreviewUrl: item.materialPreviewUrl,
            displayName: item.displayName,
            lore: item.lore,
            amount: item.amount,
            customModelData: item.customModelData,
            iconUpdate: item.iconUpdate,
            actions: item.actions,
          },
        });
      }
    } catch {
      toast.error("无法保存资产库");
      return;
    }

    toast.success(asset ? "已保存资产" : "已添加到资产库");
    onClose();
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{asset ? "编辑资产" : "添加到资产库"}</DialogTitle>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="item-asset-name">资产名称</Label>
            <Input
              id="item-asset-name"
              name="name"
              defaultValue={
                asset?.name ??
                (stripMinecraftColors(item?.displayName ?? "").trim() ||
                  "新资产")
              }
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="item-asset-category">分类</Label>
            <Input
              id="item-asset-category"
              name="category"
              defaultValue={asset?.category ?? "自定义"}
              required
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                取消
              </Button>
            </DialogClose>
            <Button type="submit">{asset ? "保存" : "添加"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
