"use client";

import { type RefObject, useEffect, useRef } from "react";
import { isUsingKid } from "@/lib/tattletale/gran/act";
import { gapTo } from "@/lib/tattletale/gran/view";
import { BALL, isHid } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import { canHurry } from "@/lib/tattletale/round";
import type { Round } from "@/lib/tattletale/types";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import type { Way } from "../engine/hands";
import { bodyPoint, floorY, kidPoint, thingPoint } from "../engine/layout";
import {
  FastGlyph,
  GlassesGlyph,
  HandGlyph,
  HatGlyph,
  HopGlyph,
  LookGlyph,
  PutGlyph,
  ShhGlyph,
} from "./Glyphs";
import { at, type Frames } from "./Hud";
import { DISPLAY, FOCUS, MAIN, SHADE, TEXT } from "./style";

interface ControlsProps {
  frames: Frames;
  game: RefObject<Game | null>;
  way: Way;
  /** Nobody is counting yet. */
  isPlanning: boolean;
  onReady: () => void;
}

const ROUND = 2 * Math.PI * 30;
const GLOW = "drop-shadow-[0_0_4px_rgba(8,10,20,.95)]";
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
 * Everything that isn't a tap on the house or a drag across it. Each thing you
 * can do has a small control beside what it is about, and is not there when it
 * would do nothing.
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

  useEffect(() => {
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

      // At your feet: a step either way, and out.
      if (there(feet.current, isHide && isIn && !r.ending)) {
        kidPoint(r, v);
        const p = eye.toScreen(v.x, v.y, v.z);
        const half = kid.as
          ? Math.max(26, KINDS[kid.as].half * eye.scale + 4)
          : 26;
        at(feet.current!, p.x, Math.min(h - 58, p.y + 2));
        // Nobody shuffles about behind a curtain.
        feet.current!.dataset.still = String(!kid.as);
        feet.current!.style.setProperty("--half", `${half.toFixed(0)}px`);
      }

      // Count faster.
      if (there(fast.current, isPlay && canHurry(r))) {
        const is = String(r.isHurried);
        if (fast.current!.getAttribute("aria-pressed") !== is)
          fast.current!.setAttribute("aria-pressed", is);
      }

      // Shh.
      if (there(shh.current, isPlay && isIn && !r.ending)) {
        const isNear = r.phase === "hunt" && (gapTo(r) < 3.6 || isUsingKid(r));
        const isOn = isNear || kid.giggle > 0.05 || kid.isHolding;
        shh.current!.dataset.on = String(isOn);
        shh.current!.dataset.held = String(kid.isHolding);
        giggle.current!.style.strokeDashoffset = String(
          ROUND * (1 - kid.giggle)
        );
        giggle.current!.style.stroke =
          kid.giggle > 0.72 ? "#ff7a5c" : "#ffcf7a";
        breath.current!.style.transform = `scale(${(0.25 + kid.breath * 0.75).toFixed(3)})`;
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

  const over = `absolute top-0 left-0 grid size-12 place-items-center rounded-full text-[#fbf0d9] ${GLOW} ${PART} ${FOCUS}`;
  const arrow = (d: string) => (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-7"
    >
      <path d={d} />
    </svg>
  );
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
        className={`${over} text-[#ffe3ad]`}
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
        className={over}
        {...tap(() => hands()?.drop())}
      >
        <PutGlyph className="size-8" />
      </button>

      <div
        ref={feet}
        hidden
        className="group absolute top-0 left-0 text-[#fbf0d9]"
      >
        <button
          type="button"
          data-testid="shuffle-left"
          aria-label="Shuffle left"
          className={`absolute right-[calc(var(--half)+2px)] grid size-12 place-items-center group-data-[still=true]:hidden ${GLOW} ${PART} ${FOCUS}`}
          {...hold((isOn) => hands()?.shuffle(isOn ? -1 : 0))}
        >
          {arrow("M15 5l-7 7 7 7")}
        </button>
        <button
          type="button"
          data-testid="hop-out"
          aria-label="Hop out"
          className={`absolute left-0 flex h-12 w-14 -translate-x-1/2 flex-col items-center justify-center ${GLOW} ${PART} ${FOCUS}`}
          {...tap(() => hands()?.hopOut())}
        >
          <HopGlyph className="size-6" />
          <span
            className={`text-[0.8125rem] leading-none whitespace-nowrap ${TEXT} ${SHADE}`}
          >
            Hop out
          </span>
        </button>
        <button
          type="button"
          data-testid="shuffle-right"
          aria-label="Shuffle right"
          className={`absolute left-[calc(var(--half)+2px)] grid size-12 place-items-center group-data-[still=true]:hidden ${GLOW} ${PART} ${FOCUS}`}
          {...hold((isOn) => hands()?.shuffle(isOn ? 1 : 0))}
        >
          {arrow("M9 5l7 7-7 7")}
        </button>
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
        className={`absolute bottom-0 left-0 flex flex-col items-center gap-1 ${SAFE_INSETS}`}
      >
        <button
          ref={find}
          type="button"
          hidden
          data-testid="find-me"
          aria-label="Find me"
          className={`relative flex min-h-14 w-15 flex-col items-center justify-center text-[#ffe3ad] ${GLOW} ${PART} ${FOCUS} [&[hidden]]:hidden`}
          {...tap(() => game.current?.find())}
        >
          <span className="relative grid place-items-center">
            <HatGlyph className="size-7" />
            {tip}
          </span>
          <span
            className={`pt-0.5 text-[0.8125rem] leading-none ${TEXT} ${SHADE}`}
          >
            Find me
          </span>
        </button>
        {!isPlanning && (
          <div role="group" aria-label="What a tap does" className="flex">
            {(
              [
                ["look", "Look", LookGlyph],
                ["hide", "Hide", HatGlyph],
              ] as const
            ).map(([id, word, Glyph]) => (
              <button
                key={id}
                type="button"
                data-testid={`way-${id}`}
                aria-pressed={way === id}
                className={`relative flex h-14 w-15 flex-col items-center justify-center text-[#fbf0d9] transition-opacity aria-[pressed=false]:opacity-50 aria-pressed:text-[#ffe3ad] ${GLOW} ${PART} ${FOCUS}`}
                {...tap(() => game.current?.setWay(id))}
              >
                <Glyph className="size-7" />
                <span
                  className={`pt-0.5 text-[0.8125rem] leading-none ${TEXT} ${SHADE}`}
                >
                  {word}
                </span>
                {way === id && (
                  <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[#ffcf7a]" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className={`absolute right-0 bottom-0 ${SAFE_INSETS}`}>
        <button
          ref={fast}
          type="button"
          hidden
          data-testid="fast-forward"
          aria-pressed="false"
          className={`group/fast absolute right-[max(0.75rem,env(safe-area-inset-right))] bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] max-sm:bottom-[calc(env(safe-area-inset-bottom)+11rem)] flex h-12 items-center gap-1.5 px-2 whitespace-nowrap text-[#fbf0d9] aria-pressed:text-[#ffcf7a] ${GLOW} ${PART} ${FOCUS} [&[hidden]]:hidden`}
          {...tap(() => hands()?.hurry())}
        >
          <FastGlyph className="size-6" />
          <span className={`text-sm leading-none ${TEXT} ${SHADE}`}>
            Fast forward
          </span>
          <span className="absolute inset-x-2 bottom-1.5 hidden h-0.5 rounded-full bg-[#ffcf7a] group-aria-pressed/fast:block" />
        </button>
        <button
          ref={shh}
          type="button"
          hidden
          data-testid="shh"
          aria-label="Shh. Hold to keep the giggle in."
          className={`relative size-20 text-[#fbf0d9] opacity-45 transition-[opacity,scale] duration-200 data-[on=true]:scale-110 data-[on=true]:opacity-100 ${GLOW} touch-none cursor-pointer select-none [-webkit-touch-callout:none] [&[hidden]]:hidden ${FOCUS}`}
          {...hold((isOn) => hands()?.hush(isOn))}
        >
          <svg
            viewBox="0 0 72 72"
            aria-hidden="true"
            className="absolute inset-0 size-full"
          >
            <circle cx="36" cy="36" r="30" fill="#1b2036" fillOpacity=".55" />
            <circle
              ref={breath}
              cx="36"
              cy="36"
              r="27"
              fill="#8ccbe4"
              fillOpacity=".55"
              className="origin-center"
            />
            <circle
              cx="36"
              cy="36"
              r="30"
              fill="none"
              stroke="#fbf0d9"
              strokeOpacity=".4"
              strokeWidth="3"
            />
            <circle
              ref={giggle}
              cx="36"
              cy="36"
              r="30"
              fill="none"
              strokeWidth="6"
              strokeDasharray={ROUND}
              transform="rotate(-90 36 36)"
            />
          </svg>
          <span
            className={`absolute inset-0 flex flex-col items-center justify-center text-xl leading-none ${DISPLAY} ${SHADE}`}
          >
            <ShhGlyph className="size-7" />
            Shh
          </span>
        </button>
      </div>

      {isPlanning && (
        <div className={`absolute right-0 bottom-0 ${SAFE_INSETS}`}>
          <button
            type="button"
            data-testid="ready"
            onClick={onReady}
            className={`${MAIN} m-2 px-6!`}
          >
            Ready!
          </button>
        </div>
      )}
    </div>
  );
}
