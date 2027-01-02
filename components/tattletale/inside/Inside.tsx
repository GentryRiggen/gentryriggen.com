"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { createTestHooks, TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import type { KindId } from "@/lib/tattletale/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { tattleDisplay, tattleText } from "../fonts";
import { type Play, Solo, SoloSeek } from "./engine/play";
import Round from "./Round";

/** A test, or a look at one thing, says what there is to be. */
const asked = (name: string): string | undefined =>
  TEST_HOOKS_ENABLED
    ? (new URLSearchParams(location.search).get(name) ?? undefined)
    : undefined;

const newPlay = (isSeek: boolean): Play =>
  new (isSeek ? SoloSeek : Solo)({
    room: asked("room") ?? "real",
    seed: Number(asked("seed") ?? Math.floor(Math.random() * 2 ** 31)),
    hand: asked("things")?.split(",") as KindId[] | undefined,
  });

function Rounds({ isSeek }: { isSeek: boolean }) {
  const [play, setPlay] = useState(() => newPlay(isSeek));
  const router = useRouter();
  // A new version is offered on the title, where this leads back to.
  useGameUpdate("tattletale", {
    saveNow: () => undefined,
    version: TATTLETALE_VERSION,
  });
  return (
    <Round
      play={play}
      onAgain={() => setPlay(newPlay(isSeek))}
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

/** Gran looks for you, or with `?side=seek` on the address you for her. */
export default function Inside() {
  const side = useSyncExternalStore(
    never,
    () => {
      const q = new URLSearchParams(location.search);
      // `?seek` is how it was written once.
      return q.get("side") === "seek" || q.has("seek") ? "seek" : "hide";
    },
    () => null
  );
  useEffect(() => createTestHooks("__pictures", PICTURE_MODULES), []);
  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      {side && <Rounds isSeek={side === "seek"} />}
    </GameShell>
  );
}
