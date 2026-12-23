import { Package } from "lucide-react";
import { getAssetPath } from "@/lib/config";
import catalog from "@/lib/minecraft-materials.json";
import { cn } from "@/lib/utils";

export const materialVersion = catalog.version;
export const materials = Object.entries(catalog.items).map(
  ([id, name], index) => ({ id, name, index })
);
const materialsById = new Map(
  materials.map((material) => [material.id, material])
);
const atlas = getAssetPath(
  `/image/materials-${materialVersion}.png?cell=${catalog.cellSize}&source=vanilla`
);
const { columns } = catalog;
const rows = Math.ceil(materials.length / columns);

export function normalizeMaterialId(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/^minecraft:/, "")
    .replace(/\s+/g, "_");
}

type Material = (typeof materials)[number];

export function getMaterial(value: string) {
  return materialsById.get(normalizeMaterialId(value));
}

export function MaterialIcon({
  material,
  className,
}: {
  material?: Material;
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "block aspect-square size-8 shrink-0 [image-rendering:pixelated]",
        className
      )}
      style={
        material
          ? {
              backgroundImage: "url(" + atlas + ")",
              backgroundSize: columns * 100 + "% " + rows * 100 + "%",
              backgroundPosition:
                ((material.index % columns) / Math.max(1, columns - 1)) * 100 +
                "% " +
                (Math.floor(material.index / columns) / Math.max(1, rows - 1)) *
                  100 +
                "%",
            }
          : undefined
      }
    >
      {!material && <Package className="size-full p-1.5" />}
    </span>
  );
}
