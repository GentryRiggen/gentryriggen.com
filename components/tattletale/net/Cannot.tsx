"use client";

import { useRouter } from "next/navigation";
import GameShell from "@/components/game-kit/GameShell";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { tattleDisplay, tattleText } from "../fonts";
import Leave from "../ui/Leave";
import { MAIN, SHADE, TEXT } from "../ui/style";
import Night from "./Night";
import { say } from "./words";

const WORDS = `text-center text-2xl text-balance text-[#fbf0d9] ${TEXT} ${SHADE}`;

/** No wire to be had, or nothing to draw a room with: one line, and out. */
export function Cannot() {
  const router = useRouter();
  return (
    <GameShell
      testId="together"
      className={`bg-[#0b1638] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <Night isDim isLow={false} />
      <div
        className={`absolute inset-0 grid place-items-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <p role="alert" data-testid="cannot" className={WORDS}>
          {say("net-cannot")}
        </p>
      </div>
      <Leave onLeave={() => router.push("/tattletale")} />
    </GameShell>
  );
}

interface BrokenProps {
  /** With the page loaded again they are back in by themselves; but the one
   * who made the game would take it with them. */
  mayRetry: boolean;
}

/** The room was there, or nearly, and can't be drawn: the way out is above. */
export function Broken({ mayRetry }: BrokenProps) {
  return (
    <div
      data-testid="broken"
      className={`absolute inset-0 flex flex-col items-center justify-center gap-6 bg-[#0c0f19] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <p role="alert" className={WORDS}>
        The room won&apos;t open on this one.
      </p>
      {mayRetry && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={MAIN}
        >
          Try again
        </button>
      )}
    </div>
  );
}
