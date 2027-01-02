"use client";

import { useEffect, useRef, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { createTestHooks, TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { thingOf } from "@/lib/tattletale/inside/session";
import type { Hider } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/types";
import { useTattleSound } from "../audio/useTattleSound";
import { tattleDisplay, tattleText } from "../fonts";
import { KEY, KEY_WORD, MAIN, THREAD } from "../ui/style";
import { Solo } from "./engine/play";
import type { Moment } from "./engine/Stage";
import Dial from "./ui/Dial";
import Nudge from "./ui/Nudge";
import Row from "./ui/Row";
import { PeekSign } from "./ui/signs";
import { useStage } from "./useStage";

/** A test, or a look at one thing, says what there is to be. */
const handAsked = (): KindId[] | undefined =>
  TEST_HOOKS_ENABLED && typeof location === "object"
    ? (new URLSearchParams(location.search)
        .get("things")
        ?.split(",") as KindId[])
    : undefined;

const newPlay = () =>
  new Solo({
    room: "plain",
    seed: Math.floor(Math.random() * 2 ** 31),
    hand: handAsked(),
  });

/** One round inside: you, a room, and by and by Gran. */
export default function Inside() {
  const [play] = useState(newPlay);
  const me = play.seen.player as Hider;
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useTattleSound();
  const [as, setAs] = useState<KindId>(() => thingOf(play.seen, me.key).kind);
  const moment = useRef<(m: Moment) => void>(() => undefined);
  const [isPeeking, setIsPeeking] = useState(false);
  const { stage, booth, isReady, isBroken, own } = useStage(
    canvas,
    play,
    me.key,
    (m) => moment.current(m)
  );

  useEffect(() => {
    let slid = 0;
    moment.current = (m: Moment) => {
      if (m.what === "land") sound.noise("put", 0, 0.35 + m.hard * 0.5);
      if (m.what === "click") sound.noise("tap", 0, 0.25);
      if (m.what === "slide" && performance.now() - slid > 130) {
        slid = performance.now();
        sound.noise("shuffle", 0, Math.min(0.5, 0.1 + m.speed * 0.25));
      }
    };
    if (!isReady) return;
    return createTestHooks("__inside", {
      play,
      stage: stage.current,
      booth: booth.current,
    });
  }, [booth, isReady, play, sound, stage]);

  const be = (kind: KindId) => {
    stage.current?.be(kind);
    setAs(kind);
    sound.noise("fold", 0, 0.8);
  };
  const peek = () => {
    stage.current?.setMode(isPeeking ? "place" : "peek");
    setIsPeeking(!isPeeking);
    sound.noise("cloth", 0, 0.5);
  };

  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <canvas
        ref={canvas}
        data-ready={isReady}
        data-testid="inside-canvas"
        className="absolute inset-0 size-full touch-none outline-none"
      />
      {isBroken && <p>This device can&apos;t draw the room.</p>}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 max-md:flex-wrap ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <Nudge onNudge={(x, y) => stage.current?.nudge(x, y)} />
        <div className="max-md:order-first max-md:flex max-md:basis-full max-md:justify-center">
          <Row own={own} as={as} onBe={be} />
        </div>
        <div className="flex flex-col items-end gap-2">
          <button
            type="button"
            data-testid="peek"
            aria-pressed={isPeeking}
            onClick={peek}
            className={`${KEY} pointer-events-auto`}
          >
            <PeekSign className="size-8" />
            <span className={KEY_WORD}>Peek</span>
            {isPeeking && <span className={THREAD} />}
          </button>
          <button type="button" className={MAIN}>
            Click!
          </button>
          <Dial
            onGrip={(isOn) => stage.current?.grip(isOn)}
            onTurn={(by) => stage.current?.turnBy(by)}
          />
        </div>
      </div>
    </GameShell>
  );
}
