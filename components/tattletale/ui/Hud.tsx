"use client";

import { useLayoutEffect, useRef } from "react";
import { aimOf, readingOf } from "@/lib/tattletale/gran/aim";
import { isHid } from "@/lib/tattletale/kid";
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
  kidPoint,
  linkPoint,
  TALL,
  thingPoint,
  Z_WALK,
  type Vec,
} from "../engine/layout";
import { GlassesGlyph, HatGlyph, HomeGlyph, KettleGlyph } from "./Glyphs";
import { DISPLAY, GLOW, SHADE } from "./style";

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

/**
 * Where her count is written: over her, or at the edge she is beyond. Up at the
 * top it keeps clear of Leave and the menu in the corners.
 */
export function countAt(
  her: { x: number; y: number },
  w: number,
  h: number
): { x: number; y: number } {
  const y = Math.max(70, Math.min(h - 120, her.y));
  const side = 40 + 115 * Math.max(0, Math.min(1, (230 - y) / 50));
  return { x: Math.max(side, Math.min(w - side, her.x)), y };
}

/**
 * From inside a room: over her too, if she is in it. If not it is at the top,
 * and on a low screen it always is, beside the words.
 */
export function countIn(
  her: { x: number; y: number } | null,
  w: number,
  h: number
): { x: number; y: number } {
  if (h < 500) return { x: w * 0.76, y: 52 };
  if (!her) return { x: w / 2, y: 78 };
  const { x, y } = countAt(her, w, h);
  return { x: Math.max(62, Math.min(w - 62, x)), y };
}

/** As many as can be on one floor. */
const ARROWS = 5;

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
    v.y = floorY(s.f) + (s.most ?? 1.7);
    v.z = -0.9;
    return true;
  }
  const t = r.things.find((o) => o.key === target);
  const kind = t?.kind ?? r.kid.as;
  if (!kind) return false;
  if (t) thingPoint(r.house, t, v);
  else kidPoint(r, v);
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
  const time = useRef<HTMLDivElement>(null);
  const left = useRef<HTMLDivElement>(null);
  const chime = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLDivElement>(null);
  const way = useRef<SVGPathElement>(null);
  const end = useRef<SVGGElement>(null);
  const reading = useRef<HTMLDivElement>(null);
  const aim = useRef<HTMLDivElement>(null);
  const arrows = useRef<(HTMLDivElement | null)[]>([]);
  const chances = useRef<HTMLDivElement>(null);

  // Gone at the same moment as what it moves about: a picture may come between.
  useLayoutEffect(() => {
    const v = { x: 0, y: 0, z: 0 };
    let said = -1;
    const onFrame = (g: Game) => {
      const { round: r, eye, hands } = g;
      const w = eye.width;
      const h = eye.height;
      const isPlay = g.mode === "play";
      const isHide = isPlay && hands.way === "hide";
      const { kid, gran } = r;
      const isIn = isHid(r);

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
        count.current!.dataset.fast = String(r.isHurried);
        const c = eye.isInside
          ? countIn(roomAt(r.house, gran.at) === eye.inRoom ? a : null, w, h)
          : countAt(a, w, h);
        at(count.current!, c.x, c.y);
      }

      // What she is reading, and what she is about to lay a hand on.
      const read = isPlay && r.phase === "hunt" ? readingOf(r) : null;
      show(reading.current!, read === null ? 0 : 1);
      if (read !== null) {
        const room = roomAt(r.house, gran.at);
        const y = floorY(room.f) + TALL - 0.06;
        const p = eye.toScreen(room.x0 + 0.15, y, 0.6);
        const q = eye.toScreen(room.x1 - 0.15, y, 0.6);
        // In the room with her there is no ceiling to draw it along: over her.
        if (eye.isInside) {
          const over = eye.toScreen(gran.at.x, floorY(room.f) + 2.02, Z_WALK);
          p.x = over.x - 54;
          q.x = over.x + 54;
          p.y = q.y = Math.max(54, over.y);
          if (room !== eye.inRoom) show(reading.current!, 0);
        }
        at(reading.current!, p.x, p.y);
        reading.current!.style.width = `${Math.max(0, q.x - p.x).toFixed(1)}px`;
        (reading.current!.children[1] as HTMLElement).style.transform =
          `scaleX(${read.toFixed(3)})`;
        // Behind what she is thinking, never across it.
        const { cloud } = g.look;
        const c = cloud.group.position;
        const isOver =
          !eye.isInside &&
          cloud.group.visible &&
          Math.abs(c.y - y) < 0.44 * cloud.size;
        const [from, to] = [-cloud.half, cloud.half].map((d) =>
          Math.max(
            0,
            Math.min(q.x - p.x, eye.toScreen(c.x + d, c.y, c.z).x - p.x)
          ).toFixed(1)
        );
        reading.current!.style.clipPath = isOver
          ? `polygon(0 0, ${from}px 0, ${from}px 100%, ${to}px 100%, ${to}px 0, 100% 0, 100% 101%, 0 101%)`
          : "none";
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
      // How often she may still find you.
      const last = String(r.night.finds - r.finds);
      if (chances.current!.dataset.left !== `${last}/${r.night.finds}`) {
        chances.current!.dataset.left = `${last}/${r.night.finds}`;
        chances.current!.setAttribute("aria-label", `Chances left: ${last}`);
        [...chances.current!.children].forEach((o, i) => {
          // On some nights she gives you one fewer.
          o.classList.toggle("hidden", i >= r.night.finds);
          (o as HTMLElement).dataset.gone = String(i < r.finds);
        });
      }

      // You: the hat is always over you, whatever you are.
      kidPoint(r, v);
      const thing = r.things.find((t) => t.key === kid.carrying);
      const tall = kid.as
        ? KINDS[kid.as].tall
        : thing && KINDS[thing.kind].size !== "small"
          ? 1.1 + Math.min(1, KINDS[thing.kind].tall)
          : 1.25;
      const k = eye.toScreen(v.x, v.y + tall, v.z);
      show(
        you.current!,
        g.mode === "plan" || (isPlay && (isIn || r.phase === "count")) ? 1 : 0
      );
      at(you.current!, k.x, k.y - 6);
      you.current!.dataset.hid = String(isIn);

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

      // Ways up and down from here.
      const up = isHide && !isIn ? arrowsOf(r) : [];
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
          className="flex h-12 items-center gap-3 opacity-0 transition-opacity duration-500 short:h-8"
        >
          <div ref={chances} role="img" className="flex" data-testid="chances">
            {Array.from({ length: 3 }, (_, i) => (
              <HatGlyph
                key={i}
                className={`size-6 text-[#fbf0d9]/50 transition-opacity duration-500 ${GLOW}`}
              />
            ))}
          </div>
          {/* The evening, as a wire: the clock strikes, and then the kettle. */}
          <div className="relative h-0.5 w-34 max-sm:w-30 rounded-full bg-[#fbf0d9]/35 shadow-[0_0_10px_rgba(8,10,20,.6)] sm:w-64">
            <div
              ref={left}
              className="absolute inset-0 origin-left rounded-full bg-[#ffcf7a] shadow-[0_0_8px_1px_rgba(255,190,90,.6)]"
            />
            <div
              ref={chime}
              className={`absolute top-1/2 size-7 -translate-x-1/2 -translate-y-[62%] text-[#fbf0d9] transition-[color,scale] duration-300 data-[lit=true]:scale-125 data-[lit=true]:text-[#ffc35c] ${GLOW}`}
            >
              <HomeGlyph className="size-full fill-[#1a2349]" />
            </div>
          </div>
          <KettleGlyph
            className={`-ml-1 size-7 fill-[#1a2349] text-[#fbf0d9] ${GLOW}`}
          />
        </div>
      </div>
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        <path
          ref={way}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="0.1 12"
          className={`stroke-[#ffe3ad] stroke-[4.5] opacity-0 data-[run=true]:stroke-[#ffb64a] data-[run=true]:stroke-[6.5] ${GLOW}`}
        />
        <g ref={end} className={`opacity-0 ${GLOW}`}>
          <ellipse
            rx="15"
            ry="6"
            fill="none"
            stroke="#ffe3ad"
            strokeWidth="2.4"
          />
        </g>
      </svg>
      {Array.from({ length: ARROWS }, (_, i) => (
        <div
          key={i}
          ref={(o) => void (arrows.current[i] = o)}
          className={`${spot} transition-opacity duration-200`}
        >
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className={`absolute -mt-4 -ml-4 size-8 ${GLOW}`}
          >
            <path
              d="M7 19l9-9 9 9"
              fill="none"
              stroke="#fbf0d9"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
      <div ref={count} className={`group ${spot}`} data-testid="count">
        <div
          className={`absolute -translate-x-1/2 -translate-y-full text-6xl leading-none text-[#fbf0d9] tabular-nums group-data-[fast=true]:text-[#ffcf7a] short:text-5xl ${DISPLAY} ${SHADE}`}
        />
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
          className={`absolute -mt-8 -ml-4 size-8 text-[#ff9a76] ${GLOW}`}
        />
        <svg
          viewBox="0 0 16 10"
          aria-hidden="true"
          className={`absolute -mt-1 -ml-2 h-2.5 w-4 fill-[#ff9a76] ${GLOW}`}
        >
          <path d="M1 1h14l-7 8z" />
        </svg>
      </div>
      <div
        ref={you}
        className={`${spot} group transition-opacity duration-200`}
        data-testid="you"
      >
        <HatGlyph className={`absolute -mt-9 -ml-3.5 size-7 ${GLOW}`} />
        <svg
          viewBox="0 0 16 10"
          aria-hidden="true"
          className={`absolute -mt-1.5 -ml-1.5 h-2 w-3 fill-[#fbf0d9] group-data-[hid=true]:fill-[#ffcf7a] ${GLOW}`}
        >
          <path d="M1 1h14l-7 8z" />
        </svg>
      </div>
    </div>
  );
}
