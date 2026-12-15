"use client";

import { useEffect, useState } from "react";
import { FIELD_STORY } from "@/lib/hardpoint/walker/stages";
import { fieldArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface FieldStoryProps {
  /** You climbed in and its eye is lit. */
  onDone: () => void;
}

/** How long the lit eye holds before the first drill. */
const LIT_MS = 1700;

/**
 * The first Play ever (0.29.0): the field where you find your Walker, three
 * lines and one button. Its eye comes on as you climb in. Never shown again.
 */
export default function FieldStory({ onDone }: FieldStoryProps) {
  const [isLit, setIsLit] = useState(false);

  useEffect(() => {
    if (!isLit) return;
    playSound("stamp");
    const timer = window.setTimeout(onDone, LIT_MS);
    return () => window.clearTimeout(timer);
  }, [isLit, onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How you found your Walker"
      data-testid="hp-field"
      data-lit={isLit}
      onClick={isLit ? onDone : undefined}
      className={`fixed inset-0 z-50 touch-manipulation overflow-hidden bg-black text-[#eef2f7] ${SAFE_INSETS}`}
    >
      {/* safe-area-ok: pictures only, they run to the edges */}
      <div aria-hidden="true" className="absolute inset-0">
        {[false, true].map((isOn) => (
          <div
            key={String(isOn)}
            className={`absolute inset-0 ${
              isOn ? (isLit ? "hp-field-lit" : "opacity-0") : ""
            }`}
          >
            <Picture
              src={fieldArt(false, isOn)}
              width={1170}
              height={2532}
              isLazy
              className="absolute inset-0 h-full w-full object-cover object-[50%_62%] landscape:hidden"
            />
            <Picture
              src={fieldArt(true, isOn)}
              width={2048}
              height={1536}
              isLazy
              className="absolute inset-0 h-full w-full object-cover object-[50%_70%] portrait:hidden"
            />
          </div>
        ))}
      </div>
      <div className="relative flex h-full flex-col justify-between p-6 hp-big:p-12">
        <div
          className={`max-w-xl space-y-4 pt-6 transition-opacity duration-500 hp-big:space-y-6 landscape:max-w-[80%] landscape:space-y-3 landscape:pt-2 ${
            isLit ? "opacity-0" : ""
          }`}
        >
          {FIELD_STORY.map((line, i) => (
            <p
              key={line}
              className={`hp-field-line text-xl leading-snug font-medium text-balance hp-big:text-3xl ${
                ["", "[animation-delay:1.1s]", "[animation-delay:2.4s]"][i]
              }`}
            >
              {line}
            </p>
          ))}
        </div>
        <button
          type="button"
          data-testid="hp-field-go"
          disabled={isLit}
          onClick={() => setIsLit(true)}
          className={`${AMBER_BUTTON} ${DISPLAY} mx-auto min-h-14 w-full max-w-md text-2xl font-bold transition-opacity duration-300 hp-big:min-h-16 hp-big:text-3xl ${
            isLit ? "opacity-0" : ""
          }`}
        >
          Climb in
        </button>
      </div>
    </div>
  );
}
