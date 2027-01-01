"use client";

import { useRef, useState } from "react";
import type { Round, RoundEvent } from "@/lib/tattletale/types";
import type { HouseCue } from "@/lib/tattletale/voice/script";
import type { TattleSound } from "./audio/tattleSound";
import { told } from "./options";

/**
 * How to play, a line at a time, the first times it is any use; never again
 * once it has been done.
 */
type How = Extract<HouseCue, `how-${string}`>;

const STAYS = 5200;
const WAITS = 3300;
/** A hint is let go after this many showings, done or not. */
const TRIES = 2;

export function useHints(sound: TattleSound) {
  const [hint, setHint] = useState<How | null>(null);
  const now = useRef<How | null>(null);
  const timer = useRef(0);
  const shown = useRef(new Map<How, number>());

  const put = (how: How | null) => {
    window.clearTimeout(timer.current);
    now.current = how;
    setHint(how);
    if (how) timer.current = window.setTimeout(() => put(null), STAYS);
  };
  const offer = (how: How, isLoud = true) => {
    const times = shown.current.get(how) ?? 0;
    if (times >= TRIES || told.get().includes(how) || now.current === how)
      return;
    shown.current.set(how, times + 1);
    put(how);
    if (isLoud) sound.say(how);
  };
  const done = (how: How) => {
    if (!told.get().includes(how)) told.set([...told.get(), how]);
    if (now.current === how) put(null);
  };

  return {
    hint,
    clear: () => put(null),
    /** You are looking round; nobody is counting. */
    plan() {
      shown.current.clear();
      put(null);
      // Once the night's own words have gone.
      timer.current = window.setTimeout(() => offer("how-look"), WAITS);
    },
    /** Something was looked at: that is how it is done. */
    looked() {
      if (told.get().includes("how-look")) return;
      done("how-look");
      timer.current = window.setTimeout(() => offer("how-ready"), WAITS * 1.6);
    },
    begin(rounds: number) {
      done("how-look");
      done("how-ready");
      if (!told.get().includes("how-become")) offer("how-become");
      else if (rounds > 1)
        timer.current = window.setTimeout(() => offer("how-walk", false), 900);
    },
    hear(events: readonly RoundEvent[], r: Round) {
      for (const e of events) {
        if (e.is === "lift") {
          done("how-carry");
          offer("how-put");
        } else if (e.is === "put") {
          done("how-put");
          if (!r.gran.mind.marks.every((m) => m.key !== e.key))
            offer("how-gap");
        } else if (e.is === "fold" && e.kind) {
          done("how-become");
          if (r.things.some((t) => t.isTouched)) done("how-gap");
          offer("how-still");
        } else if (e.is === "fold") done("how-out");
        else if (e.is === "hunt") {
          done("how-still");
          if (!r.kid.as && !r.kid.spot) offer("how-become");
        } else if (e.is === "gasp" && r.hasHid) offer("how-run");
        else if (e.is === "chime" && !r.wasFound) offer("how-clock");
        else if (e.is === "step" && e.who === "kid" && e.gait === "run")
          done("how-walk");
        else if (e.is === "over") {
          if (e.how === "home") done("how-run");
          if (e.how === "home") done("how-clock");
          put(null);
        }
      }
      const { kid } = r;
      const isHid = kid.as !== null || kid.spot !== null;
      if (r.phase === "hunt" && isHid && kid.isHolding && kid.giggle > 0.25)
        done("how-hold");
    },
    /** Each picture: what can't wait for an event. */
    watch(r: Round) {
      const { kid } = r;
      if (
        r.phase === "hunt" &&
        (kid.as || kid.spot) &&
        kid.giggle > 0.35 &&
        !kid.isHolding
      )
        offer("how-hold");
    },
  };
}
