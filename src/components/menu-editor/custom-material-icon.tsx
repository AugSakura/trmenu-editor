import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { getPreviewUrl, type CustomMaterial } from "@/lib/custom-materials";
import { cn } from "@/lib/utils";
import { getMaterial, MaterialIcon } from "./material-icon";

export function CustomMaterialIcon({
  material,
  value,
  previewUrl,
  className,
}: {
  material?: CustomMaterial;
  value?: string;
  previewUrl?: string;
  className?: string;
}) {
  const preview = getPreviewUrl(previewUrl ?? material?.previewUrl);
  if (preview)
    return (
      <span
        aria-hidden
        className={cn(
          "relative block aspect-square size-8 shrink-0",
          className
        )}
      >
        <Image
          src={preview}
          alt=""
          fill
          unoptimized
          className="object-contain [image-rendering:pixelated]"
        />
      </span>
    );
  if (material?.kind === "BACKGROUND")
    return (
      <span
        aria-hidden
        className={cn(
          "flex size-8 shrink-0 items-center justify-center",
          className
        )}
      >
        <ImageIcon className="text-muted-foreground size-5" />
      </span>
    );
  const head =
    material?.kind === "HEAD" ||
    /^(?:head|skull)[:=]|^source[:=](?:hdb|headdatabase|skulls)[:=]/i.test(
      value ?? ""
    );
  return (
    <MaterialIcon
      material={head ? getMaterial("PLAYER_HEAD") : getMaterial(value ?? "")}
      className={className}
    />
  );
}
