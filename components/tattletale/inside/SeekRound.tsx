"use client";

import { useEffect, useRef, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import { thingOf } from "@/lib/tattletale/inside/session";
import type { Seen } from "@/lib/tattletale/inside/types";
import { useCaption, useTattleSound } from "../audio/useTattleSound";
import { tattleDisplay, tattleText } from "../fonts";
import { DISPLAY, MAIN, SHADE } from "../ui/style";
import type { Exposure } from "./engine/booth";
import type { Play } from "./engine/play";
import type { Moment, Stage, View } from "./engine/Stage";
import Circled from "./ui/Circled";
import Hint from "./ui/Hint";
import Poker from "./ui/Poker";
import { useAlbum } from "./useAlbum";
import { useKeys } from "./useKeys";
import { useStage } from "./useStage";
import { useView } from "./useView";

interface SeekRoundProps {
  play: Play;
  /** Another one, once this is over. */
  onAgain: () => void;
}

const LATE = 0.15;

/** A round for whoever seeks: through your eyes, or the dark house outside. */
export default function SeekRound({ play, onAgain }: SeekRoundProps) {
  const [seen, setSeen] = useState<Seen>(play.seen);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useTattleSound();
  const caption = useCaption();
  const { album, learn } = useAlbum();
  const [view, setView] = useView("seek");
  const [canPoke, setCanPoke] = useState(false);
  const [end, setEnd] = useState<Exposure | null>(null);
  const moment = useRef<(m: Moment) => void>(() => undefined);
  const frame = useRef<(s: Stage, dt: number) => void>(() => undefined);
  const late = useRef(0);
  const heard = useRef({ n: 0, phase: "", gone: 0 });
  const { stage, booth, isReady, isBroken } = useStage(
    canvas,
    play,
    (m) => moment.current(m),
    (s, dt) => frame.current(s, dt)
  );

  const look = (to: View) => {
    setView(to);
    stage.current?.setView(to);
    sound.noise("cloth", 0, 0.4);
  };
  const poke = () => {
    const t = stage.current?.aimed;
    if (!t) return;
    play.send({ poke: t.key });
    learn("poke");
  };
  const keys = useKeys(stage, {
    peek: () => look(view === "out" ? "eyes" : "out"),
    click: poke,
    other: () => undefined,
    back: () => undefined,
  });

  useEffect(() => {
    if (!isReady) return;
    const s = stage.current!;
    s.setView(view);
    s.orbit.go({ far: 8.6, tilt: 0.72 }, true);
    return createTestHooks("__inside", {
      play,
      stage: s,
      booth: booth.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as it begins
  }, [booth, isReady, play, stage]);

  useEffect(() => {
    moment.current = (m) => {
      if (m.what === "look") learn("turn");
      if (m.what !== "go") return;
      sound.noise(m.isOk ? "tap" : "clack", 0, 0.35);
      if (m.isOk) learn("go");
    };
    frame.current = (s, dt) => {
      const now = play.seen;
      const h = heard.current;
      if (now.phase === "seek") keys(s, dt);
      if (now.phase !== h.phase) {
        h.phase = now.phase;
        h.n = 0;
        if (now.phase === "count") sound.play("count");
        if (now.phase === "seek") sound.play("hunt");
        if (now.phase === "over") {
          const isWon = now.player.role === "seek" && now.player.found > 0;
          sound.play(isWon ? "won" : "lost");
          if (booth.current) {
            const it = now.hiders[0];
            setEnd(booth.current.of(thingOf(now, it.key)));
          }
        }
      }
      if (now.phase === "seek") sound.heat(0.25, 0);
      if (s.walker.input.walk) {
        h.gone += dt;
        if (h.gone > 0.34) {
          h.gone = 0;
          sound.noise("tiptoe", 0, 0.45);
        }
      }
      for (const e of now.happened) {
        if (e.n <= h.n) continue;
        h.n = e.n;
        if (e.what === "poke") sound.noise("poke", 0, 0.9, 0.15);
        if (e.what === "wrong") sound.noise("hm", 0, 0.8);
        if (e.what === "found") sound.noise("giggle", 0, 1);
        if (e.what === "noise") {
          const { x, z, turn } = s.walker.eye;
          const pan = Math.sin(turn - Math.atan2(e.x - x, e.z - z));
          sound.noise("squeak", pan * 0.9, 1);
        }
      }
      late.current += dt;
      if (now.phase === seen.phase && late.current < LATE) return;
      late.current = 0;
      setSeen(now);
      setCanPoke(s.aimed !== null);
    };
  });

  const isWon = seen.player.role === "seek" && seen.player.found > 0;
  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <canvas
        ref={canvas}
        data-ready={isReady}
        data-phase={seen.phase}
        data-testid="inside-canvas"
        className="absolute inset-0 size-full touch-none outline-none"
      />
      {isBroken && <p>This device can&apos;t draw the room.</p>}
      {seen.phase === "seek" && !caption && (
        <Hint
          of={canPoke ? ["go", "turn", "poke"] : ["go", "turn"]}
          known={album.known}
          className="bottom-24 max-md:bottom-32 short:bottom-16"
        />
      )}
      {seen.phase !== "over" && (
        <Poker
          seen={seen}
          view={view}
          canPoke={canPoke}
          onView={look}
          onPoke={poke}
          caption={caption}
        />
      )}
      {seen.phase === "over" && (
        <div
          data-testid="tale"
          data-won={isWon}
          className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-[rgba(8,10,20,.72)] p-6"
        >
          <h2 className={`text-5xl max-sm:text-4xl ${DISPLAY} ${SHADE}`}>
            {isWon ? "Found!" : "They hid too well!"}
          </h2>
          {end && (
            <div className="w-[min(84vw,calc((100dvh-15rem)*1.333))] -rotate-1 bg-[#f6ecd7] p-2.5 pb-8 shadow-[0_18px_50px_rgba(0,0,0,.6)]">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
                <img
                  src={end.picture}
                  alt="Where they were"
                  className="block aspect-4/3 w-full"
                />
                <Circled photo={end} isOn />
              </div>
            </div>
          )}
          <button
            type="button"
            data-testid="next"
            onClick={onAgain}
            className={MAIN}
          >
            Again!
          </button>
        </div>
      )}
    </GameShell>
  );
}
