import YAML from "yaml";
import type { MenuConfig, MenuItem, MenuAction, ClickType } from "@/types";
import { getMenuDimensions } from "./menu-geometry";

/**
 * 将菜单配置导出为 TRMenu YAML 格式
 */
export function exportMenuToYAML(menu: MenuConfig): string {
  const lines: string[] = [];

  // 标题和基本信息
  lines.push(`# ${menu.name}`);
  lines.push(`# 创建时间: ${new Date(menu.createdAt).toLocaleString()}`);
  lines.push(`# 最后更新: ${new Date(menu.updatedAt).toLocaleString()}`);
  lines.push("");

  const withBackground = (title: string) =>
    (menu.background?.titlePrefix ?? "") + title;

  // Title - 支持单标题和多标题
  if (Array.isArray(menu.title)) {
    lines.push(`Title:`);
    menu.title.forEach((title) => {
      lines.push(`  - '${escapeYAML(withBackground(title))}'`);
    });
    lines.push("");

    // Title-Update - 仅当有多个标题时有效
    if (menu.title.length > 1 && menu.titleUpdate) {
      lines.push(`Title-Update: ${menu.titleUpdate}`);
      lines.push("");
    }
  } else {
    lines.push(`Title: '${escapeYAML(withBackground(menu.title))}'`);
    lines.push("");
  }

  // Type
  if (menu.type !== "CHEST") {
    lines.push(`Type: ${menu.type}`);
    lines.push("");
  }

  const pages = menu.pages || 1;
  const { rows, columns, slots } = getMenuDimensions(menu.type, menu.size);
  const inventory = menu.playerInventory;
  const allItems = [...menu.items, ...(inventory?.items ?? [])];
  const uniqueItems = getUniqueItems(allItems);
  const symbols = new Map(
    uniqueItems.map((item, index) => [
      getItemConfigKey(item),
      getItemSymbol(index),
    ])
  );
  const symbolFor = (item: MenuItem) => symbols.get(getItemConfigKey(item))!;

  function appendRows(
    items: MenuItem[],
    rowCount: number,
    indent: string,
    width: number
  ) {
    const layout = new Map(items.map((item) => [item.slot, symbolFor(item)]));
    const quoted = Array.from(layout.values()).some(
      (symbol) => symbol.length > 1
    );
    for (let row = 0; row < rowCount; row++) {
      const cells = Array.from(
        { length: width },
        (_, column) => layout.get(row * 9 + column) ?? " "
      );
      lines.push(
        indent +
          "- '" +
          cells.map((cell) => (quoted ? "`" + cell + "`" : cell)).join("") +
          "'"
      );
    }
  }

  lines.push("Layout:");
  for (let page = 0; page < pages; page++) {
    if (pages > 1) lines.push("  -");
    appendRows(
      menu.items.filter(
        (item) => (item.page ?? 0) === page && item.slot < slots
      ),
      rows,
      pages > 1 ? "    " : "  ",
      columns
    );
  }
  if (inventory) {
    lines.push("", "PlayerInventory:");
    appendRows(inventory.items, inventory.rows, "  ", 9);
  }
  if (menu.options && Object.keys(menu.options).length) {
    lines.push("", YAML.stringify({ Options: menu.options }).trimEnd());
  }

  lines.push("", "Icons:");
  uniqueItems.forEach((item) => {
    const symbol = symbolFor(item);
    lines.push("  '" + symbol + "':");
    if (item.iconUpdate !== undefined)
      lines.push("    update: " + JSON.stringify(item.iconUpdate));

    lines.push(`    display:`);

    // Material
    lines.push(
      `      material: ${/^[A-Z][A-Z0-9_]*$/.test(item.material) ? item.material : JSON.stringify(item.material)}`
    );

    // Display name
    if (item.displayName) {
      lines.push(`      name: '${escapeYAML(item.displayName)}'`);
    }

    // Amount
    if (item.amount && item.amount > 1) {
      lines.push(`      amount: ${item.amount}`);
    }

    // Custom Model Data
    if (item.customModelData) {
      lines.push(`      model-data: ${item.customModelData}`);
    }

    // Lore
    if (item.lore && item.lore.length > 0) {
      lines.push(`      lore:`);
      item.lore.forEach((line) => {
        lines.push(`        - '${escapeYAML(line)}'`);
      });
    }

    // Actions
    if (item.actions && item.actions.length > 0) {
      lines.push(`    actions:`);
      const actionsByClick = groupActionsByClickType(item.actions);

      Object.entries(actionsByClick).forEach(([clickType, actions]) => {
        const clickKey = formatClickType(clickType as ClickType);
        lines.push(`      ${clickKey}:`);

        // 按优先级排序
        const sortedActions = [...actions].sort(
          (a, b) => (b.priority || 0) - (a.priority || 0)
        );

        sortedActions.forEach((action) => {
          const requireCondition = action.conditions?.find(
            (condition) =>
              condition.type === "require" && condition.expression.trim()
          );
          const requireExpression = requireCondition?.expression?.trim();

          // 动作x
          const actionLine = formatAction(action);

          // 条件
          if (action.conditions && action.conditions.length > 0) {
            action.conditions.forEach((condition) => {
              if (condition.type === "require") {
                lines.push(
                  `        - condition: '${escapeYAML(condition.expression)}'`,
                  `          actions:`,
                  `            - ${actionLine}`
                );
              }
            });
          } else {
            lines.push(`        - ${actionLine}`);
          }

          if (action.denyAction && requireExpression) {
            lines.push(`          deny:`);
            const denyActionLine = formatAction(action.denyAction);
            lines.push(`            - ${denyActionLine}`);
          }
        });
      });
    }

    lines.push("");
  });

  return lines.join("\n");
}

/**
 * 批量导出多个菜单
 */
export function exportMultipleMenus(menus: MenuConfig[]): Map<string, string> {
  const exports = new Map<string, string>();

  menus.forEach((menu) => {
    const yaml = exportMenuToYAML(menu);
    const filename = sanitizeFilename(menu.name) + ".yml";
    exports.set(filename, yaml);
  });

  return exports;
}

/**
 * 下载 YAML 文件
 */
export function downloadYAML(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/yaml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".yml") ? filename : `${filename}.yml`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * 批量下载为 ZIP（需要 JSZip 库）
 */
export async function downloadMultipleAsZip(
  exports: Map<string, string>,
  zipName: string
): Promise<void> {
  try {
    // 动态导入 JSZip
    const JSZip = (await import("jszip")).default;
    const zip = new JSZip();

    exports.forEach((content, filename) => {
      zip.file(filename, content);
    });

    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = zipName.endsWith(".zip") ? zipName : `${zipName}.zip`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Failed to create zip:", error);
    throw new Error("批量导出失败，请确保已安装 jszip 依赖");
  }
}

// ========== 辅助函数 ==========

/**
 * 转义 YAML 特殊字符
 */
function escapeYAML(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/'/g, "''").replace(/\n/g, "\\n");
}

/**
 * 获取物品的唯一符号
 */
function getItemSymbol(index: number): string {
  const letter = String.fromCharCode(65 + (index % 26));
  return index < 26
    ? letter
    : getItemSymbol(Math.floor(index / 26) - 1) + letter;
}

/**
 * 获取物品配置的唯一键（用于判断物品是否相同）
 */
function getItemConfigKey(item: MenuItem): string {
  return JSON.stringify({
    material: item.material,
    iconUpdate: item.iconUpdate,
    displayName: item.displayName,
    lore: item.lore,
    amount: item.amount,
    customModelData: item.customModelData,
    actions: item.actions,
  });
}

/**
 * 获取唯一的物品列表（去重）
 */
function getUniqueItems(items: MenuItem[]): MenuItem[] {
  const unique = new Map<string, MenuItem>();

  items.forEach((item) => {
    const key = getItemConfigKey(item);
    if (!unique.has(key)) {
      unique.set(key, item);
    }
  });

  return Array.from(unique.values());
}

/**
 * 按点击类型分组动作
 */
function groupActionsByClickType(
  actions: MenuAction[]
): Record<ClickType, MenuAction[]> {
  const grouped: Partial<Record<ClickType, MenuAction[]>> = {};

  actions.forEach((action) => {
    if (!grouped[action.clickType]) {
      grouped[action.clickType] = [];
    }
    grouped[action.clickType]!.push(action);
  });

  return grouped as Record<ClickType, MenuAction[]>;
}

/**
 * 格式化点击类型为 TRMenu 格式
 */
function formatClickType(clickType: ClickType): string {
  switch (clickType) {
    case "ALL":
      return "all";
    case "LEFT":
      return "left";
    case "RIGHT":
      return "right";
    case "SHIFT_LEFT":
      return "shift-left";
    case "SHIFT_RIGHT":
      return "shift-right";
    default:
      return "all";
  }
}

/**
 * 格式化动作为 TRMenu 格式
 */
function formatAction(action: Pick<MenuAction, "type" | "value">): string {
  switch (action.type) {
    case "COMMAND":
      return `'command: ${escapeYAML(action.value)}'`;
    case "OPEN_MENU":
      return `'open: ${escapeYAML(action.value)}'`;
    case "CLOSE":
      return "'close'";
    case "MESSAGE":
      return `'tell: ${escapeYAML(action.value)}'`;
    default:
      return `'${escapeYAML(action.value)}'`;
  }
}

/**
 * 清理文件名
 */
function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]/g, "_")
    .replace(/\s+/g, "_")
    .toLowerCase();
}
