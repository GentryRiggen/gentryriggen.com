"use client";

import { useLayoutEffect, useRef } from "react";
import { COMEBACKS } from "@/lib/quiz/comeback";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import Drawing from "../ink/Drawing";
import Drawn from "../ink/Drawn";
import { Grass, Ground, LoosePeg } from "../ink/Scenery";
import { DISPLAY, EDGES, HAND } from "../look";
import ReadWords from "../ReadWords";
import { useStray } from "../useStray";
import { splitLead, withoutBack, wordOf, wordsOf } from "./wordOf";

interface GotItProps {
  state: RoundState;
  round: RoundStore;
}

/**
 * A right answer: he swallows his question mark, and out pops what he
 * understood. He writes it on a sheet, and the sheet goes up on the line. It all
 * goes by itself, and a tap anywhere goes on sooner.
 */
export default function GotIt({ state, round }: GotItProps) {
  const { view, reading, finished, isHangingUp } = state;
  const isStray = useStray();
  const sheet = useRef<HTMLDivElement>(null);
  const place = finished === null ? null : (view.line?.[finished] ?? null);
  const doodle = place?.is === "known" ? place.doodle : null;
  const { opener, reason: rest } = splitLead(view.lead ?? "");
  const reason = withoutBack(rest, view.back);
  const back = view.back ? COMEBACKS[view.back] : "";
  const [first, then, last] = wordsOf(
    wordOf(reading, "lead"),
    opener,
    reason,
    back
  );

  useLayoutEffect(() => {
    const box = sheet.current;
    const spot = document.querySelector(`[data-sheet="${finished}"] > path`);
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
        className={`mx-auto flex w-full max-w-5xl flex-1 flex-col dunno-wide:flex-row dunno-wide:items-end dunno-wide:justify-center dunno-wide:gap-16 ${EDGES}`}
      >
        <div className="my-auto flex w-full flex-col items-center gap-5 text-center sm:gap-7 dunno-wide:order-2 dunno-wide:w-auto dunno-wide:max-w-xl dunno-wide:flex-1">
          {finished !== null && (doodle || reason) && (
            <div
              ref={sheet}
              className={
                isHangingUp ? "dunno-pin relative z-10" : "dunno-note relative"
              }
            >
              <div className="relative isolate flex min-h-44 min-w-64 rotate-1 flex-col items-center justify-center gap-2 px-7 py-7 text-dunno-ink sm:min-h-64 sm:min-w-96 sm:px-10">
                <Drawn fill="fill-dunno-page" corner={12} />
                <LoosePeg fill="fill-dunno-body" className="-top-5" />
                {doodle && (
                  <Drawing of={doodle} className="w-24 sm:w-36" pen={4.5} />
                )}
                {reason && (
                  <p
                    className={`${HAND} max-w-md text-[1.7rem] leading-tight sm:text-[2.4rem]`}
                  >
                    <ReadWords text={reason} word={then} />
                  </p>
                )}
              </div>
            </div>
          )}
          <Heading
            as="h2"
            className={`${DISPLAY} text-4xl leading-tight font-extrabold text-dunno-line sm:text-6xl`}
          >
            <ReadWords text={opener} word={first} />
          </Heading>
          {back && (
            <p
              className={`${DISPLAY} relative isolate max-w-lg px-6 py-3 text-xl leading-tight font-bold text-dunno-ink sm:px-8 sm:py-4 sm:text-[1.8rem]`}
            >
              <Drawn fill="fill-dunno-sun" corner={20} />
              <ReadWords text={back} word={last} />
            </p>
          )}
          {finished === null && reason && (
            <p
              className={`${DISPLAY} text-2xl leading-tight font-bold text-dunno-line sm:text-4xl`}
            >
              <ReadWords text={reason} word={then} />
            </p>
          )}
        </div>
        <Dunno
          pose="cheer"
          hair={doodle ?? "bang"}
          isGulping
          className="dunno-jump mx-auto w-36 sm:w-60 dunno-wide:mx-0 dunno-wide:w-56 dunno-low:sm:w-40"
        />
      </div>
      <div className="relative isolate h-(--band) shrink-0">
        <Ground />
        <Grass className="absolute -top-5 left-[6%]" />
        <Grass className="absolute top-6 right-[9%]" />
      </div>
    </div>
  );
}
