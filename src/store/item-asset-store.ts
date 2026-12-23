import { create } from "zustand";
import type { ItemAsset } from "@/types/plugin";

const ASSETS_STORAGE_KEY = "trmenu-item-assets";

const defaultAssets: ItemAsset[] = [
  {
    id: "asset-1",
    name: "关闭按钮",
    description: "红色玻璃板，点击关闭菜单",
    category: "按钮",
    tags: ["关闭", "按钮", "常用"],
    createdAt: new Date().toISOString(),
    template: {
      material: "RED_STAINED_GLASS_PANE",
      displayName: "§c§l关闭",
      lore: ["§7点击关闭菜单"],
      actions: [
        {
          id: "action-close-1",
          type: "CLOSE",
          clickType: "ALL",
          value: "",
        },
      ],
    },
  },
  {
    id: "asset-2",
    name: "返回按钮",
    description: "箭头，返回上一级菜单",
    category: "按钮",
    tags: ["返回", "按钮", "常用"],
    createdAt: new Date().toISOString(),
    template: {
      material: "ARROW",
      displayName: "§e§l返回",
      lore: ["§7点击返回上一级"],
      actions: [],
    },
  },
  {
    id: "asset-3",
    name: "下一页",
    description: "绿色染料，翻页按钮",
    category: "按钮",
    tags: ["翻页", "按钮"],
    createdAt: new Date().toISOString(),
    template: {
      material: "LIME_DYE",
      displayName: "§a§l下一页",
      lore: ["§7点击查看下一页"],
      actions: [],
    },
  },
  {
    id: "asset-4",
    name: "装饰-黑色玻璃板",
    description: "黑色玻璃板装饰",
    category: "装饰",
    tags: ["装饰", "玻璃"],
    createdAt: new Date().toISOString(),
    template: {
      material: "BLACK_STAINED_GLASS_PANE",
      displayName: " ",
      lore: [],
    },
  },
  {
    id: "asset-5",
    name: "装饰-灰色玻璃板",
    description: "灰色玻璃板装饰",
    category: "装饰",
    tags: ["装饰", "玻璃"],
    createdAt: new Date().toISOString(),
    template: {
      material: "GRAY_STAINED_GLASS_PANE",
      displayName: " ",
      lore: [],
    },
  },
  {
    id: "asset-6",
    name: "信息提示",
    description: "书本，用于显示信息",
    category: "功能",
    tags: ["信息", "提示"],
    createdAt: new Date().toISOString(),
    template: {
      material: "BOOK",
      displayName: "§b§l信息",
      lore: ["§7这是一条信息提示"],
    },
  },
  {
    id: "asset-7",
    name: "确认按钮",
    description: "绿色羊毛，确认操作",
    category: "按钮",
    tags: ["确认", "按钮"],
    createdAt: new Date().toISOString(),
    template: {
      material: "LIME_WOOL",
      displayName: "§a§l✔ 确认",
      lore: ["§7点击确认操作"],
    },
  },
  {
    id: "asset-8",
    name: "取消按钮",
    description: "红色羊毛，取消操作",
    category: "按钮",
    tags: ["取消", "按钮"],
    createdAt: new Date().toISOString(),
    template: {
      material: "RED_WOOL",
      displayName: "§c§l✖ 取消",
      lore: ["§7点击取消操作"],
    },
  },
];

function readAssets(): ItemAsset[] {
  const stored = localStorage.getItem(ASSETS_STORAGE_KEY);
  return stored === null ? defaultAssets : JSON.parse(stored);
}

interface ItemAssetStore {
  assets: ItemAsset[];
  load: () => void;
  add: (asset: ItemAsset) => void;
  updateDetails: (id: string, name: string, category: string) => void;
  remove: (id: string) => void;
}

export const useItemAssetStore = create<ItemAssetStore>((set) => {
  function save(assets: ItemAsset[]) {
    localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(assets));
    set({ assets });
  }

  return {
    assets: defaultAssets,
    load: () => set({ assets: readAssets() }),
    add: (asset) => save([...readAssets(), asset]),
    updateDetails: (id, name, category) => {
      const assets = readAssets();
      if (!assets.some((asset) => asset.id === id)) {
        throw new Error("Asset no longer exists");
      }
      save(
        assets.map((asset) =>
          asset.id === id
            ? {
                ...asset,
                name,
                category,
                tags: [
                  ...new Set(
                    asset.tags.map((tag) =>
                      tag === asset.category ? category : tag
                    )
                  ),
                ],
              }
            : asset
        )
      );
    },
    remove: (id) => save(readAssets().filter((asset) => asset.id !== id)),
  };
});
