"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";
import { isUsingKid } from "@/lib/tattletale/gran/act";
import { gapTo } from "@/lib/tattletale/gran/view";
import { BALL, isHid } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import { canHurry } from "@/lib/tattletale/round";
import type { Round } from "@/lib/tattletale/types";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import type { Way } from "../engine/hands";
import { bodyPoint, floorY, thingPoint } from "../engine/layout";
import {
  FastGlyph,
  GlassesGlyph,
  HandGlyph,
  HatGlyph,
  HopGlyph,
  LookGlyph,
  PeekGlyph,
  PutGlyph,
  StepGlyph,
} from "./Glyphs";
import { at, type Frames } from "./Hud";
import { FOCUS, GLOW, KEY, KEY_WORD, MAIN, THREAD } from "./style";

interface ControlsProps {
  frames: Frames;
  game: RefObject<Game | null>;
  way: Way;
  /** Nobody is counting yet. */
  isPlanning: boolean;
  onReady: () => void;
}

const GIGGLE = 2 * Math.PI * 29;
const BREATH = 2 * Math.PI * 24.5;
const PART =
  "touch-none cursor-pointer select-none [-webkit-touch-callout:none] active:scale-90 transition-[scale] duration-100 motion-reduce:transition-none";

/** What could be picked up just now: what you are going to, or stand beside. */
function inReach(r: Round): number | null {
  const { kid, gran } = r;
  const d = gran.doing.do;
  if (isHid(r) || kid.at.link || kid.carrying !== null) return null;
  if (kid.fold > 0 || d === "gasp" || d === "chase") return null;
  if (kid.isMoving || kid.errand.do !== "stand") return null;
  let best: number | null = null;
  let least = 1.9;
  const offer = (key: number, f: number, x: number, half: number) => {
    const gap = Math.abs(x - kid.at.x) - half * 0.5;
    if (f !== kid.at.f || gap > least) return;
    least = gap;
    best = key;
  };
  for (const t of r.things) offer(t.key, t.f, t.x, KINDS[t.kind].half);
  if (r.ball) offer(BALL, r.ball.f, r.ball.x, 0.16);
  return best;
}

/**
 * Everything that isn't a tap on the house or a drag across it. What is about
 * a thing in the house is beside that; what is about you is along the bottom,
 * off the picture, always in the same place. Nothing is there when it would do
 * nothing.
 */
export default function Controls({
  frames,
  game,
  way,
  isPlanning,
  onReady,
}: ControlsProps) {
  const hand = useRef<HTMLButtonElement>(null);
  const put = useRef<HTMLButtonElement>(null);
  const feet = useRef<HTMLDivElement>(null);
  const shh = useRef<HTMLButtonElement>(null);
  const fast = useRef<HTMLButtonElement>(null);
  const giggle = useRef<SVGCircleElement>(null);
  const breath = useRef<SVGCircleElement>(null);
  const find = useRef<HTMLButtonElement>(null);
  const gran = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    const there = (o: HTMLElement | null, isOn: boolean) => {
      if (o && o.hidden === isOn) o.hidden = !isOn;
      return isOn;
    };
    const onFrame = (g: Game) => {
      const { round: r, eye } = g;
      const { width: w, height: h } = eye;
      const { kid } = r;
      const isPlay = g.mode === "play";
      const isHide = isPlay && g.hands.way === "hide";
      const isIn = isHid(r);

      // Pick it up.
      const key = isHide ? inReach(r) : null;
      if (key !== null) hand.current!.dataset.key = String(key);
      if (there(hand.current, key !== null)) {
        const t = r.things.find((o) => o.key === key);
        if (t) {
          thingPoint(r.house, t, v);
          v.y += KINDS[t.kind].tall;
        } else {
          v.x = r.ball!.x;
          v.y = floorY(r.ball!.f) + 0.3;
          v.z = 0.1;
        }
        const p = eye.toScreen(v.x, v.y, v.z);
        at(
          hand.current!,
          Math.max(4, Math.min(w - 52, p.x - 24)),
          Math.max(8, p.y - 52)
        );
      }

      // Put it down.
      bodyPoint(r.house, kid.at, v);
      if (there(put.current, isHide && kid.carrying !== null && !kid.at.link)) {
        const p = eye.toScreen(v.x, v.y, v.z);
        at(put.current!, p.x - 24, Math.min(h - 56, p.y + 2));
      }

      // A step either way, and out.
      if (there(feet.current, isHide && isIn && !r.ending))
        // Nobody shuffles about behind a curtain.
        feet.current!.dataset.still = String(!kid.as);

      // Count faster: in the corner Shh has once there is a giggle to keep in.
      if (there(fast.current, isPlay && canHurry(r))) {
        const is = String(r.isHurried);
        if (fast.current!.getAttribute("aria-pressed") !== is)
          fast.current!.setAttribute("aria-pressed", is);
      }

      // Shh.
      if (there(shh.current, isPlay && isIn && !r.ending && !canHurry(r))) {
        const isNear = r.phase === "hunt" && (gapTo(r) < 3.6 || isUsingKid(r));
        const isOn = isNear || kid.giggle > 0.05 || kid.isHolding;
        shh.current!.dataset.on = String(isOn);
        shh.current!.dataset.held = String(kid.isHolding);
        giggle.current!.style.strokeDashoffset = String(
          GIGGLE * (1 - kid.giggle)
        );
        giggle.current!.style.stroke =
          kid.giggle > 0.72 ? "#ff7a5c" : "#ffcf7a";
        breath.current!.style.strokeDashoffset = String(
          BREATH * (1 - kid.breath)
        );
      }

      // Back to you.
      bodyPoint(r.house, kid.at, v);
      const me = eye.toScreen(v.x, v.y + 0.5, v.z);
      const isGone = me.x < 0 || me.x > w || me.y < 0 || me.y > h;
      if (there(find.current, g.isPlaying && (g.isMoved || isGone)))
        (
          find.current!.firstElementChild!.lastElementChild as HTMLElement
        ).style.transform = isGone
          ? `rotate(${Math.atan2(me.y - h / 2, me.x - w / 2).toFixed(2)}rad) translateX(22px)`
          : "scale(0)";

      // Gran, where the picture doesn't reach.
      bodyPoint(r.house, r.gran.at, v);
      const a = eye.toScreen(v.x, v.y + 1.1, v.z);
      const isOut = a.x < -8 || a.x > w + 8 || a.y < -8 || a.y > h + 8;
      if (there(gran.current, g.isPlaying && isOut && !r.ending)) {
        const x = Math.max(40, Math.min(w - 40, a.x));
        const y = Math.max(96, Math.min(h - 176, a.y));
        at(gran.current!, x - 26, y - 26);
        (gran.current!.lastElementChild as HTMLElement).style.transform =
          `rotate(${Math.atan2(a.y - y, a.x - x).toFixed(2)}rad) translateX(27px)`;
        const d = r.gran.doing.do;
        gran.current!.dataset.hot = String(d === "chase" || d === "gasp");
      }
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames]);

  const hands = () => game.current?.hands;
  /** A press that is held: from finger down to finger up. */
  const hold = (then: (isOn: boolean) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      then(true);
    },
    onPointerUp: () => then(false),
    onPointerCancel: () => then(false),
    onLostPointerCapture: () => then(false),
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  });
  /** A press that is a tap. The keys stay with the game. */
  const tap = (then: () => void) => ({
    onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
      then();
      e.currentTarget.blur();
    },
  });

  const over = `absolute top-0 left-0 grid size-12 place-items-center rounded-full ${GLOW} ${PART} ${FOCUS}`;
  const step = `absolute bottom-1 grid h-13 w-12 place-items-center text-[#fbf0d9] group-data-[still=true]:hidden ${GLOW} ${PART} ${FOCUS}`;
  const tip = (
    <svg
      viewBox="0 0 12 20"
      aria-hidden="true"
      className="absolute h-4 w-2.5 fill-current"
    >
      <path d="M2 2l8 8-8 8z" />
    </svg>
  );
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden [&_button]:pointer-events-auto">
      <button
        ref={hand}
        type="button"
        hidden
        data-testid="pick-up"
        aria-label="Pick it up"
        className={`${over} text-[#ffdc98]`}
        onClick={(e) => {
          hands()?.lift(Number(e.currentTarget.dataset.key));
          e.currentTarget.blur();
        }}
      >
        <HandGlyph className="size-8 fill-[#1b2036]/70" />
      </button>
      <button
        ref={put}
        type="button"
        hidden
        data-testid="put-down"
        aria-label="Put it down here"
        className={`${over} text-[#ffdc98]`}
        {...tap(() => hands()?.drop())}
      >
        <PutGlyph className="size-8" />
      </button>

      <div
        ref={feet}
        hidden
        className={`group absolute inset-x-0 bottom-2 ${SAFE_INSETS}`}
      >
        {/* On either side of what you are, which Pocket.tsx has in the middle. */}
        <div className="relative mx-auto h-14 w-0">
          <button
            type="button"
            data-testid="shuffle-left"
            aria-label="Shuffle left"
            className={`${step} right-8`}
            {...hold((isOn) => hands()?.shuffle(isOn ? -1 : 0))}
          >
            <StepGlyph className="size-8" />
          </button>
          <button
            type="button"
            data-testid="shuffle-right"
            aria-label="Shuffle right"
            className={`${step} left-8`}
            {...hold((isOn) => hands()?.shuffle(isOn ? 1 : 0))}
          >
            <StepGlyph className="size-8 -scale-x-100" />
          </button>
          <button
            type="button"
            data-testid="hop-out"
            aria-label="Hop out"
            className={`${KEY} absolute! bottom-0 left-22 group-data-[still=true]:left-9 max-sm:bottom-16 max-sm:-left-7.5! short:left-20`}
            {...tap(() => hands()?.hopOut())}
          >
            <HopGlyph className="size-7" />
            <span className={KEY_WORD}>Hop out</span>
          </button>
        </div>
      </div>

      <button
        ref={gran}
        type="button"
        hidden
        data-testid="find-gran"
        aria-label="Look at Gran"
        className={`absolute top-0 left-0 grid size-13 place-items-center text-[#fbf0d9] data-[hot=true]:text-[#ff9a76] ${GLOW} ${FOCUS}`}
        {...tap(() => {
          const g = game.current;
          if (!g) return;
          const v = { x: 0, y: 0, z: 0 };
          bodyPoint(g.round.house, g.round.gran.at, v);
          g.lookTo(v.x, v.y + 1.2);
        })}
      >
        <GlassesGlyph className="size-9" />
        {tip}
      </button>

      <div
        className={`absolute bottom-2 left-1 flex flex-col items-start gap-2 ${SAFE_INSETS}`}
      >
        <button
          ref={find}
          type="button"
          hidden
          data-testid="find-me"
          aria-label="Find me"
          className={KEY}
          {...tap(() => game.current?.find())}
        >
          <span className="relative grid place-items-center">
            <HatGlyph className="size-7" />
            {tip}
          </span>
          <span className={KEY_WORD}>Find me</span>
        </button>
        {!isPlanning && (
          <div role="group" aria-label="What a tap does" className="flex">
            {(
              [
                ["look", "Look", LookGlyph],
                ["hide", "Hide", PeekGlyph],
              ] as const
            ).map(([id, word, Glyph]) => (
              <button
                key={id}
                type="button"
                data-testid={`way-${id}`}
                aria-pressed={way === id}
                className={`${KEY} aria-[pressed=false]:text-[#fbf0d9]/60 aria-pressed:text-[#ffdc98]`}
                {...tap(() => game.current?.setWay(id))}
              >
                <Glyph className="size-7" />
                <span className={KEY_WORD}>{word}</span>
                {way === id && <span className={THREAD} />}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`absolute right-2 bottom-2 ${SAFE_INSETS}`}>
        <button
          ref={fast}
          type="button"
          hidden
          data-testid="fast-forward"
          aria-pressed="false"
          className={`${KEY} w-20! aria-pressed:text-[#ffdc98]`}
          {...tap(() => hands()?.hurry())}
        >
          <FastGlyph className="size-7" />
          <span className={KEY_WORD}>Fast forward</span>
          <span className={`${THREAD} hidden group-aria-pressed:block`} />
        </button>
        <button
          ref={shh}
          type="button"
          hidden
          data-testid="shh"
          aria-label="Shh. Hold to keep the giggle in."
          className={`group relative flex w-20 flex-col items-center gap-1 text-[#fbf0d9] opacity-50 transition-[opacity,scale] duration-200 data-[on=true]:opacity-100 data-[held=true]:scale-95 ${GLOW} touch-none cursor-pointer select-none [-webkit-touch-callout:none] short:w-17 [&[hidden]]:hidden ${FOCUS}`}
          {...hold((isOn) => hands()?.hush(isOn))}
        >
          <svg
            viewBox="0 0 64 64"
            aria-hidden="true"
            fill="none"
            strokeLinecap="round"
            className="size-16 short:size-13"
          >
            {/* A finger on the lips; round it the giggle, and the breath you
                hold it in with. */}
            <circle cx="32" cy="32" r="29" fill="#0d1430" fillOpacity=".55" />
            <circle
              cx="32"
              cy="32"
              r="29"
              stroke="#fbf0d9"
              strokeOpacity=".3"
              strokeWidth="1.5"
            />
            <circle
              ref={giggle}
              cx="32"
              cy="32"
              r="29"
              strokeWidth="4"
              strokeDasharray={GIGGLE}
              transform="rotate(-90 32 32)"
            />
            <circle
              ref={breath}
              cx="32"
              cy="32"
              r="24.5"
              stroke="#8ccbe4"
              strokeWidth="2.4"
              strokeDasharray={BREATH}
              transform="rotate(-90 32 32)"
              className="opacity-0 transition-opacity group-data-[on=true]:opacity-100"
            />
            <g stroke="currentColor" strokeWidth="2.6">
              <path d="M22.5 23v2.4M41.5 23v2.4" strokeWidth="4.6" />
              <path d="M17.5 16.500c1.9-1.7 4.8-2 7-1M46.5 16.500c-1.9-1.7-4.8-2-7-1" />
              <path d="M21 36.500h4.500M38.5 36.500H43" />
              <path
                d="M29.2 42V30.500a2.8 2.8 0 0 1 5.6 0V42c4.7-.3 7.2 1.9 7.2 5.5 0 3.3-2.4 6-5.5 6h-6.500c-4 0-6-2.7-6-6 0-2.9 1.8-5 5.2-5.500Z"
                fill="currentColor"
                strokeWidth="1"
              />
            </g>
          </svg>
          <span className={KEY_WORD}>Shh</span>
        </button>
      </div>

      {isPlanning && (
        <div className={`absolute right-2 bottom-2 ${SAFE_INSETS}`}>
          <button
            type="button"
            data-testid="ready"
            onClick={onReady}
            className={`${MAIN} m-1`}
          >
            Ready!
          </button>
        </div>
      )}
    </div>
  );
}
