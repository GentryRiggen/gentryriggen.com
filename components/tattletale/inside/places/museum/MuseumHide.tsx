"use client";

import { useEffect, useRef, useState } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { STAND } from "@/lib/tattletale/inside/places/museum/hall";
import {
  LIVES,
  sneakOf,
  type Told,
} from "@/lib/tattletale/inside/places/museum/sneak";
import { thingOf } from "@/lib/tattletale/inside/session";
import type { Hider, KindId, Mark, Seen } from "@/lib/tattletale/inside/types";
import { BONES } from "@/lib/tattletale/voice/bones";
import { useCaption, useTattleSound } from "../../../audio/useTattleSound";
import { DISPLAY, KEY_WORD, MAIN, QUIET, SHADE, TEXT } from "../../../ui/style";
import { earsOf } from "../../ears";
import { Solo } from "../../engine/play";
import type { Moment, Stage } from "../../engine/Stage";
import type { HideRoundProps } from "../../HideRound";
import Row from "../../ui/Row";
import Stars from "../../ui/Stars";
import WholeKey from "../../ui/WholeKey";
import { useAlbum } from "../../useAlbum";
import { useInOut } from "../../useInOut";
import { useKeys } from "../../useKeys";
import { bonesOf } from "./bones";
import { levelAfter, levelNow } from "./level";
import { BoneSign, PawSign } from "./signs";
import * as NOISES from "./sounds";

/** So far does a thumb go for as fast as you can. */
const REACH = 74;
/** A tap so near to yourself takes you in. */
const MINE = 120;
const LATE = 0.12;
const MID = { x: (STAND.x0 + STAND.x1) / 2, z: (STAND.z0 + STAND.z1) / 2 };
/** Behind yourself and a little to one side, on your way there and back. */
const BEHIND = { there: -0.62, back: 0.62 };

interface Stick {
  x: number;
  y: number;
  dx: number;
  dy: number;
}

/** Never caught is all five of them. */
const starsFor = (caught: number) => (5 - Math.min(caught, 2)) as 3 | 4 | 5;
const markFor = (caught: number): Mark => ({
  seen: 1,
  out: 0,
  belongs: 1,
  total: starsFor(caught) * 20,
  name: starsFor(caught),
  why: "none",
});

const kindNow = (seen: Seen) => thingOf(seen, (seen.player as Hider).key).kind;

/**
 * The museum's own round. All of the hall is there from the start, and Bones
 * on his stand; choose what to be, and then creep: a thumb anywhere moves you,
 * and letting go is keeping still.
 */
export default function MuseumHide({
  play,
  staged,
  onAgain,
  onOther,
  ending,
}: HideRoundProps) {
  const { stage, booth, own, listen } = staged;
  const { offer } = useAlbum();
  const [seen, setSeen] = useState<Seen>(play.seen);
  const [as, setAs] = useState<KindId>(() => kindNow(play.seen));
  const [stick, setStick] = useState<Stick | null>(null);
  const [isOut, setIsOut] = useState(false);
  const sound = useTattleSound();
  const caption = useCaption();
  const inOut = useInOut(stage, "hide");
  const isIn = inOut.view === "eyes";
  const push = useRef<Stick | null>(null);
  const was = useRef({
    late: 0,
    phase: "",
    mood: "",
    sniff: 0,
    gone: 0,
    x: 0,
    z: 0,
    n: 0,
    isMine: false,
    isMoving: false,
    isHome: false,
  });
  const told = seen.extra as Told | undefined;
  const { phase } = seen;

  useEffect(() => {
    const s = stage.current!;
    s.setMode("watch");
    if (play instanceof Solo && play.state.phase === "hide")
      sneakOf(play.state).level = levelNow();
    const him = bonesOf(s.look);
    if (him)
      him.onStep = (x, z) => {
        const ears = earsOf(s, { x, z }, s.hand.pose);
        const near =
          s.view === "out"
            ? 0.5
            : Math.max(
                0.2,
                1 - Math.hypot(x - s.hand.pose.x, z - s.hand.pose.z) / 9
              );
        sound.noise(NOISES.PAW, ears.pan, near * 0.9);
      };
    let isTap = false;
    const takes = {
      drag: (dx: number, dy: number, x0: number, y0: number) => {
        isTap = false;
        const far = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, far / REACH) / far;
        const now = { x: x0, y: y0, dx: dx * k, dy: dy * k };
        push.current = now;
        setStick(now);
      },
      drop: () => {
        push.current = null;
        setStick(null);
      },
      tap: (x: number, y: number) => {
        if (s.view !== "out" || isTap) return;
        const me = s.footAt();
        if (Math.hypot(me.x - x, me.y - y) < MINE) s.setView("eyes");
      },
    };
    s.lead({ takes, close: { turn: BEHIND.there, tilt: 0.42, far: 3 } });
    return () => {
      s.lead(null);
      if (him) him.onStep = () => undefined;
    };
  }, [play, sound, stage]);

  const be = (kind: KindId) => {
    if (phase !== "hide") return;
    stage.current?.be(kind);
    setAs(kind);
    sound.noise("fold", 0, 0.8);
  };
  const begin = () => {
    if (phase !== "hide") return;
    play.send({ isReady: true });
    sound.noise(NOISES.RATTLE, 0, 0.9, 0.3);
  };
  const keys = useKeys(stage, {
    peek: () => undefined,
    inOut: () => inOut.go(isIn ? "out" : "eyes"),
    click: () => (phase === "over" ? onAgain() : begin()),
    other: (by) => {
      const all = seen.hand;
      be(all[(all.indexOf(as) + by + all.length) % all.length]);
    },
    back: () => inOut.go("out"),
  });

  useEffect(() => {
    const moment = (m: Moment) => {
      if (inOut.hear(m)) sound.noise("cloth", 0, 0.4);
    };
    const frame = (s: Stage, dt: number) => {
      keys(s, dt);
      const o = was.current;
      const now = play.seen;
      const say = now.extra as Told | undefined;
      // Whatever is pushed, in the camera's own directions.
      const p = push.current;
      const [x, y] = p ? [p.dx, p.dy] : [s.steer.x, s.steer.y];
      const { turn } = s.orbit;
      const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
      const isPushed = now.phase === "seek" && (x !== 0 || y !== 0);
      play.send({
        walk: isPushed ? [x * cos + y * sin, y * cos - x * sin] : [0, 0],
      });

      const mood = play.doing ?? "";
      const him = now.seekers[0]?.eye;
      const me = s.hand.pose;
      if (him) {
        const ears = earsOf(s, him, me);
        const near = Math.max(
          0,
          1 - Math.hypot(him.x - me.x, him.z - me.z) / 7
        );
        if (mood !== o.mood && now.phase === "seek") {
          o.mood = mood;
          if (mood === "perk") sound.noise(NOISES.PERK, ears.pan, 1);
          if (mood === "hm") sound.noise(NOISES.HM, ears.pan, 1);
          if (mood === "shrug") sound.noise(NOISES.RATTLE, ears.pan, 0.9);
          if (mood === "grab") sound.noise(NOISES.SCOOP, ears.pan, 1);
        }
        o.sniff -= dt;
        if ((mood === "sniff" || mood === "nose") && o.sniff < 0) {
          o.sniff = mood === "sniff" ? 0.75 : 1.5;
          sound.noise(NOISES.SNIFF, ears.pan, mood === "sniff" ? 1 : 0.45);
        }
        if (now.phase === "seek")
          sound.heat(mood === "trot" || mood === "sniff" ? 0.9 : near * 0.5, 0);
      }
      // You, on the marble.
      const far = Math.hypot(me.x - o.x, me.z - o.z);
      o.x = me.x;
      o.z = me.z;
      if (isPushed && far < 0.2) o.gone += far;
      if (o.gone > 0.17) {
        o.gone = 0;
        const isLoud = Math.hypot(x, y) > 0.62;
        sound.noise(
          isLoud ? NOISES.PATTER : NOISES.SCRAPE,
          0,
          isLoud ? 0.8 : 0.5
        );
      }
      if (say?.isMine && !o.isMine) {
        sound.noise("chime", 0, 0.9);
        s.close = { ...s.close, turn: BEHIND.back };
        if (s.view === "eyes") s.orbit.go({ turn: BEHIND.back });
      }
      if (say && !say.isMine && o.isMine && !say.isHome) {
        s.close = { ...s.close, turn: BEHIND.there };
        if (s.view === "eyes") s.orbit.go({ turn: BEHIND.there });
      }
      o.isMine = say?.isMine ?? false;

      if (now.phase !== o.phase) {
        o.phase = now.phase;
        // Once he has his bone back you know how it goes.
        const isNew = (say?.level ?? 0) === 0;
        if (now.phase === "hide") {
          sound.play("plan");
          if (isNew) sound.say("bones-lost", true);
        }
        if (now.phase === "count") {
          sound.play("count");
          if (isNew) sound.say("bones-still", true);
        }
        if (now.phase === "seek") sound.play("hunt");
        if (now.phase === "over") {
          const isWon = say?.isHome === true;
          const isHeld = (say?.caught ?? 0) >= LIVES;
          // Nobody gets better or worse for running out of night.
          if (isWon || isHeld) levelAfter(isWon);
          if (isWon && booth.current) {
            // For the album: you as you were, and how well he was fooled.
            const thing = thingOf(now, (now.player as Hider).key);
            const { picture } = booth.current.of(thing);
            offer(now.room, thing.kind, markFor(say?.caught ?? 0), picture);
          }
          sound.say(
            isWon ? "bones-night" : isHeld ? "bones-keeps" : "bones-day",
            true
          );
          sound.play(isWon ? "won" : "lost");
          // Close by: he goes to bed with it, or he won't let go of you.
          if (isWon) {
            const bed = (y: number) =>
              s.show({ ...MID, y }, { turn: -0.1, tilt: 0.5, far: 5.4 });
            bed(0.55);
            // Down he lies, and there are words under him.
            window.setTimeout(() => bed(-0.15), 4100);
          } else if (isHeld && him)
            s.show(
              {
                x: him.x - Math.sin(him.turn) * 0.1,
                y: 1,
                z: him.z - Math.cos(him.turn) * 0.1,
              },
              { turn: him.turn + 0.8, tilt: 0.3, far: 3.6 }
            );
          else s.setView("out");
          window.setTimeout(() => setIsOut(true), isWon ? 4600 : 2200);
          if (isWon) sound.noise(NOISES.THUMP, 0, 1, 4.6);
        }
      }
      o.late += dt;
      if (now.phase === seen.phase && o.late < LATE) return;
      o.late = 0;
      setSeen(now);
    };
    listen({ moment, frame });
  });

  const isWon = told?.isHome === true;
  const caught = told?.caught ?? 0;
  const isHeld = caught >= LIVES;
  const end = isWon ? "bones-night" : isHeld ? "bones-keeps" : "bones-day";
  return (
    <div data-phase={phase} data-testid="museum" className="contents">
      {phase === "hide" && (
        <>
          <p
            className={`pointer-events-none absolute inset-x-0 top-0 px-24 pt-[max(1.1rem,env(safe-area-inset-top))] text-center text-2xl text-balance short:text-lg ${TEXT} ${SHADE}`}
          >
            {BONES["bones-lost"][0]}
          </p>
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 short:gap-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
          >
            <button
              type="button"
              data-testid="begin"
              onClick={begin}
              className={MAIN}
            >
              Go!
            </button>
            <Row
              where={seen.room}
              own={own}
              as={as}
              onBe={be}
              isOpen
              onOpen={() => undefined}
            />
          </div>
        </>
      )}
      {(phase === "count" || phase === "seek") && (
        <>
          <div
            data-testid="lives"
            data-caught={caught}
            aria-label={`He has carried you back ${caught} of ${LIVES} times`}
            className={`pointer-events-none absolute inset-x-0 top-0 flex items-center justify-center gap-6 ${SAFE_TOP} ${SAFE_SIDES}`}
          >
            <span className="flex gap-1.5">
              {Array.from({ length: LIVES }, (_, i) => (
                <PawSign
                  key={i}
                  isOn={i < caught}
                  className={`size-8 transition-[color,scale] duration-500 short:size-6 ${i < caught ? "scale-110 text-[#ffb45e]" : "text-[#fbf0d9]/40"}`}
                />
              ))}
            </span>
            <BoneSign
              isOn={told?.isMine}
              className={`h-8 w-12 transition-[color,scale] duration-500 short:h-6 short:w-9 ${told?.isMine ? "scale-115 text-[#ffdc98]" : "text-[#fbf0d9]/40"}`}
            />
          </div>
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end ${SAFE_BOTTOM} ${SAFE_SIDES}`}
          >
            <WholeKey
              place="museum"
              isIn={isIn}
              onOut={() => inOut.go("out")}
            />
          </div>
          {stick && phase === "seek" && <Thumb at={stick} />}
        </>
      )}
      {phase === "over" && isOut && (
        <div
          data-testid="tale"
          data-won={isWon}
          className={`tattle-in pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 bg-[linear-gradient(transparent,rgba(8,10,20,.8)_45%)] pt-24 text-center short:gap-1 short:pt-12 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          <h2
            className={`text-5xl max-sm:text-4xl short:text-3xl ${DISPLAY} ${SHADE}`}
          >
            {BONES[end][0]}
          </h2>
          <p className={`text-xl short:text-base ${TEXT} ${SHADE}`}>
            {isWon
              ? caught === 0
                ? "He never knew it was you."
                : "He has his bone back."
              : isHeld
                ? "He likes you best of all."
                : "Bones is still looking for his bone."}
          </p>
          {isWon && <Stars lit={starsFor(caught)} className="h-10 short:h-7" />}
          {ending}
          <div className="flex flex-wrap items-center justify-center gap-x-4">
            {onOther && (
              <button
                type="button"
                data-testid="other"
                onClick={onOther}
                className={QUIET}
              >
                I&apos;ll be Bones
              </button>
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
        </div>
      )}
      <p
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-0 bottom-0 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center text-xl ${KEY_WORD}`}
      >
        {phase === "seek" || phase === "count" ? caption : null}
      </p>
    </div>
  );
}

/** Where your thumb is, and how hard it pushes: quiet inside the ring. */
function Thumb({ at }: { at: Stick }) {
  const isLoud = Math.hypot(at.dx, at.dy) > 0.62;
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
    >
      <g
        transform={`translate(${at.x} ${at.y})`}
        fill="none"
        stroke={isLoud ? "#ffb45e" : "#fbf0d9"}
      >
        <circle r={REACH * 0.62} strokeOpacity={0.45} strokeWidth={1.5} />
        <circle
          cx={at.dx * REACH}
          cy={at.dy * REACH}
          r={15}
          strokeOpacity={0.9}
          strokeWidth={2}
        />
      </g>
    </svg>
  );
}
