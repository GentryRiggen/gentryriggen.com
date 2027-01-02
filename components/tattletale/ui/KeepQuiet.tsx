"use client";

import { type RefObject, useLayoutEffect, useRef } from "react";
import { isUsingKid } from "@/lib/tattletale/gran/act";
import { gapTo } from "@/lib/tattletale/gran/view";
import { isHid } from "@/lib/tattletale/kid";
import {
  isComing,
  isSwelling,
  type Quiet,
  swellOf,
  tickleOf,
} from "@/lib/tattletale/quiet";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import { kidPoint } from "../engine/layout";
import type { Frames } from "./Hud";
import { GLOW } from "./style";

interface KeepQuietProps {
  frames: Frames;
  game: RefObject<Game | null>;
}

/** The picture is this wide, in its own units. */
const SIZE = 160;
const MID = SIZE / 2;
const RIM = 70;
const ROUND = 2 * Math.PI * RIM;
/** As far as this is all the way over, in pixels. */
const SLIDE = 62;
/** Nobody has to be more exact than a fingertip. */
const TIP = 46;
const MOST = 6;
/** You are under the thumb if you are as near to the corner as this. */
const CLEAR = 250;

const spotOf = (b: { x: number; y: number }) => ({
  x: 34 + b.x * (SIZE - 68),
  y: 34 + b.y * (SIZE - 68),
});

/**
 * By the thumb, while Gran is near: whichever small game it is (quiet.ts),
 * and the giggle itself round the rim. Only there when it is wanted, and
 * nothing in it says what she thinks.
 */
export default function KeepQuiet({ frames, game }: KeepQuietProps) {
  const root = useRef<HTMLDivElement>(null);
  const rim = useRef<SVGCircleElement>(null);
  const parts = useRef<Partial<Record<Quiet["id"] | "idle", SVGGElement>>>({});
  const disc = useRef<SVGCircleElement>(null);
  const cup = useRef<SVGGElement>(null);
  const knob = useRef<SVGCircleElement>(null);
  const nose = useRef<SVGGElement>(null);
  const fingers = useRef<SVGGElement>(null);
  const bubbles = useRef<(SVGGElement | null)[]>([]);
  const held = useRef<{ id: number; x: number; from: number } | null>(null);

  useLayoutEffect(() => {
    const onFrame = (g: Game) => {
      const { round: r } = g;
      const { kid } = r;
      const el = root.current!;
      const q = kid.quiet;
      const isClose = r.phase === "hunt" && (gapTo(r) < 3.6 || isUsingKid(r));
      const isOn =
        g.mode === "play" &&
        isHid(r) &&
        !r.ending &&
        (q !== null || isClose || kid.giggle > 0.05);
      const isNew = isOn && (el.hidden || (q && el.dataset.game === "idle"));
      if (el.hidden === isOn) el.hidden = !isOn;
      if (!isOn) return;
      // Never over you, or over what she is doing to you.
      if (isNew) {
        const v = { x: 0, y: 0, z: 0 };
        kidPoint(r, v);
        const { x, y } = g.eye.toScreen(v.x, v.y, v.z);
        const box = el.parentElement!;
        const all = box.parentElement!;
        // On a phone held upright the whole house is above it (eye.ts).
        const isUpright =
          all.clientWidth < 640 && all.clientHeight > all.clientWidth;
        box.dataset.side =
          !isUpright &&
          x > all.clientWidth - CLEAR &&
          y > all.clientHeight - CLEAR
            ? "left"
            : "right";
      }
      const id = q?.id ?? "idle";
      if (el.dataset.game !== id) {
        el.dataset.game = id;
        for (const [name, part] of Object.entries(parts.current))
          part.style.display = name === id ? "" : "none";
      }
      rim.current!.style.strokeDashoffset = String(
        ROUND * (1 - Math.min(1, kid.giggle))
      );
      rim.current!.style.stroke = kid.giggle > 0.72 ? "#ff7a5c" : "#ffcf7a";
      if (!q) return;
      el.dataset.down = String(kid.touch.isDown);
      if (q.id === "breathe") {
        disc.current!.style.transform = `scale(${(0.3 + 0.7 * swellOf(q)).toFixed(3)})`;
        disc.current!.style.fill =
          isSwelling(q) === kid.touch.isDown ? "#8ccbe4" : "#ff9a76";
      } else if (q.id === "balance") {
        cup.current!.style.transform = `rotate(${(q.tilt * 48).toFixed(1)}deg)`;
        knob.current!.style.transform = `translateX(${(q.lean * 46).toFixed(1)}px)`;
      } else if (q.id === "sneeze") {
        const k = tickleOf(q);
        nose.current!.style.transform = `scale(${(0.72 + k * 0.5).toFixed(3)})`;
        nose.current!.style.fill = isComing(q) ? "#ff7a5c" : "#f2b79a";
        fingers.current!.style.opacity = kid.touch.isDown ? "1" : "0.28";
        fingers.current!.style.transform = kid.touch.isDown
          ? "none"
          : "translateY(16px)";
      } else
        bubbles.current.forEach((b, i) => {
          if (!b) return;
          const o = q.all[i];
          const isThere = o && q.t >= o.at && !o.went;
          b.style.display = isThere ? "" : "none";
          if (!isThere) return;
          const { x, y } = spotOf(o);
          const k = (q.t - o.at) / o.life;
          b.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(0.5 + 0.6 * k).toFixed(3)})`;
        });
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames]);

  const hands = () => game.current?.hands;
  const quiet = () => game.current?.round.kid.quiet ?? null;
  const release = (e: React.PointerEvent) => {
    if (held.current?.id !== e.pointerId) return;
    held.current = null;
    hands()?.hush(false);
  };
  const part = (id: Quiet["id"] | "idle") => (o: SVGGElement | null) => {
    if (o) parts.current[id] = o;
  };
  return (
    <div
      className={`pointer-events-none absolute right-0 bottom-0 max-sm:bottom-12 data-[side=left]:right-auto data-[side=left]:bottom-14 data-[side=left]:left-0 ${SAFE_INSETS}`}
    >
      <div
        ref={root}
        hidden
        data-testid="quiet"
        role="button"
        tabIndex={-1}
        aria-label="Keep the giggle in."
        className={`pointer-events-auto relative size-40 cursor-pointer rounded-full touch-none select-none [-webkit-touch-callout:none] data-[game=idle]:pointer-events-none max-sm:size-36 short:size-36 [&[hidden]]:hidden ${GLOW}`}
        onPointerDown={(e) => {
          const q = quiet();
          // Any finger catches a titter, whatever the first one is doing.
          if (!held.current) {
            e.currentTarget.setPointerCapture(e.pointerId);
            held.current = {
              id: e.pointerId,
              x: e.clientX,
              from: q?.id === "balance" ? q.lean : 0,
            };
            hands()?.hush(true);
          }
          if (q?.id !== "titters") return;
          const box = e.currentTarget.getBoundingClientRect();
          const k = SIZE / box.width;
          const x = (e.clientX - box.left) * k;
          const y = (e.clientY - box.top) * k;
          let best = -1;
          let least = TIP;
          q.all.forEach((b, i) => {
            if (b.went || q.t < b.at) return;
            const at = spotOf(b);
            const gap = Math.hypot(at.x - x, at.y - y);
            if (gap >= least) return;
            least = gap;
            best = i;
          });
          if (best >= 0) hands()?.pop(best);
        }}
        onPointerMove={(e) => {
          const h = held.current;
          if (h?.id !== e.pointerId || quiet()?.id !== "balance") return;
          hands()?.lean(h.from + (e.clientX - h.x) / SLIDE);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full overflow-visible"
        >
          <circle
            cx={MID}
            cy={MID}
            r={RIM}
            fill="#0d1430"
            fillOpacity=".55"
            stroke="#fbf0d9"
            strokeOpacity=".3"
            strokeWidth="1.8"
          />
          <circle
            ref={rim}
            cx={MID}
            cy={MID}
            r={RIM}
            fill="none"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={ROUND}
            transform={`rotate(-90 ${MID} ${MID})`}
          />
          {/* A finger on the lips: she is near, and nothing tickles yet. */}
          <g
            ref={part("idle")}
            transform="translate(32 32) scale(1.5)"
            fill="none"
            stroke="#fbf0d9"
            strokeWidth="2.2"
            strokeLinecap="round"
          >
            <path d="M22.5 23v2.4M41.5 23v2.4" strokeWidth="4.2" />
            <path d="M17.5 16.5c1.9-1.7 4.8-2 7-1M46.5 16.5c-1.9-1.7-4.8-2-7-1" />
            <path d="M21 36.5h4.5M38.5 36.5H43" />
            <path
              d="M29.2 42V30.500a2.8 2.8 0 0 1 5.6 0V42c4.7-.3 7.2 1.9 7.2 5.5 0 3.3-2.4 6-5.5 6h-6.500c-4 0-6-2.7-6-6 0-2.9 1.8-5 5.2-5.500Z"
              fill="#fbf0d9"
              strokeWidth="1"
            />
          </g>
          <g ref={part("breathe")} style={{ display: "none" }}>
            <circle
              ref={disc}
              cx={MID}
              cy={MID}
              r={RIM - 8}
              fillOpacity=".85"
              className="origin-center"
            />
          </g>
          <g ref={part("balance")} style={{ display: "none" }}>
            <g ref={cup} style={{ transformOrigin: "80px 104px" }}>
              <path
                d="M52 58h56c0 24-10 42-28 42S52 82 52 58Z"
                fill="#fbf0d9"
              />
              <path
                d="M108 66c14-2 16 18-5 20"
                fill="none"
                stroke="#fbf0d9"
                strokeWidth="6"
              />
              <ellipse cx="80" cy="58" rx="28" ry="6" fill="#9c5a34" />
              <path d="M54 104h52" stroke="#fbf0d9" strokeWidth="6" />
            </g>
            <path
              d="M34 126h92"
              stroke="#fbf0d9"
              strokeOpacity=".5"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle ref={knob} cx={MID} cy="126" r="9" fill="#ffcf7a" />
          </g>
          <g ref={part("sneeze")} style={{ display: "none" }}>
            {/* Eyes screwed up, and a nose that is about to go. */}
            <path
              d="M38 50l13 7-13 7M122 50l-13 7 13 7"
              fill="none"
              stroke="#fbf0d9"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <g ref={nose} style={{ transformOrigin: "80px 74px" }}>
              <path d="M73 52c0 14-3 20-9 26-7 7-5 17 4 18 4 .4 6 2 12 2s8-1.6 12-2c9-1 11-11 4-18-6-6-9-12-9-26Z" />
              <path
                d="M69 88c2-2.5 5-2.5 7 0M84 88c2-2.5 5-2.5 7 0"
                fill="none"
                stroke="#5b2c22"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            </g>
            <g ref={fingers} fill="#ffe3ad" className="transition-transform">
              <path d="M145 103.5H66a9.5 9.5 0 0 0 0 19h66Z" />
              <rect
                x="60"
                y="109"
                width="17"
                height="8"
                rx="4"
                fill="#fff6e0"
              />
            </g>
          </g>
          <g ref={part("titters")} style={{ display: "none" }}>
            {Array.from({ length: MOST }, (_, i) => (
              <g
                key={i}
                ref={(o) => {
                  bubbles.current[i] = o;
                }}
                style={{ display: "none" }}
              >
                <circle r="24" fill="#ffcf7a" />
                <path
                  d="M-12-4q4-6 8 0M4-4q4-6 8 0M-10 5q10 12 20 0Z"
                  fill="none"
                  stroke="#5b2c22"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>
        </svg>
      </div>
    </div>
  );
}
