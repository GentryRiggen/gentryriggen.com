"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { useGameUpdate } from "@/components/game-kit/useGameUpdate";
import { TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import type { KindId } from "@/lib/tattletale/inside/types";
import { TATTLETALE_VERSION } from "@/lib/tattletale/version";
import { tattleDisplay, tattleText } from "../fonts";
import { type Play, Solo, SoloSeek } from "./engine/play";
import Round from "./Round";

/** A test, or a look at one thing, says what there is to be. */
const asked = (name: string): string | undefined =>
  TEST_HOOKS_ENABLED
    ? (new URLSearchParams(location.search).get(name) ?? undefined)
    : undefined;

/** Where, by the name of the place: `?place=`. */
const where = (): string =>
  new URLSearchParams(location.search).get("place") ?? asked("room") ?? "gran";

const newPlay = (isSeek: boolean): Play =>
  new (isSeek ? SoloSeek : Solo)({
    room: where(),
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

const never = () => () => undefined;

/** You hide and Gran seeks; with `?seek` on the address it is your turn. */
export default function Inside() {
  const side = useSyncExternalStore(
    never,
    () =>
      new URLSearchParams(location.search).has("seek")
        ? ("seek" as const)
        : ("hide" as const),
    () => null
  );
  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      {side && <Rounds isSeek={side === "seek"} />}
    </GameShell>
  );
}
