"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { createTestHooks, TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { placeOf } from "@/lib/tattletale/inside/places";
import {
  hidden,
  parseSeekings,
  SEEKING_KEY,
  seekingIn,
  type Seekings,
  sought,
} from "@/lib/tattletale/inside/seeking";
import type { KindId } from "@/lib/tattletale/inside/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { tattleDisplay, tattleText } from "../fonts";
import { type Play, Solo, SoloSeek } from "./engine/play";
import Round from "./Round";

/** A test, or a look at one thing, says what there is to be. */
const asked = (name: string): string | undefined =>
  TEST_HOOKS_ENABLED && typeof location === "object"
    ? (new URLSearchParams(location.search).get(name) ?? undefined)
    : undefined;

const readSeekings = (): Seekings => {
  try {
    return parseSeekings(localStorage.getItem(SEEKING_KEY));
  } catch {
    return {};
  }
};
/** Looked up again each time: another tab may have played. */
function changeSeekings(change: (all: Seekings) => Seekings): void {
  try {
    localStorage.setItem(SEEKING_KEY, JSON.stringify(change(readSeekings())));
  } catch {
    // Full, or not allowed: then it is always as good as at first.
  }
}

function newPlay(place: string | null, isSeek: boolean): Play {
  const setup = {
    room: place ?? asked("room") ?? "gran",
    seed: Number(asked("seed") ?? Math.floor(Math.random() * 2 ** 31)),
    hand: asked("things")?.split(",") as KindId[] | undefined,
  };
  if (!isSeek) return new Solo(setup);
  const { id } = placeOf(setup.room);
  return new SoloSeek({
    ...setup,
    seeking: seekingIn(readSeekings(), id),
    onOver: (isFound) => changeSeekings((all) => sought(all, id, isFound)),
  });
}

/**
 * Gran looks for you, or with `?side=seek` on the address you for her, in
 * `?place=`. Asked of the router: as this comes up, `location` is still where
 * you were. `?seek` is how it was written once.
 */
function Rounds() {
  const q = useSearchParams();
  const place = q.get("place");
  const [{ isSeek, play }, setRound] = useState(() => {
    const isSeek = q.get("side") === "seek" || q.has("seek");
    return { isSeek, play: newPlay(place, isSeek) };
  });
  /** The same place again: that side of it. */
  const begin = (isSeek: boolean) =>
    setRound({ isSeek, play: newPlay(place, isSeek) });
  const router = useRouter();
  useEffect(() => {
    if (!(play instanceof SoloSeek)) return;
    const { id } = placeOf(play.seen.room);
    changeSeekings((all) => hidden(all, id, play.hid));
  }, [play]);
  // A new version is offered on the title, where this leads back to.
  useGameUpdate("tattletale", {
    saveNow: () => undefined,
    version: TATTLETALE_VERSION,
  });
  return (
    <Round
      play={play}
      onAgain={() => begin(isSeek)}
      onOther={() => begin(!isSeek)}
      onLeave={() => router.push("/tattletale")}
    />
  );
}

/** Who stands in the title's pictures: scripts/tattletale-pictures.mjs. */
const PICTURE_MODULES = {
  kid: () => import("../puppets/kid"),
  craft: () => import("../craft/mesh"),
};

const never = () => () => undefined;

/** A real room, and a round in it: you hide, or you seek. */
export default function Inside() {
  // No two rounds are the same, so there is none until it is played.
  const isHere = useSyncExternalStore(
    never,
    () => true,
    () => false
  );
  useEffect(() => createTestHooks("__pictures", PICTURE_MODULES), []);
  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <Suspense>{isHere && <Rounds />}</Suspense>
    </GameShell>
  );
}
