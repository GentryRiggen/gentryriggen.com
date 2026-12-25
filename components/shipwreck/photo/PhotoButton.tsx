"use client";

import Icon from "@/components/shipwreck/ui/Icon";
import RoundFace from "@/components/shipwreck/ui/RoundFace";
import { FOCUS, ROUND } from "@/components/shipwreck/ui/styles";

interface PhotoButtonProps {
  onSnap: () => void;
  /** "round": the HUD's 64 px; "small": the movie bar's 48 px. */
  size?: "round" | "small";
  testId?: string;
}

/** "Snap a photo" (1.59): the camera, beside the other controls. */
export default function PhotoButton({
  onSnap,
  size = "round",
  testId = "shipwreck-photo",
}: PhotoButtonProps) {
  return (
    <button
      type="button"
      aria-label="Snap a photo"
      data-testid={testId}
      onClick={(e) => {
        // Never down to a layer under it (the movie's stop layer).
        e.stopPropagation();
        onSnap();
      }}
      className={
        size === "small"
          ? `grid size-12 shrink-0 touch-manipulation place-items-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20 active:scale-95 ${FOCUS}`
          : ROUND
      }
    >
      {size === "small" ? (
        <Icon name="camera" className="size-7" />
      ) : (
        <RoundFace icon="camera" word="Photo" />
      )}
    </button>
  );
}
