"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { placeOf } from "@/lib/tattletale/inside/places";
import { thingOf, TOGETHER } from "@/lib/tattletale/inside/session";
import type { Hider, KindId, Seen } from "@/lib/tattletale/inside/types";
import { useCaption, useTattleSound } from "../audio/useTattleSound";
import { SHADE, TEXT } from "../ui/style";
import type { Exposure, Photo } from "./engine/booth";
import type { Play } from "./engine/play";
import type { Moment, Stage } from "./engine/Stage";
import AlbumBook from "./ui/AlbumBook";
import Hint from "./ui/Hint";
import Hunt from "./ui/Hunt";
import Left from "./ui/Left";
import Placing from "./ui/Placing";
import Print, { type Beat } from "./ui/Print";
import Row from "./ui/Row";
import Tale from "./ui/Tale";
import { useAlbum } from "./useAlbum";
import { useHeard } from "./useHeard";
import { useInOut } from "./useInOut";
import { useKeys } from "./useKeys";
import type { Staged } from "./useStage";

export interface HideRoundProps {
  play: Play;
  staged: Staged;
  onAgain: () => void;
  /** The same place again, the other way round: then the end has both. */
  onOther?: () => void;
  ending?: ReactNode;
}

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

/** A round for whoever hides: a place, Gran's camera, and then Gran. */
export default function HideRound({
  play,
  staged,
  onAgain,
  onOther,
  ending,
}: HideRoundProps) {
  const { stage, booth, own, made, listen } = staged;
  // Whoever comes back in the middle of one goes through what they missed.
  const [seen, setSeen] = useState<Seen>(() => ({
    ...play.seen,
    phase: "hide",
  }));
  const sound = useTattleSound();
  const caption = useCaption();
  const { album, offer, learn } = useAlbum();
  const inOut = useInOut(stage, "hide");
  const isIn = inOut.view === "eyes";
  const [as, setAs] = useState<KindId>(() => kindNow(play.seen));
  const late = useRef(0);
  const facing = useRef<number | null>(null);
  const [isPeeking, setIsPeeking] = useState(false);
  const [isRowOpen, setIsRowOpen] = useState(true);
  const [isAlbumOpen, setIsAlbumOpen] = useState(false);
  const [isSet, setIsSet] = useState(false);
  const [flash, setFlash] = useState<Flash>("off");
  const [taken, setTaken] = useState<Taken | null>(null);
  /** This round's photos, the newest first. */
  const [photos, setPhotos] = useState<Taken[]>([]);
  const [last, setLast] = useState<Exposure | null>(null);
  const [close, setClose] = useState<Exposure | null>(null);
  const hear = useHeard(sound);

  const slid = useRef(0);
  const moment = (m: Moment) => {
    if (inOut.hear(m)) {
      sound.noise("cloth", 0, 0.4);
      learn("in");
    }
    if (m.what === "land") sound.noise("put", 0, 0.35 + m.hard * 0.5);
    if (m.what === "look" && phase === "hide") learn("look");
    if (m.what === "click") sound.noise("tap", 0, 0.25);
    if (m.what === "slide" && performance.now() - slid.current > 130) {
      slid.current = performance.now();
      setIsRowOpen(false);
      sound.noise("shuffle", 0, Math.min(0.5, 0.1 + m.speed * 0.25));
      learn("drag");
    }
  };

  const { phase } = seen;
  /** Whoever lives here looks for you, and not a friend. */
  const isGran = play.doing !== undefined;
  const place = placeOf(seen.room);
  const who = isGran ? place.seeker : null;

  const Over = made.current?.Over;
  const isPlacing =
    phase === "hide" &&
    !isSet &&
    taken === null &&
    flash !== "on" &&
    !isAlbumOpen;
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
    if (!isPlacing || !isIn || isOn === isPeeking) return;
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
      const isBest = offer(seen.room, kind, photo.mark, photo.small);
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
  const ready = () => {
    play.send({ isReady: true });
    setIsSet(true);
    watch();
  };
  /** Nothing more to do but be one: by choice, or the time is up. */
  const watch = () => {
    facing.current = null;
    setIsPeeking(false);
    setIsAlbumOpen(false);
    setTaken(null);
    setFlash("off");
    stage.current?.setMode("watch");
    // Out, where you see her come, unless you would rather be in there.
    inOut.go(inOut.liked);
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
  const keys = useKeys(stage, {
    peek: () => peek(),
    inOut: () => {
      if (isHunt || isPlacing) inOut.go(isIn ? "out" : "eyes");
    },
    click: () => (isHunt ? noise() : taken && !taken.isOld ? ready() : click()),
    other,
    back: () => {
      if (isAlbumOpen) setIsAlbumOpen(false);
      else if (taken) again();
    },
  });
  useEffect(() => {
    const frame = (s: Stage, dt: number) => {
      if (!isAlbumOpen) keys(s, dt);
      s.isStaring = play.doing === "stare";
      if (made.current) hear(s, play, made.current.sounds, dt);
      late.current += dt;
      const now = play.seen;
      if (now.phase !== phase) {
        setSeen(now);
        const me = now.player as Hider;
        if (phase === "hide" && now.phase !== "over") {
          if (!isSet) watch();
          // No photo of that: one that nobody has to look at.
          if (!me.mark && booth.current)
            play.send({ mark: booth.current.read().mark });
        }
        if (now.phase === "over" && booth.current) {
          s.setMode("still");
          setLast(photos[0]?.photo ?? booth.current.of(thingOf(now, me.key)));
          if (me.close) setClose(booth.current.from(me.close.eye));
        }
      } else if ((isHunt || now.left !== null) && late.current > LATE) {
        late.current = 0;
        setSeen(now);
      }
    };
    listen({ moment, frame });
  });

  return (
    <div data-phase={phase} className="contents">
      {isPlacing && (
        <Hint
          of={isIn ? ["drag", "look", "click"] : ["drag", "in"]}
          known={album.known}
          who={place.seeker.name}
          className="bottom-36 max-md:bottom-auto max-md:top-[22%] short:bottom-24"
        />
      )}
      {isPlacing && (
        <Placing
          last={photos[0]?.photo ?? null}
          isIn={isIn}
          place={place.whole}
          onOut={() => inOut.go("out")}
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
            where={seen.room}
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
          where={seen.room}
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
              const says = made.current?.sounds.says;
              const cue = n === 1 ? says?.poor : n === 5 ? says?.fine : null;
              if (cue) sound.say(cue);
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
          isIn={isIn}
          place={place.whole}
          onOut={() => inOut.go("out")}
          onTurn={turn}
          onGrip={grip}
          onNoise={noise}
          who={who}
          caption={caption}
        />
      )}
      {isHunt && Over && <Over play={play} seen={seen} stage={stage} />}
      {phase === "hide" && seen.left !== null && (
        <Left seen={seen} most={TOGETHER.hide!} />
      )}
      {phase === "hide" && isSet && !isGran && (
        <p
          className={`pointer-events-none absolute inset-x-0 bottom-24 text-center text-2xl ${TEXT} ${SHADE}`}
        >
          Wait for the others.
        </p>
      )}
      {isHunt && !isGran && (seen.player as Hider).isFound && (
        <p
          data-testid="found"
          className={`pointer-events-none absolute inset-x-0 bottom-24 text-center text-2xl max-md:bottom-36 ${TEXT} ${SHADE}`}
        >
          Found you! Watch the others.
        </p>
      )}
      {phase === "over" && last && !isAlbumOpen && (
        <Tale
          me={seen.player as Hider}
          who={who}
          photo={last}
          stars={photos[0]?.photo.mark.name ?? null}
          close={close}
          onAgain={onAgain}
          onOther={onOther}
          onAlbum={() => setIsAlbumOpen(true)}
          ending={ending}
        />
      )}
      {isAlbumOpen && (
        <AlbumBook
          where={seen.room}
          album={album}
          onClose={() => setIsAlbumOpen(false)}
        />
      )}
      <div
        aria-hidden="true"
        data-testid="flash"
        className={`pointer-events-none absolute inset-0 bg-[#fffaf0] motion-reduce:bg-[#0c0f19] ${flash === "on" ? "opacity-100" : "opacity-0"} ${flash === "fading" ? "transition-opacity duration-500 ease-out" : ""}`}
      />
    </div>
  );
}
