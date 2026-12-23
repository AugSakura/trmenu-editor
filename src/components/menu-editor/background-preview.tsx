import Image from "next/image";
import {
  getBackgroundPlacement,
  getPreviewUrl,
  type MenuBackground,
} from "@/lib/custom-materials";

export function BackgroundPreview({
  background,
}: {
  background?: MenuBackground;
}) {
  const src = getPreviewUrl(background?.previewUrl);
  if (!background || !src) return null;
  const { left, top, width, height } = getBackgroundPlacement(background);
  return (
    <Image
      unoptimized
      src={src}
      alt=""
      width={width}
      height={height ?? 222}
      className="pointer-events-none absolute max-w-none [image-rendering:pixelated]"
      style={{
        insetInlineStart: (left / 176) * 100 + "cqw",
        top: (top / 176) * 100 + "cqw",
        width: (width / 176) * 100 + "cqw",
        height: height ? (height / 176) * 100 + "cqw" : "auto",
      }}
    />
  );
}
