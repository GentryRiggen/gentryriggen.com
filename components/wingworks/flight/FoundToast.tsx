"use client";

import { useEffect, useState } from "react";
import { SAFE_SIDES } from "@/lib/game-kit/safeArea";
import type { DiscoveryId } from "@/lib/wingworks/progress/discovery";
import { useSounds } from "../audio/SoundProvider";
import Icon, { type IconName } from "../look/icons";
import { GLASS } from "../look/palette";

/** How long a find stays up, ms (then the next one, if any). */
export const TOAST_FOR = 2800;
/** Its fade out at the end, ms. */
const FADE = 300;

/** Each find's picture and the words a screen reader hears. */
export const FIND_LOOK: Record<DiscoveryId, { icon: IconName; name: string }> =
  {
    "land-palm": { icon: "isle-palm", name: "Palm Key" },
    "land-orchard": { icon: "isle-orchard", name: "Orchard Isle" },
    "land-ridge": { icon: "isle-ridge", name: "Ridge Island" },
    lighthouse: { icon: "find-lighthouse", name: "The lighthouse" },
    wreck: { icon: "find-wreck", name: "The shipwreck" },
    windmill: { icon: "find-windmill", name: "The windmill" },
    waterfall: { icon: "find-waterfall", name: "The waterfall" },
  };

interface FoundToastProps {
  id: DiscoveryId;
  reducedMotion: boolean;
  /** Its time is up: show the next. */
  onDone: () => void;
}

/**
 * Something found: the landmark's or island's picture drops into the top
 * bar with a star popping beside it and a chime, then goes. Never in the
 * way: it takes no touches, so the finger steering under it keeps steering.
 */
export default function FoundToast({
  id,
  reducedMotion,
  onDone,
}: FoundToastProps) {
  const sounds = useSounds();
  const [leaving, setLeaving] = useState(false);
  const look = FIND_LOOK[id];
  useEffect(() => {
    sounds.chime();
    const a = window.setTimeout(() => setLeaving(true), TOAST_FOR - FADE);
    const b = window.setTimeout(onDone, TOAST_FOR);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
    // One chime and one timer per find, whatever re-renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 top-[calc(max(0.75rem,env(safe-area-inset-top))+7.75rem)] z-20 flex justify-center sm:top-[calc(max(0.75rem,env(safe-area-inset-top))+3.75rem)] ${SAFE_SIDES}`}
    >
      <div
        data-testid="found-toast"
        data-found={id}
        role="status"
        aria-label={`Found it: ${look.name}`}
        className={`${GLASS} flex h-14 items-center gap-2.5 rounded-full pr-5 pl-2 transition-opacity duration-300 ${
          reducedMotion ? "" : "ww-drop"
        } ${leaving ? "opacity-0" : "opacity-100"}`}
      >
        <span className="grid size-10 place-items-center rounded-full bg-[#2f7fd8]/10 text-[#2f7fd8]">
          <Icon name={look.icon} className="size-7" weight={1.7} />
        </span>
        <Icon
          name="star"
          className={`size-7 text-amber-400 drop-shadow-[0_2px_6px_rgba(245,158,11,0.45)] ${
            reducedMotion ? "" : "ww-pop [animation-delay:180ms]"
          }`}
        />
        <span className="text-[17px] font-semibold tracking-tight text-slate-800">
          Found it
        </span>
      </div>
    </div>
  );
}
