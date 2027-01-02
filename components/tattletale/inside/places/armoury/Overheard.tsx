"use client";

import { useEffect, useRef } from "react";
import {
  MEASURES,
  SALUTES,
} from "@/lib/tattletale/inside/places/armoury/clank";
import { rowAt } from "@/lib/tattletale/inside/places/armoury/ranks";
import { beatBy } from "@/lib/tattletale/inside/places/armoury/beats";
import { useTattleSound } from "../../../audio/useTattleSound";
import type { OverProps } from "../types";
import { LAYS, SALUTE } from "./sounds";

/**
 * Nothing to see: what he does with his sword and his hand, to be heard. Both
 * are read off how he holds his head, as whoever draws him does.
 */
export default function Overheard({ play, stage }: OverProps) {
  const sound = useTattleSound();
  const was = useRef("");
  useEffect(() => {
    let id = 0;
    const look = () => {
      id = requestAnimationFrame(look);
      const { seen } = play;
      const eye = seen.seekers[0]?.eye;
      const s = stage.current;
      if (!eye || !s || seen.player.role === "seek") return;
      const now =
        eye.tilt > SALUTES * 0.5
          ? "salute"
          : eye.tilt < MEASURES * 0.75 && !s.isStaring && beatBy(eye)
            ? "lays"
            : "";
      if (now === was.current) return;
      was.current = now;
      if (!now) return;
      const me = s.hand.pose;
      const gap = Math.hypot(eye.x - me.x, eye.z - me.z);
      const near = Math.max(0.2, 1 - gap / 6);
      sound.noise(now === "salute" ? SALUTE : LAYS, 0, near);
      // For the row that you stand in, if nobody but the game is looking.
      const isMine = beatBy(eye)?.ranks.some((r) => r === rowAt(me)) ?? false;
      if (now === "salute" && isMine && play.doing !== undefined)
        sound.say("clank-salute", true);
    };
    id = requestAnimationFrame(look);
    return () => cancelAnimationFrame(id);
  }, [play, sound, stage]);
  return null;
}
