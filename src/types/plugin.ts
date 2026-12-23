import { MenuItem } from "./index";

// 资产库中的物品模板
export interface ItemAsset {
  id: string;
  name: string;
  description?: string;
  template: Partial<MenuItem>;
  category: string;
  tags: string[];
  createdAt: string;
  previewIcon?: string;
}

// 历史记录项
export interface HistoryItem {
  id: string;
  menuId: string;
  action: "create" | "update" | "delete" | "move";
  itemId: string;
  timestamp: string;
  data: Partial<MenuItem>;
}
