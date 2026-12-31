"use client";

import { useLayoutEffect, useRef } from "react";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import Drawing from "../ink/Drawing";
import Panel from "../ink/Panel";
import { DISPLAY, EDGES } from "../look";
import ReadWords from "../ReadWords";
import { useStray } from "../useStray";
import { splitLead, splitReason, wordOf, wordsOf } from "./wordOf";

interface GotItProps {
  state: RoundState;
  round: RoundStore;
}

/**
 * A right answer: the question mark goes, and in its place comes what Dunno has
 * learned. That goes on a card, and the card goes up to its place in the row. It
 * all goes by itself, and a tap anywhere goes on sooner.
 */
export default function GotIt({ state, round }: GotItProps) {
  const { view, reading, finished, isHangingUp } = state;
  const isStray = useStray();
  const sheet = useRef<HTMLDivElement>(null);
  const place = finished === null ? null : (view.line?.[finished] ?? null);
  const doodle = place?.is === "known" ? place.doodle : null;
  const { opener, reason: rest } = splitLead(view.lead ?? "");
  const { reason, praise } = splitReason(rest, view.back);
  const [first, then, last] = wordsOf(
    wordOf(reading, "lead"),
    opener,
    reason,
    praise
  );

  useLayoutEffect(() => {
    const box = sheet.current;
    const spot = document.querySelector(`[data-sheet="${finished}"]`);
    if (!isHangingUp || !box || !spot) return;
    const from = box.getBoundingClientRect();
    const to = spot.getBoundingClientRect();
    box.style.setProperty("--pin-x", `${to.left - from.left}px`);
    box.style.setProperty("--pin-y", `${to.top - from.top}px`);
    box.style.setProperty(
      "--pin-size",
      String(from.width ? to.width / from.width : 0)
    );
  }, [isHangingUp, finished]);

  return (
    <div className="relative isolate flex flex-1 flex-col">
      <button
        type="button"
        aria-label="Go on"
        onClick={() => {
          if (!isStray()) round.goOn();
        }}
        className="absolute inset-0 z-20 touch-manipulation outline-none"
      />
      <div
        className={`mx-auto flex w-full max-w-5xl flex-1 flex-col pb-(--floor) dunno-wide:flex-row dunno-wide:items-center dunno-wide:justify-center dunno-wide:gap-16 ${EDGES}`}
      >
        <div className="my-auto flex w-full flex-col items-center gap-5 text-center sm:gap-7 dunno-wide:order-2 dunno-wide:my-0 dunno-wide:w-auto dunno-wide:max-w-xl dunno-wide:flex-1">
          {finished !== null && (doodle || reason) && (
            <div
              ref={sheet}
              className={
                isHangingUp ? "dunno-pin relative z-10" : "dunno-note relative"
              }
            >
              <div className="relative isolate flex min-w-64 flex-col items-center justify-center gap-4 px-7 py-7 text-dunno-ink sm:min-w-96 sm:gap-5 sm:px-10 sm:py-10 dunno-low:sm:py-6">
                <Panel />
                {doodle && (
                  <Drawing
                    of={doodle}
                    className="w-20 sm:w-32 dunno-low:sm:w-20"
                    pen={4}
                  />
                )}
                {reason && (
                  <p
                    className={`${DISPLAY} max-w-md text-[1.4rem] leading-snug font-medium sm:text-[1.9rem]`}
                  >
                    <ReadWords text={reason} word={then} />
                  </p>
                )}
              </div>
            </div>
          )}
          <Heading
            as="h2"
            className={`${DISPLAY} text-4xl leading-tight font-semibold tracking-tight text-dunno-ink sm:text-6xl`}
          >
            <ReadWords text={opener} word={first} />
          </Heading>
          {praise && (
            <p
              className={`${DISPLAY} relative isolate max-w-lg px-6 py-3 text-xl leading-tight font-bold text-dunno-ink sm:px-8 sm:py-4 sm:text-[1.8rem]`}
            >
              <Panel fill="bg-dunno-sun" line="none" />
              <ReadWords text={praise} word={last} />
            </p>
          )}
          {finished === null && reason && (
            <p
              className={`${DISPLAY} text-2xl leading-tight font-bold text-dunno-ink sm:text-4xl`}
            >
              <ReadWords text={reason} word={then} />
            </p>
          )}
        </div>
        <Dunno
          pose="cheer"
          hair="bang"
          isGulping
          className="dunno-jump mx-auto mb-10 w-28 sm:mb-16 sm:w-44 dunno-wide:m-0 dunno-wide:w-48 dunno-low:sm:w-32"
        />
      </div>
    </div>
  );
}
