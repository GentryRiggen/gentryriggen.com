"use client";

import { useEffect, useRef } from "react";
import { KINDS } from "@/lib/tattletale/kinds";
import { numberWord } from "@/lib/tattletale/voice/script";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import { bodyPoint, thingPoint } from "../engine/layout";
import { GlassesGlyph, HomeGlyph, KettleGlyph } from "./Glyphs";
import { DISPLAY, SHADE, TEXT } from "./style";

export type Frames = Set<(g: Game) => void>;

interface HudProps {
  frames: Frames;
}

const ROUND = 2 * Math.PI * 26;

/**
 * What is written on the night while you hide: the count over Gran, a line
 * for the kettle, and a ring round you as the giggle grows. It is moved by
 * hand, so React has nothing to do while you play.
 */
export default function Hud({ frames }: HudProps) {
  const count = useRef<HTMLDivElement>(null);
  const few = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const chime = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLDivElement>(null);
  const giggle = useRef<SVGCircleElement>(null);
  const breath = useRef<SVGCircleElement>(null);
  const here = useRef<SVGPathElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLDivElement>(null);
  const edge = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    let said = -1;
    const at = (o: HTMLElement, x: number, y: number) => {
      o.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    };
    const show = (o: HTMLElement | SVGElement, k: number) => {
      o.style.opacity = k.toFixed(2);
    };
    const onFrame = (g: Game) => {
      const { round: r, eye, hands } = g;
      const w = eye.width;
      const h = eye.height;
      const isPlay = g.mode === "play";

      // Gran, counting; or where she is, when the picture doesn't reach.
      bodyPoint(r.house, r.gran.at, v);
      const a = eye.toScreen(v.x, v.y + 2.05, v.z);
      const isCount = isPlay && r.phase === "count";
      show(count.current!, isCount ? 1 : 0);
      if (isCount) {
        const n = Math.max(1, Math.ceil(r.toCount));
        if (n !== said) {
          said = n;
          count.current!.firstElementChild!.textContent = String(n);
          count.current!.setAttribute("aria-label", numberWord(n));
        }
        at(
          count.current!,
          Math.max(40, Math.min(w - 40, a.x)),
          Math.max(70, a.y)
        );
        show(few.current!, r.isSettled ? 1 : 0);
      }
      const isOff = isPlay && (a.x < -10 || a.x > w + 10);
      show(edge.current!, isOff ? 1 : 0);
      if (isOff) {
        const side = a.x < 0 ? -1 : 1;
        at(
          edge.current!,
          side < 0 ? 42 : w - 42,
          Math.max(90, Math.min(h - 60, a.y + 40))
        );
        (edge.current!.lastElementChild as HTMLElement).style.transform =
          `translateX(${side * 30}px) rotate(${side < 0 ? 180 : 0}deg)`;
      }

      // The kettle.
      show(time.current!, isPlay && r.phase === "hunt" ? 1 : 0);
      left.current!.style.transform = `scaleX(${Math.min(1, r.hunted / r.night.hunt).toFixed(4)})`;
      chime.current!.style.left = `${(r.night.chime / r.night.hunt) * 100}%`;
      chime.current!.dataset.lit = String(r.isClockLit);

      // You.
      const { kid } = r;
      const isThing = kid.as !== null;
      if (kid.as) thingPoint(r.house, kid.as, kid.at, v);
      else bodyPoint(r.house, kid.at, v);
      const tall = kid.as ? KINDS[kid.as].tall : kid.spot ? 1.35 : 1.25;
      const k = eye.toScreen(v.x, v.y + tall, v.z);
      const isHid = isThing || kid.spot !== null;
      const isTickled = isPlay && isHid && (kid.giggle > 0.04 || kid.isHolding);
      at(you.current!, k.x, k.y - 30);
      show(you.current!, isPlay && (isHid || r.phase === "count") ? 1 : 0);
      show(here.current!, isTickled ? 0 : 0.85);
      giggle.current!.style.strokeDashoffset = String(ROUND * (1 - kid.giggle));
      giggle.current!.style.stroke = kid.giggle > 0.72 ? "#ff7a5c" : "#ffcf7a";
      breath.current!.style.strokeDashoffset = String(ROUND * (1 - kid.breath));
      show(
        breath.current!,
        isTickled && (kid.isHolding || kid.breath < 0.98) ? 1 : 0
      );
      show(
        giggle.current!.parentElement!.firstElementChild as SVGElement,
        isTickled ? 0.5 : 0
      );
      show(giggle.current!, isTickled ? 1 : 0);

      // Your thumb, and where you said you'd go.
      const s = isPlay ? hands.stick : null;
      show(stick.current!, s ? 1 : 0);
      if (s) {
        at(stick.current!, s.x, s.y);
        const far = Math.max(1, Math.hypot(s.dx, s.dy) / 46);
        at(knob.current!, s.dx / far, s.dy / far);
        stick.current!.dataset.run = String(s.isRun);
      }
      const m = hands.mark;
      const age = m ? (performance.now() - m.at) / 550 : 1;
      show(mark.current!, isPlay && age < 1 ? 1 - age : 0);
      if (m && age < 1) {
        const q = eye.toScreen(m.x, m.y, m.z);
        at(mark.current!, q.x, q.y);
        (mark.current!.firstElementChild as HTMLElement).style.transform =
          `scale(${0.5 + age * 0.8}, ${0.2 + age * 0.3})`;
      }
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames]);

  const spot =
    "pointer-events-none absolute top-0 left-0 opacity-0 will-change-transform";
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      data-testid="hud"
    >
      <div
        className={`absolute inset-x-0 top-0 flex justify-center ${SAFE_TOP}`}
      >
        <div
          ref={time}
          className="mt-2 flex items-center gap-2.5 opacity-0 transition-opacity duration-500"
        >
          <div className="relative h-[3px] w-40 rounded-full bg-[#fbf0d9]/30 shadow-[0_0_10px_rgba(8,10,20,.5)] sm:w-56">
            <div
              ref={left}
              className="absolute inset-0 origin-left rounded-full bg-[#fbf0d9]"
            />
            <div
              ref={chime}
              className="absolute top-1/2 size-6 -translate-x-1/2 -translate-y-1/2 text-[#fbf0d9] drop-shadow-[0_0_3px_rgba(8,10,20,.9)] transition-[color,scale] duration-300 data-[lit=true]:scale-125 data-[lit=true]:text-[#ffc35c]"
            >
              <HomeGlyph className="size-full fill-[#1b2036]" />
            </div>
          </div>
          <KettleGlyph className="size-7 text-[#fbf0d9] drop-shadow-[0_0_3px_rgba(8,10,20,.9)]" />
        </div>
      </div>
      <div ref={mark} className={spot}>
        <div className="-mt-5 -ml-5 size-10 rounded-full border-[3px] border-[#ffe3ad]" />
      </div>
      <div ref={count} className={spot} data-testid="count">
        <div
          className={`absolute -translate-x-1/2 -translate-y-full text-6xl leading-none text-[#fbf0d9] tabular-nums short:text-5xl ${DISPLAY} ${SHADE}`}
        />
        <div
          ref={few}
          className={`absolute top-0 -translate-x-1/2 text-base whitespace-nowrap text-[#ffcf7a] opacity-0 transition-opacity ${TEXT} ${SHADE}`}
        >
          skip a few
        </div>
      </div>
      <div ref={edge} className={`${spot} transition-opacity duration-200`}>
        <GlassesGlyph className="absolute -mt-5 -ml-5 size-10 text-[#fbf0d9] drop-shadow-[0_0_5px_rgba(8,10,20,1)]" />
        <svg
          viewBox="0 0 12 20"
          aria-hidden="true"
          className="absolute -mt-2.5 -ml-1.5 h-5 w-3 fill-[#fbf0d9] drop-shadow-[0_0_5px_rgba(8,10,20,1)]"
        >
          <path d="M2 2l8 8-8 8z" />
        </svg>
      </div>
      <div
        ref={you}
        className={`${spot} transition-opacity duration-200`}
        data-testid="you"
      >
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className="absolute -mt-7 -ml-7 size-14 overflow-visible drop-shadow-[0_0_4px_rgba(8,10,20,.8)]"
        >
          <circle
            cx="32"
            cy="32"
            r="26"
            fill="none"
            stroke="#10131f"
            strokeWidth="7"
          />
          <circle
            ref={giggle}
            cx="32"
            cy="32"
            r="26"
            fill="none"
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={ROUND}
            transform="rotate(-90 32 32)"
          />
          <circle
            ref={breath}
            cx="32"
            cy="32"
            r="26"
            fill="#fbf0d9"
            fillOpacity=".12"
            stroke="#a9dcf0"
            strokeWidth="4"
            strokeDasharray={ROUND}
            transform="rotate(-90 32 32) translate(32 32) scale(.68) translate(-32 -32)"
          />
          <path ref={here} d="M24 42h16l-8 11z" fill="#fbf0d9" />
        </svg>
      </div>
      <div ref={stick} className={`${spot} group`}>
        <div className="absolute -mt-12 -ml-12 size-24 rounded-full border-2 border-[#fbf0d9]/35 group-data-[run=true]:border-[#ffcf7a]/80" />
        <div ref={knob} className="absolute">
          <div className="-mt-5 -ml-5 size-10 rounded-full bg-[#fbf0d9]/45 group-data-[run=true]:bg-[#ffcf7a]/80" />
        </div>
      </div>
    </div>
  );
}
