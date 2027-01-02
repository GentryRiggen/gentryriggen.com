"use client";

import { useRef, useState } from "react";
import type { Round, RoundEvent, Sort } from "@/lib/tattletale/types";
import { isHid } from "@/lib/tattletale/kid";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import type { HouseCue } from "@/lib/tattletale/voice/script";
import type { TattleSound } from "./audio/tattleSound";
import { told } from "./options";

/**
 * How to play, a line at a time, the first times it is any use; never again
 * once it has been done.
 */
type How = Extract<HouseCue, `how-${string}`>;

/** What you can do with yourself in a room: each is said once, ever. */
const BY_HAND = ["how-slide", "how-turn"] as const;

const STAYS = 5200;
const WAITS = 3300;
/** A hint is let go after this many showings, done or not. */
const TRIES = 2;

export function useHints(sound: TattleSound) {
  const [hint, setHint] = useState<How | null>(null);
  const now = useRef<How | null>(null);
  const timer = useRef(0);
  const shown = useRef(new Map<How, number>());
  const sort = useRef<Sort>("things");

  const isByHand = (how: How | null) =>
    (BY_HAND as readonly (How | null)[]).includes(how);

  function put(how: How | null): void {
    window.clearTimeout(timer.current);
    now.current = how;
    setHint(how);
    if (how)
      timer.current = window.setTimeout(() => {
        put(null);
        // It was there for all of its time: that was the once.
        if (isByHand(how)) done(how);
        // What you have, and then what to do with it.
        if (how === "how-pocket") offer("how-drag");
        else if (how === "how-be") offer("how-hide");
        // Nothing to do but wait: that is when to have a closer look.
        else if (how === "how-still") offer("how-room");
      }, STAYS);
  }
  function offer(how: How, isLoud = true): void {
    const times = shown.current.get(how) ?? 0;
    if (times >= TRIES || told.get().includes(how) || now.current === how)
      return;
    shown.current.set(how, times + 1);
    put(how);
    if (isLoud) sound.say(how);
  }
  const done = (how: How) => {
    if (!told.get().includes(how)) told.set([...told.get(), how]);
    if (now.current === how) put(null);
  };

  return {
    hint,
    clear: () => put(null),
    /** You are looking round; nobody is counting. */
    plan(as: Sort) {
      sort.current = as;
      shown.current.clear();
      put(null);
      // Once the night's own words have gone.
      const first = as === "hiding" ? "how-hiding" : "how-pocket";
      timer.current = window.setTimeout(() => offer(first), WAITS);
    },
    /** Something was looked at: that is how it is done. */
    looked() {
      if (told.get().includes("how-look")) return;
      done("how-look");
      if (sort.current === "hiding") return;
      done("how-pocket");
      timer.current = window.setTimeout(() => offer("how-drag"), WAITS);
    },
    /** One of the ten was put somewhere, and nobody is counting yet. */
    wished() {
      done("how-pocket");
      done("how-drag");
    },
    begin(rounds: number, isPlanned: boolean, as: Sort) {
      sort.current = as;
      done("how-look");
      done(as === "hiding" ? "how-hiding" : "how-pocket");
      // They are on their way to be it already.
      if (isPlanned) return;
      const first = as === "hiding" ? "how-hide" : "how-be";
      if (!told.get().includes(first)) offer(first);
      else if (rounds > 1)
        timer.current = window.setTimeout(() => offer("how-walk", false), 900);
    },
    /**
     * Each picture, in your room: whether you can be moved by hand just now,
     * with nobody about, and whether you are. Hints wait for each other here.
     */
    byHand(can: boolean, is: "slide" | "turn" | null) {
      if (is) done(`how-${is}`);
      if (!can) {
        if (isByHand(now.current)) put(null);
        return;
      }
      if (now.current || sound.isSpeaking) return;
      const next = BY_HAND.find((how) => !told.get().includes(how));
      if (!next) return;
      put(next);
      sound.say(next);
    },
    /** Into your room: that is how it is done. */
    wentIn: () => done("how-room"),
    hear(events: readonly RoundEvent[], r: Round) {
      for (const e of events) {
        if (e.is === "lift") offer("how-put");
        else if (e.is === "put") done("how-put");
        else if (e.is === "fold" && e.kind) {
          done("how-be");
          if (r.finds > 0) done("how-next");
          offer("how-still");
        } else if (e.is === "hid") {
          done("how-be");
          done("how-hide");
          offer("how-still");
        } else if (e.is === "hunt") {
          done("how-still");
          if (!isHid(r)) offer(r.sort === "hiding" ? "how-hide" : "how-be");
          else if (!shown.current.has("how-room")) offer("how-room");
        } else if (e.is === "gasp") offer("how-run");
        else if (e.is === "lost" || e.is === "tag") {
          // Only if it was one of the ten that she found.
          if (r.pocket.some((o) => o.isUsed)) offer("how-next");
        } else if (e.is === "chime") offer(HOUSE_WORDS[r.house.id].runHome);
        else if (e.is === "heel") {
          // Only once there is something of you to slide.
          if (r.kid.as) offer("how-sea");
        } else if (e.is === "step" && e.who === "kid" && e.gait === "run")
          done("how-walk");
        else if (e.is === "over") {
          if (e.how === "home") done(HOUSE_WORDS[r.house.id].runHome);
          put(null);
        }
      }
    },
  };
}
