"use client";

import type { ReactNode } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import { KID_COLORS, type KidColor } from "@/lib/quiz/api";
import { INK_NAMES } from "@/lib/quiz/inks";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { GoIcon, TickIcon } from "./icons";
import { GoButton } from "./ink/Buttons";
import Floor from "./ink/Floor";
import Panel from "./ink/Panel";
import { DISPLAY, EDGES, FLOOR, SLAB } from "./look";
import { useStray } from "./useStray";

interface InkPickerProps {
  /** The one it is in now, here and all over the page. */
  color: KidColor;
  onTry: (color: KidColor) => void;
  onDone: () => void;
  /** Anything else of theirs there is to pick, under the colors: the voice. */
  children?: ReactNode;
}

/**
 * Their own color. It is all one tap: everything changes at once, and the way
 * on keeps whichever it is in, so nobody has to pick anything.
 */
export default function InkPicker({
  color,
  onTry,
  onDone,
  children,
}: InkPickerProps) {
  const isStray = useStray();
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
    >
      <div
        className={`mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-6 py-5 sm:gap-10 dunno-wide:max-w-6xl dunno-wide:flex-row dunno-wide:items-center dunno-wide:gap-14 dunno-low:py-2 ${EDGES}`}
      >
        <div className="flex shrink-0 items-center gap-5 sm:gap-8 dunno-wide:w-[34%] dunno-wide:flex-col dunno-wide:items-start">
          <Dunno pose="idle" className="w-20 sm:w-36 dunno-low:sm:w-28" />
          <Heading
            className={`${DISPLAY} text-4xl leading-[1.1] font-semibold tracking-tight sm:text-6xl dunno-low:sm:text-5xl`}
          >
            Pick a color
          </Heading>
        </div>
        <div className="flex flex-col gap-6 sm:gap-8 dunno-wide:flex-1 dunno-low:gap-4">
          <div
            role="group"
            aria-label="Colors"
            className="grid grid-cols-3 gap-2.5 sm:gap-4 dunno-low:sm:gap-3"
          >
            {KID_COLORS.map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={one === color}
                onClick={() => {
                  if (!isStray() && one !== color) onTry(one);
                }}
                className={`${SLAB} relative isolate flex flex-col items-center justify-center gap-2 px-1 py-3 text-base font-medium text-dunno-ink sm:gap-3 sm:py-5 sm:text-xl dunno-low:sm:py-2.5 dunno-low:sm:text-lg`}
              >
                <Panel line={one === color ? "strong" : "soft"} />
                <span
                  data-ink={one}
                  className="flex size-12 items-center justify-center rounded-full bg-dunno-body text-dunno-on sm:size-18 dunno-low:sm:size-12"
                >
                  {one === color && <TickIcon className="size-7 sm:size-10" />}
                </span>
                {INK_NAMES[one]}
              </button>
            ))}
          </div>
          {children}
        </div>
      </div>
      <Floor className={`pt-4 ${EDGES}`}>
        <GoButton
          onClick={() => {
            if (!isStray()) onDone();
          }}
          className="mx-auto mb-1 w-full max-w-md"
        >
          That&rsquo;s the one
          <GoIcon className="size-9 shrink-0 sm:size-11" />
        </GoButton>
      </Floor>
    </div>
  );
}
