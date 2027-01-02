"use client";

import { useEffect, useRef } from "react";
import { SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Told } from "@/lib/tattletale/inside/places/museum/sneak";
import { useTattleSound } from "../../../audio/useTattleSound";
import type { OverProps } from "../types";
import { BoneSign } from "./signs";
import * as NOISES from "./sounds";

/**
 * For whoever is Bones: whether his bone is still on its cushion. That it has
 * gone is all he knows; not who has it, nor where.
 */
export function BoneWatch({ seen }: OverProps) {
  const sound = useTattleSound();
  const isHere = Boolean((seen.extra as Told | undefined)?.bone);
  const was = useRef(isHere);
  useEffect(() => {
    if (was.current && !isHere) {
      sound.noise(NOISES.RATTLE, 0, 1);
      sound.say("bones-gone", true);
    }
    was.current = isHere;
  }, [isHere, sound]);
  useEffect(() => sound.say("bones-you", true), [sound]);
  return (
    <div
      role="status"
      data-testid="bone"
      data-here={isHere}
      aria-label={isHere ? "Your bone is safe" : "Somebody has your bone!"}
      className={`pointer-events-none absolute top-0 right-0 ${SAFE_TOP} ${SAFE_SIDES}`}
    >
      <BoneSign
        isOn={isHere}
        className={`h-9 w-14 transition-[color,scale] duration-500 short:h-7 short:w-11 ${isHere ? "text-[#ffdc98]" : "scale-125 text-[#ff9a5e]"}`}
      />
    </div>
  );
}
