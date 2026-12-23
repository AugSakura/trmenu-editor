export const materialKinds = {
  IA: "ItemsAdder",
  CE: "CraftEngine",
  ORAXEN: "Oraxen",
  HDB: "HeadDatabase",
  SKULLS: "Skulls",
  REPO: "TrMenu 物品库",
  HEAD: "玩家头颅",
  RAW: "自定义表达式",
  BACKGROUND: "菜单背景",
} as const;

export type MaterialKind = keyof typeof materialKinds;

export interface CustomMaterial {
  id: string;
  name: string;
  category: string;
  kind: MaterialKind;
  value: string;
  previewUrl?: string;
  offset?: number;
  ascent?: number;
  imageWidth?: number;
  imageHeight?: number;
  backgroundProvider?: "IA" | "CE";
}

export interface MenuBackground {
  titlePrefix: string;
  previewUrl?: string;
  offset?: number;
  ascent?: number;
  imageWidth?: number;
  imageHeight?: number;
}

export function getBackgroundPlacement(background: MenuBackground) {
  const offset = Number(
    background.titlePrefix.match(/(?:%shift_raw_|:offset_)(-?\d+)[%:]/)?.[1] ??
      background.offset ??
      0
  );
  return {
    left: 8 + offset,
    // Minecraft draws the title at y=6 with the bitmap glyph baseline 7 px below.
    top: 13 - (background.ascent ?? 31),
    width: background.imageWidth ?? 176,
    height: background.imageHeight,
  };
}

export function backgroundFromMaterial(
  titlePrefix: string,
  material?: CustomMaterial
): MenuBackground {
  return {
    titlePrefix,
    previewUrl: material?.previewUrl,
    offset: material?.offset,
    ascent: material?.ascent,
    imageWidth: material?.imageWidth,
    imageHeight: material?.imageHeight,
  };
}

export function resolveBackgroundMaterial(
  background: MenuBackground | undefined,
  materials: CustomMaterial[]
): MenuBackground | undefined {
  if (!background) return undefined;
  const imageId = background.titlePrefix.match(/%image_raw_([^%]+)%/)?.[1];
  if (!imageId) return background;

  const material = materials.find(
    (entry) => entry.kind === "BACKGROUND" && entry.value === imageId
  );
  if (!material) return background;

  return {
    ...background,
    previewUrl: material.previewUrl ?? background.previewUrl,
    ascent: material.ascent ?? background.ascent,
    imageWidth: material.imageWidth ?? background.imageWidth,
    imageHeight: material.imageHeight ?? background.imageHeight,
  };
}

export function getMaterialValue(material: CustomMaterial): string {
  switch (material.kind) {
    case "BACKGROUND":
      if (material.backgroundProvider === "CE")
        return `&f%shift_raw_${material.offset ?? -8}%%image_raw_${material.value}%`;
      return material.value.startsWith(":")
        ? material.value
        : ":offset_" + (material.offset ?? -8) + "::" + material.value + ":";
    case "RAW":
      return material.value;
    case "HEAD":
      return "head:" + material.value;
    case "REPO":
      return "repo:" + material.value;
    default:
      return "source:" + material.kind + ":" + material.value;
  }
}

export function getPreviewUrl(value?: string) {
  if (!value) return undefined;
  if (/^data:image[\/](?:png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value))
    return value;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.href;
  } catch {
    return undefined;
  }
}

export function matchesCustomMaterial(material: CustomMaterial, query: string) {
  return [
    material.name,
    material.category,
    materialKinds[material.kind],
    getMaterialValue(material),
  ].some((text) => text.toLowerCase().includes(query.trim().toLowerCase()));
}

// Imported glyph backgrounds follow the title prefix format used by the menu.
export function splitBackgroundTitle(title: string | string[]) {
  const first = Array.isArray(title) ? title[0] : title;
  const match = first?.match(
    /^((?:&[0-9a-fk-or]|§[0-9a-fk-or])*)(:offset_-?\d+::(?!offset_)[^:\s]+:|(?:%shift_raw_-?\d+%)?%image_raw_[A-Za-z0-9_:-]+%)/i
  );
  if (!match) return { title };
  const [, colorPrefix, prefix] = match;
  if (Array.isArray(title)) {
    if (!title.every((frame) => frame.startsWith(colorPrefix + prefix)))
      return { title };
    return {
      title: title.map((frame) => colorPrefix + frame.slice(match[0].length)),
      background: { titlePrefix: prefix },
    };
  }
  return {
    title: colorPrefix + title.slice(match[0].length),
    background: { titlePrefix: prefix },
  };
}
