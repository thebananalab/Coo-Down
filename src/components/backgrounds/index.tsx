import type { ComponentType } from "react";
import cables from "@/assets/bg/cables.webp";
import tejados from "@/assets/bg/tejados.webp";
import balcones from "@/assets/bg/balcones.webp";

/** Black veil over the artwork so the pigeons stand out (0 = none, 1 = fully black). */
const DIM = 0.3;

function imageBackground(src: string): ComponentType {
  return function ImageBackground() {
    return (
      <>
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ imageRendering: "pixelated" }}
        />
        <div className="absolute inset-0" style={{ background: `rgba(0,0,0,${DIM})` }} aria-hidden="true" />
      </>
    );
  };
}

export const BACKGROUND_SRC: Record<string, string> = { cables, tejados, balcones };

// Pixel-art scenes. Each level's perches (sets.ts) are measured against its image.
export const BACKGROUNDS: Record<string, ComponentType> = {
  cables: imageBackground(cables),
  tejados: imageBackground(tejados),
  balcones: imageBackground(balcones),
};
