"use client";

import { useEffect, useRef } from "react";
import { aimOf, readingOf } from "@/lib/tattletale/gran/aim";
import { emptyPlace } from "@/lib/tattletale/kid";
import { KINDS } from "@/lib/tattletale/kinds";
import { linkOf, roomAt } from "@/lib/tattletale/house/space";
import type { Round } from "@/lib/tattletale/types";
import { numberWord } from "@/lib/tattletale/voice/script";
import { SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { Eye } from "../engine/eye";
import type { Game } from "../engine/Game";
import { arrowsOf } from "../engine/hands";
import {
  bodyPoint,
  floorY,
  linkPoint,
  TALL,
  thingPoint,
  Z_WALK,
  type Vec,
} from "../engine/layout";
import { GlassesGlyph, HatGlyph, HomeGlyph, KettleGlyph } from "./Glyphs";
import { DISPLAY, SHADE, TEXT } from "./style";

export type Frames = Set<(g: Game) => void>;

interface HudProps {
  frames: Frames;
}

export const at = (o: HTMLElement, x: number, y: number) => {
  o.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
};
const show = (o: HTMLElement | SVGElement, k: number) => {
  const was = o.style.opacity;
  const is = k.toFixed(2);
  if (was !== is) o.style.opacity = is;
};

/** As many as can be on one floor, and as many as you can have emptied. */
const ARROWS = 5;
const GAPS = 3;

/** Where your feet will go, from here to there, on the screen. */
function routeOn(r: Round, eye: Eye, v: Vec): [number, number][] {
  const { kid, house } = r;
  const out: [number, number][] = [];
  const add = () => {
    const a = eye.toScreen(v.x, v.y + 0.06, v.z);
    out.push([a.x, a.y]);
  };
  bodyPoint(house, kid.at, v);
  add();
  let { f } = kid.at;
  let on = kid.at.link ? kid.at.t : -1;
  for (const leg of kid.legs) {
    if ("walk" in leg) {
      v.x = leg.walk;
      v.y = floorY(f);
      v.z = Z_WALK;
      add();
    } else {
      const link = linkOf(house, leg.link);
      const to = leg.isUp ? 1 : 0;
      const from = on >= 0 ? on : 1 - to;
      for (let i = 1; i <= 8; i += 1) {
        linkPoint(link, from + ((to - from) * i) / 8, v);
        add();
      }
      f = leg.isUp ? link.b.f : link.a.f;
    }
    on = -1;
  }
  return out;
}

/** The middle of the top of something, by its key or its name. */
function topOf(r: Round, target: number | string, v: Vec): boolean {
  if (typeof target === "string") {
    const s = r.house.spots.find((o) => o.id === target);
    if (!s) return false;
    v.x = s.x;
    v.y = floorY(s.f) + (s.kind === "bed" ? 1 : 1.7);
    v.z = -0.9;
    return true;
  }
  const t = r.things.find((o) => o.key === target);
  const kind = t?.kind ?? r.kid.as;
  if (!kind) return false;
  thingPoint(r.house, kind, t ?? r.kid.at, v);
  v.y += KINDS[kind].tall;
  return true;
}

/**
 * What is written on the night while you play: the count over Gran, a line for
 * the kettle, the way your feet will go, and what she is up to. It is moved by
 * hand, so React has nothing to do. What can be pressed is in Controls.tsx.
 */
export default function Hud({ frames }: HudProps) {
  const count = useRef<HTMLDivElement>(null);
  const few = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const chime = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLDivElement>(null);
  const way = useRef<SVGPathElement>(null);
  const end = useRef<SVGGElement>(null);
  const reading = useRef<HTMLDivElement>(null);
  const aim = useRef<HTMLDivElement>(null);
  const arrows = useRef<(HTMLDivElement | null)[]>([]);
  const gaps = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    let said = -1;
    const onFrame = (g: Game) => {
      const { round: r, eye, hands } = g;
      const w = eye.width;
      const isPlay = g.mode === "play";
      const isHide = isPlay && hands.way === "hide";
      const { kid, gran } = r;
      const isHid = kid.as !== null || kid.spot !== null;

      // Gran, counting.
      bodyPoint(r.house, gran.at, v);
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
          Math.max(70, Math.min(eye.height - 120, a.y))
        );
        show(few.current!, r.isSettled ? 1 : 0);
      }

      // What she is reading, and what she is about to lay a hand on.
      const read = isPlay && r.phase === "hunt" ? readingOf(r) : null;
      show(reading.current!, read === null ? 0 : 1);
      if (read !== null) {
        const room = roomAt(r.house, gran.at);
        const y = floorY(room.f) + TALL - 0.06;
        const p = eye.toScreen(room.x0 + 0.15, y, 0.6);
        const q = eye.toScreen(room.x1 - 0.15, y, 0.6);
        at(reading.current!, p.x, p.y);
        reading.current!.style.width = `${Math.max(0, q.x - p.x).toFixed(1)}px`;
        (reading.current!.children[1] as HTMLElement).style.transform =
          `scaleX(${read.toFixed(3)})`;
      }
      const target = isPlay && r.phase === "hunt" ? aimOf(r) : null;
      const isAimed = target !== null && topOf(r, target, v);
      show(aim.current!, isAimed ? 1 : 0);
      if (isAimed) {
        const p = eye.toScreen(v.x, v.y, v.z);
        const isYou =
          typeof target === "string"
            ? target === kid.spot
            : target === r.things.length;
        at(aim.current!, p.x, p.y - (isYou ? 44 : 12));
      }

      // The kettle.
      show(time.current!, isPlay && r.phase === "hunt" ? 1 : 0);
      left.current!.style.transform = `scaleX(${Math.min(1, r.hunted / r.night.hunt).toFixed(4)})`;
      chime.current!.style.left = `${(r.night.chime / r.night.hunt) * 100}%`;
      chime.current!.dataset.lit = String(r.isClockLit);

      // You: the hat is always over you, whatever you are.
      if (kid.as) thingPoint(r.house, kid.as, kid.at, v);
      else bodyPoint(r.house, kid.at, v);
      const thing = r.things.find((t) => t.key === kid.carrying);
      const tall = kid.as
        ? KINDS[kid.as].tall
        : kid.spot
          ? 1.35
          : thing && KINDS[thing.kind].size !== "small"
            ? 1.1 + Math.min(1, KINDS[thing.kind].tall)
            : 1.25;
      const k = eye.toScreen(v.x, v.y + tall, v.z);
      show(
        you.current!,
        g.mode === "plan" || (isPlay && (isHid || r.phase === "count")) ? 1 : 0
      );
      at(you.current!, k.x, k.y - 6);
      you.current!.dataset.hid = String(isHid);

      // Where you said you'd go.
      const isGoing = isHide && kid.legs.length > 0;
      show(way.current!, isGoing ? 1 : 0);
      show(end.current!, isGoing ? 1 : 0);
      if (isGoing) {
        const line = routeOn(r, eye, v);
        way.current!.setAttribute(
          "d",
          `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`
        );
        way.current!.dataset.run = String(kid.isRunning);
        const [x, y] = line[line.length - 1];
        end.current!.setAttribute(
          "transform",
          `translate(${x.toFixed(1)} ${y.toFixed(1)})`
        );
      }

      // Ways up and down from here; places you have emptied; places to get
      // behind.
      const up = isHide && !isHid ? arrowsOf(r) : [];
      arrows.current.forEach((o, i) => {
        if (!o) return;
        const b = up[i];
        show(o, b ? 1 : 0);
        if (!b) return;
        const p = eye.toScreen(b.x, b.y, b.z);
        at(o, p.x, p.y);
        (o.firstElementChild as SVGElement).style.transform = b.isUp
          ? ""
          : "rotate(180deg)";
      });
      const empty =
        isHide && !isHid
          ? r.things.flatMap((t) => {
              const p = emptyPlace(r, t.key);
              return p ? [{ kind: t.kind, p }] : [];
            })
          : [];
      gaps.current.forEach((o, i) => {
        if (!o) return;
        const b = empty[i];
        show(o, b ? 1 : 0);
        if (!b) return;
        thingPoint(r.house, b.kind, b.p, v);
        const p = eye.toScreen(v.x, v.y, v.z);
        at(o, p.x, p.y);
        const ring = o.firstElementChild as HTMLElement;
        const wide = Math.max(34, KINDS[b.kind].half * 2 * eye.scale + 10);
        const high = Math.max(40, KINDS[b.kind].tall * eye.scale);
        ring.style.width = `${wide.toFixed(0)}px`;
        ring.style.height = `${high.toFixed(0)}px`;
      });
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames]);

  const spot =
    "pointer-events-none absolute top-0 left-0 opacity-0 will-change-transform";
  const glow = "drop-shadow-[0_0_4px_rgba(8,10,20,.95)]";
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
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <path
          ref={way}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="0.1 13"
          className={`stroke-[#ffe3ad] stroke-[5] opacity-0 data-[run=true]:stroke-[#ffb64a] data-[run=true]:stroke-[7] ${glow}`}
        />
        <g ref={end} className={`opacity-0 ${glow}`}>
          <ellipse
            rx="15"
            ry="6"
            fill="none"
            stroke="#ffe3ad"
            strokeWidth="3"
          />
        </g>
      </svg>
      {Array.from({ length: GAPS }, (_, i) => (
        <div
          key={i}
          ref={(o) => void (gaps.current[i] = o)}
          className={`${spot} transition-opacity duration-300`}
        >
          <div className="absolute flex -translate-x-1/2 -translate-y-full items-center justify-center rounded-xl border-2 border-dashed border-[#ffe3ad]/90">
            <HatGlyph className={`size-6 text-[#ffe3ad] ${glow}`} />
          </div>
        </div>
      ))}
      {Array.from({ length: ARROWS }, (_, i) => (
        <div
          key={i}
          ref={(o) => void (arrows.current[i] = o)}
          className={`${spot} transition-opacity duration-200`}
        >
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className={`absolute -mt-4 -ml-4 size-8 ${glow}`}
          >
            <path
              d="M7 19l9-9 9 9"
              fill="none"
              stroke="#fbf0d9"
              strokeWidth="4.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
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
      <div
        ref={reading}
        className={`${spot} h-[3px] transition-opacity duration-200`}
      >
        <div className="absolute inset-0 rounded-full bg-[#ff9a76]/30" />
        <div className="absolute inset-0 origin-left rounded-full bg-[#ff9a76]" />
      </div>
      <div ref={aim} className={`${spot} transition-opacity duration-150`}>
        <GlassesGlyph
          className={`absolute -mt-8 -ml-4 size-8 text-[#ff9a76] ${glow}`}
        />
        <svg
          viewBox="0 0 16 10"
          aria-hidden="true"
          className={`absolute -mt-1 -ml-2 h-2.5 w-4 fill-[#ff9a76] ${glow}`}
        >
          <path d="M1 1h14l-7 8z" />
        </svg>
      </div>
      <div
        ref={you}
        className={`${spot} group transition-opacity duration-200`}
        data-testid="you"
      >
        <HatGlyph
          className={`absolute -mt-9 -ml-3.5 size-7 text-[#fbf0d9] group-data-[hid=true]:text-[#ffcf7a] ${glow}`}
        />
        <svg
          viewBox="0 0 16 10"
          aria-hidden="true"
          className={`absolute -mt-2 -ml-1.5 h-2 w-3 fill-[#fbf0d9] group-data-[hid=true]:fill-[#ffcf7a] ${glow}`}
        >
          <path d="M1 1h14l-7 8z" />
        </svg>
      </div>
    </div>
  );
}
