"use client";

import { useEffect, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { FIELD_STORY } from "@/lib/hardpoint/walker/stages";
import { fieldArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import { paced } from "@/lib/hardpoint/voice/pace";
import { useBeats } from "../cinema/useBeats";
import { AMBER_BUTTON, DISPLAY, SAFE_INSETS } from "../styles";

interface FieldStoryProps {
  /** You climbed in and its eye is lit. */
  onDone: () => void;
}

/** How long the lit eye holds before the first drill. */
const LIT_MS = 1700;
/** How long each line has before the next comes. */
const LINE_MS = [1100, 1300, 900] as const;

/**
 * The first Play ever (0.29.0): the field where you find your Walker, three
 * lines and one button. Its eye comes on as you climb in. Never shown again.
 * Its beats (0.64.0): a tap anywhere but on the button brings the next line
 * at once, or ends the lit eye; climbing in is only ever the button.
 */
export default function FieldStory({ onDone }: FieldStoryProps) {
  const scene = useRef<HTMLDivElement>(null);
  const beats = useBeats(
    [
      ...FIELD_STORY.map((_, i) => ({
        id: `line${i}`,
        ms: paced(LINE_MS[i] ?? LINE_MS[0]),
        isLine: true,
      })),
      { id: "climb", isHeld: true },
      { id: "lit", ms: LIT_MS },
    ],
    { onEnd: onDone, root: scene }
  );
  const isLit = beats.has("lit");
  const { shown } = beats;
  const isReduced = usePrefersReducedMotion();

  // Nothing fades in with less motion: each line is out as it comes.
  useEffect(() => {
    if (isReduced) FIELD_STORY.forEach((_, i) => shown(`line${i}`));
  }, [isReduced, shown]);

  useEffect(() => {
    if (isLit) playSound("stamp");
  }, [isLit]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="How you found your Walker"
      data-testid="hp-field"
      data-lit={isLit}
      data-beat-at={beats.id}
      ref={scene}
      onClick={beats.onClick}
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
              data-beat={`line${i}`}
              onAnimationEnd={() => shown(`line${i}`)}
              className={`text-xl leading-snug font-medium text-balance hp-big:text-3xl ${
                beats.has(`line${i}`) ? "hp-field-line" : "invisible"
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
          onClick={() => beats.go("lit")}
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
