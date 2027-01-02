"use client";

import { useEffect, useRef, useState } from "react";
import GameShell from "@/components/game-kit/GameShell";
import { createTestHooks, TEST_HOOKS_ENABLED } from "@/lib/game-kit/testHooks";
import { thingOf } from "@/lib/tattletale/inside/session";
import type { Hider, Seen } from "@/lib/tattletale/inside/types";
import type { KindId } from "@/lib/tattletale/types";
import { useCaption, useTattleSound } from "../audio/useTattleSound";
import { tattleDisplay, tattleText } from "../fonts";
import type { Exposure, Photo } from "./engine/booth";
import { Solo } from "./engine/play";
import type { Moment, Stage, View } from "./engine/Stage";
import AlbumBook from "./ui/AlbumBook";
import Hint from "./ui/Hint";
import Hunt from "./ui/Hunt";
import Placing from "./ui/Placing";
import Print, { type Beat } from "./ui/Print";
import Row from "./ui/Row";
import Tale from "./ui/Tale";
import { useAlbum } from "./useAlbum";
import { useHeard } from "./useHeard";
import { useKeys } from "./useKeys";
import { useStage } from "./useStage";
import { useView } from "./useView";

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

interface Taken {
  photo: Photo;
  kind: KindId;
  isBest: boolean;
  isOld: boolean;
}
/** How white it goes: the picture is made while nothing else can be seen. */
type Flash = "off" | "on" | "fading";

const kindNow = (seen: Seen) => thingOf(seen, (seen.player as Hider).key).kind;
/** What the screen shows of a round changes this often, and no oftener. */
const LATE = 0.25;

/** Rounds inside: you, a room, Gran's camera, and then Gran. */
export default function HideRound() {
  const [play, setPlay] = useState(newPlay);
  const [seen, setSeen] = useState<Seen>(play.seen);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useTattleSound();
  const caption = useCaption();
  const { album, offer, learn } = useAlbum();
  const [view, setView] = useView("hide");
  const [as, setAs] = useState<KindId>(() => kindNow(play.seen));
  const moment = useRef<(m: Moment) => void>(() => undefined);
  const frame = useRef<(s: Stage, dt: number) => void>(() => undefined);
  const late = useRef(0);
  const facing = useRef<number | null>(null);
  const [isPeeking, setIsPeeking] = useState(false);
  const [isRowOpen, setIsRowOpen] = useState(true);
  const [isAlbumOpen, setIsAlbumOpen] = useState(false);
  const [flash, setFlash] = useState<Flash>("off");
  const [taken, setTaken] = useState<Taken | null>(null);
  /** This round's photos, the newest first. */
  const [photos, setPhotos] = useState<Taken[]>([]);
  const [close, setClose] = useState<Exposure | null>(null);
  const { stage, booth, isReady, isBroken, own } = useStage(
    canvas,
    play,
    (m) => moment.current(m),
    (s, dt) => frame.current(s, dt)
  );
  const hear = useHeard(sound);

  useEffect(() => {
    let slid = 0;
    moment.current = (m: Moment) => {
      if (m.what === "land") sound.noise("put", 0, 0.35 + m.hard * 0.5);
      if (m.what === "look" && seen.phase === "hide") learn("look");
      if (m.what === "click") sound.noise("tap", 0, 0.25);
      if (m.what === "slide" && performance.now() - slid > 130) {
        slid = performance.now();
        setIsRowOpen(false);
        sound.noise("shuffle", 0, Math.min(0.5, 0.1 + m.speed * 0.25));
        learn("drag");
      }
    };
    if (!isReady) return;
    return createTestHooks("__inside", {
      play,
      stage: stage.current,
      booth: booth.current,
    });
  }, [booth, isReady, learn, play, seen.phase, sound, stage]);

  const { phase } = seen;
  const isPlacing =
    phase === "hide" && taken === null && flash !== "on" && !isAlbumOpen;
  const isHunt = phase === "count" || phase === "seek";

  const be = (kind: KindId) => {
    stage.current?.be(kind);
    setAs(kind);
    setIsRowOpen(false);
    sound.noise("fold", 0, 0.8);
  };
  const other = (by: 1 | -1) => {
    if (!isPlacing) return;
    const all = seen.hand;
    be(all[(all.indexOf(as) + by + all.length) % all.length]);
  };
  const peek = (isOn = !isPeeking) => {
    if (!isPlacing || isOn === isPeeking) return;
    stage.current?.setMode(isOn ? "peek" : "place");
    setIsPeeking(isOn);
    sound.noise("cloth", 0, 0.5);
  };
  const click = () => {
    if (!isPlacing || !booth.current) return;
    setFlash("on");
    learn("click");
    setIsPeeking(false);
    setIsRowOpen(false);
    sound.noise("clack", 0, 1);
    sound.noise("lift", 0, 0.7, 0.07);
    // The white is up before the picture is made, so nobody sees it wait.
    window.setTimeout(() => {
      const photo = booth.current?.take();
      if (!photo) return;
      stage.current?.setMode("still");
      play.send({ mark: photo.mark });
      const kind = stage.current?.hand.kind ?? as;
      const isBest = offer(kind, photo.mark, photo.small);
      const now = { photo, kind, isBest, isOld: false };
      setTaken(now);
      setPhotos((all) => [now, ...all].slice(0, 4));
      setFlash("fading");
    }, 60);
  };
  const again = () => {
    setTaken(null);
    setFlash("off");
    stage.current?.setMode("place");
    sound.noise("fold", 0, 0.6);
  };
  const look = (to: View) => {
    setView(to);
    stage.current?.setView(to);
    sound.noise("cloth", 0, 0.4);
  };
  const ready = () => {
    play.send({ isReady: true });
    facing.current = null;
    setTaken(null);
    setFlash("off");
    stage.current?.setMode("watch");
    stage.current?.setView(view);
    // Far enough off to see her come.
    stage.current?.orbit.go({ far: 8.6, tilt: 0.66 });
  };
  const turn = (by: number) => {
    const s = stage.current;
    if (!s || phase !== "seek") return;
    facing.current = (facing.current ?? s.hand.pose.turn) + by;
    play.send({ turn: facing.current });
  };
  const grip = (isOn: boolean) => {
    if (isOn || phase !== "seek") return;
    // Let go, and you stop: whatever was still to come is let go of too.
    facing.current = null;
    if (stage.current) play.send({ turn: stage.current.hand.pose.turn });
  };
  const noise = () => {
    if (phase === "seek") play.send({ isNoisy: true });
  };
  const next = () => {
    const fresh = newPlay();
    setPlay(fresh);
    setSeen(fresh.seen);
    setAs(kindNow(fresh.seen));
    setPhotos([]);
    setClose(null);
    setIsRowOpen(true);
    stage.current?.setView("out");
  };
  const keys = useKeys(stage, {
    peek: () => (isHunt ? look(view === "out" ? "eyes" : "out") : peek()),
    click: () => (isHunt ? noise() : taken && !taken.isOld ? ready() : click()),
    other,
    back: () => {
      if (isAlbumOpen) setIsAlbumOpen(false);
      else if (taken) again();
    },
  });
  useEffect(() => {
    frame.current = (s, dt) => {
      if (!isAlbumOpen) keys(s, dt);
      s.isStaring = play.doing === "stare";
      hear(s, play, dt);
      late.current += dt;
      const now = play.seen;
      if (now.phase !== phase) {
        setSeen(now);
        if (now.phase === "over") {
          const { close: c } = now.player as Hider;
          s.setMode("still");
          if (c && booth.current) setClose(booth.current.from(c.eye));
        }
      } else if (isHunt && late.current > LATE) {
        late.current = 0;
        setSeen(now);
      }
    };
  });

  return (
    <GameShell
      testId="inside"
      className={`bg-[#0c0f19] text-[#fbf0d9] ${tattleDisplay.variable} ${tattleText.variable}`}
    >
      <canvas
        ref={canvas}
        data-ready={isReady}
        data-phase={phase}
        data-testid="inside-canvas"
        className="absolute inset-0 size-full touch-none outline-none"
      />
      {isBroken && <p>This device can&apos;t draw the room.</p>}
      {isPlacing && isReady && (
        <Hint
          of={["drag", "look", "click"]}
          known={album.known}
          className="bottom-36 max-md:bottom-auto max-md:top-[22%] short:bottom-24"
        />
      )}
      {isPlacing && (
        <Placing
          last={photos[0]?.photo ?? null}
          isPeeking={isPeeking}
          onNudge={(x, y) => stage.current?.nudge(x, y)}
          onGrip={(isOn) => stage.current?.grip(isOn)}
          onTurn={(by) => stage.current?.turnBy(by)}
          onPeek={() => peek()}
          onClick={click}
          onLast={() => setTaken({ ...photos[0], isOld: true })}
          onAlbum={() => setIsAlbumOpen(true)}
        >
          <Row
            own={own}
            as={as}
            onBe={be}
            isOpen={isRowOpen}
            onOpen={setIsRowOpen}
          />
        </Placing>
      )}
      {taken && (
        <Print
          photo={taken.photo}
          kind={taken.kind}
          isBest={taken.isBest}
          isOld={taken.isOld}
          before={photos.slice(1).map((p) => p.photo)}
          onBeat={(beat: Beat, n: number) => {
            if (beat === "print") sound.noise("slide", 0, 0.5);
            if (beat === "star") sound.noise("tap", 0, 0.5 + n * 0.1);
            if (beat === "name") {
              sound.noise(n >= 4 ? "chime" : "stamp", 0, 0.8);
              if (n === 1) sound.say("gasp");
              if (n === 5) sound.say("secret");
            }
            if (beat === "ring") sound.noise("shuffle", 0, 0.4);
          }}
          onAgain={again}
          onReady={ready}
        />
      )}
      {isHunt && (
        <Hunt
          stage={stage}
          seen={seen}
          view={view}
          onView={look}
          onTurn={turn}
          onGrip={grip}
          onNoise={noise}
          caption={caption}
        />
      )}
      {phase === "over" && photos[0] && !isAlbumOpen && (
        <Tale
          me={seen.player as Hider}
          photo={photos[0].photo}
          close={close}
          onAgain={next}
          onAlbum={() => setIsAlbumOpen(true)}
        />
      )}
      {isAlbumOpen && (
        <AlbumBook album={album} onClose={() => setIsAlbumOpen(false)} />
      )}
      <div
        aria-hidden="true"
        data-testid="flash"
        className={`pointer-events-none absolute inset-0 bg-[#fffaf0] motion-reduce:bg-[#0c0f19] ${flash === "on" ? "opacity-100" : "opacity-0"} ${flash === "fading" ? "transition-opacity duration-500 ease-out" : ""}`}
      />
    </GameShell>
  );
}
