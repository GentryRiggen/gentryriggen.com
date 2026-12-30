"use client";

import { useState, type ReactNode } from "react";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import { KID_COLORS, type KidColor } from "@/lib/quiz/api";
import { INK_NAMES } from "@/lib/quiz/inks";
import Dunno from "./Dunno";
import Heading from "./Heading";
import { GoIcon, TickIcon } from "./icons";
import { GoButton } from "./ink/Buttons";
import Drawn from "./ink/Drawn";
import { Bottle, Floor } from "./ink/Scenery";
import { DISPLAY, EDGES, FLOOR, SLAB } from "./look";
import { useStray } from "./useStray";

interface InkPickerProps {
  /** The one he is in, here and all over the page. */
  color: KidColor;
  onTry: (color: KidColor) => void;
  onDone: () => void;
  /** Anything else of theirs there is to pick, under the inks: his voice. */
  children?: ReactNode;
}

/**
 * Which ink Dunno lives in. It is all one tap: he changes at once, and the way
 * on keeps whichever he is in, so nobody has to pick anything.
 */
export default function InkPicker({
  color,
  onTry,
  onDone,
  children,
}: InkPickerProps) {
  const isStray = useStray();
  // The one it climbs over.
  const [before, setBefore] = useState(color);
  return (
    <div
      className={`relative isolate flex h-full flex-col overflow-y-auto ${FLOOR} ${SAFE_TOP}`}
    >
      <div
        className={`mx-auto flex w-full max-w-6xl flex-1 flex-col dunno-wide:flex-row dunno-wide:gap-12 ${EDGES}`}
      >
        <div className="flex shrink-0 items-end gap-5 pt-4 sm:justify-center sm:gap-10 dunno-wide:w-[34%] dunno-wide:justify-center dunno-wide:pt-0">
          <span className="relative mt-8 block w-28 sm:mt-14 sm:w-48 dunno-wide:w-60 dunno-low:dunno-wide:w-48">
            <span data-ink={before} className="block">
              <Dunno pose="cheer" className="w-full" />
            </span>
            <span
              key={color}
              className="dunno-fill absolute inset-0 block"
              onAnimationEnd={() => setBefore(color)}
            >
              <Dunno pose="cheer" className="w-full" />
            </span>
          </span>
          <Heading
            className={`${DISPLAY} mb-4 text-4xl leading-none font-extrabold text-dunno-line sm:mb-10 sm:text-6xl dunno-wide:sr-only`}
          >
            Pick my ink
          </Heading>
        </div>
        <div className="flex flex-1 flex-col justify-center pt-5 pb-5 sm:pt-8 dunno-wide:pt-2">
          <p
            aria-hidden="true"
            className={`${DISPLAY} mb-4 hidden text-center text-5xl font-extrabold text-dunno-line dunno-wide:block`}
          >
            Pick my ink
          </p>
          <div
            role="group"
            aria-label="Inks"
            className="grid grid-cols-3 gap-2 sm:gap-4 dunno-wide:gap-2"
          >
            {KID_COLORS.map((one) => (
              <button
                key={one}
                type="button"
                aria-pressed={one === color}
                onClick={() => {
                  if (isStray() || one === color) return;
                  setBefore(color);
                  onTry(one);
                }}
                className={`${SLAB} relative isolate flex flex-col items-center gap-1 px-1 pt-3 pb-2 text-base font-bold sm:text-2xl dunno-low:sm:text-lg ${
                  one === color ? "text-dunno-ink" : "text-dunno-line"
                }`}
              >
                {one === color && (
                  <Drawn fill="fill-dunno-page" pen={5} corner={20} />
                )}
                <span data-ink={one} className="block">
                  <Bottle className="w-15 sm:w-26 dunno-wide:w-22 dunno-low:dunno-wide:w-18" />
                </span>
                {INK_NAMES[one]}
                {one === color && (
                  <span className="absolute -top-1 -right-1 flex size-9 items-center justify-center rounded-full bg-dunno-ink text-dunno-page">
                    <TickIcon className="size-5" />
                  </span>
                )}
              </button>
            ))}
          </div>
          {children && <div className="mt-6 dunno-wide:mt-1">{children}</div>}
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
          <GoIcon className="size-9 shrink-0 sm:size-12" />
        </GoButton>
      </Floor>
    </div>
  );
}
