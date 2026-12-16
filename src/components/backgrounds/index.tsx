import type { ComponentType } from "react";
import cables from "@/assets/bg/cables.webp";
import tejados from "@/assets/bg/tejados.webp";
import balcones from "@/assets/bg/balcones.webp";

function imageBackground(src: string): ComponentType {
  return function ImageBackground() {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ imageRendering: "pixelated" }}
      />
    );
  };
}

// Pixel-art scenes. Each level's perches (sets.ts) are measured against its image.
export const BACKGROUNDS: Record<string, ComponentType> = {
  cables: imageBackground(cables),
  tejados: imageBackground(tejados),
  balcones: imageBackground(balcones),
};
