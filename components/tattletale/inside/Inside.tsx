"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { createTestHooks, TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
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

const newPlay = (place: string | null, isSeek: boolean): Play =>
  new (isSeek ? SoloSeek : Solo)({
    room: place ?? asked("room") ?? "gran",
    seed: Number(asked("seed") ?? Math.floor(Math.random() * 2 ** 31)),
    hand: asked("things")?.split(",") as KindId[] | undefined,
  });

/**
 * Gran looks for you, or with `?side=seek` on the address you for her, in
 * `?place=`. Asked of the router: as this comes up, `location` is still where
 * you were. `?seek` is how it was written once.
 */
function Rounds() {
  const q = useSearchParams();
  const place = q.get("place");
  const isSeek = q.get("side") === "seek" || q.has("seek");
  const [play, setPlay] = useState(() => newPlay(place, isSeek));
  const router = useRouter();
  // A new version is offered on the title, where this leads back to.
  useGameUpdate("tattletale", {
    saveNow: () => undefined,
    version: TATTLETALE_VERSION,
  });
  return (
    <Round
      play={play}
      onAgain={() => setPlay(newPlay(place, isSeek))}
      onLeave={() => router.push("/tattletale")}
    />
  );
}

/** Who stands in the title's pictures: scripts/tattletale-pictures.mjs. */
const PICTURE_MODULES = {
  kid: () => import("../puppets/kid"),
  craft: () => import("../craft/mesh"),
};

/** A real room, and a round in it: you hide, or you seek. */
export default function Inside() {
  useEffect(() => createTestHooks("__pictures", PICTURE_MODULES), []);
  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <Suspense>
        <Rounds />
      </Suspense>
    </GameShell>
  );
}
