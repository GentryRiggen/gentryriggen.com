"use client";

import { type Ref, useImperativeHandle, useRef } from "react";
import {
  isComing,
  isSwelling,
  type Quiet,
  swellOf,
  tickleOf,
  type Touch,
} from "@/lib/tattletale/quiet";

/** The picture is this wide, in its own units. */
export const SIZE = 160;
const MID = SIZE / 2;
const RIM = 70;
const ROUND = 2 * Math.PI * RIM;
const MOST = 6;

/** Where a titter is in it. */
export const spotOf = (b: { x: number; y: number }) => ({
  x: 34 + b.x * (SIZE - 68),
  y: 34 + b.y * (SIZE - 68),
});

/** Where the finger that shows it goes. */
function pointAt(q: Quiet): { x: number; y: number } {
  if (q.id === "balance") return { x: MID + q.lean * 46, y: 126 };
  if (q.id === "sneeze") return { x: MID + 8, y: 112 };
  if (q.id === "breathe") return { x: MID, y: MID };
  // The one it has just caught, or the next to come.
  const went = q.all.filter((b) => b.went === "caught");
  const was = went[went.length - 1];
  const isStill = was && q.t < was.at + 0.85;
  const next = isStill ? was : q.all.find((b) => !b.went && q.t >= b.at);
  return next ? spotOf(next) : was ? spotOf(was) : { x: MID, y: MID + 22 };
}

export interface QuietView {
  /** That game, or null for only a finger on the lips. */
  draw(q: Quiet | null, hand: Touch, giggle: number): void;
  /** And the hand that shows it; null puts it away. */
  show(q: Quiet | null, hand: Touch, dt: number): void;
}

interface QuietPictureProps {
  ref: Ref<QuietView>;
}

/** What the small games look like, whoever is playing. */
export default function QuietPicture({ ref }: QuietPictureProps) {
  const rim = useRef<SVGCircleElement>(null);
  const parts = useRef<Partial<Record<Quiet["id"] | "idle", SVGGElement>>>({});
  const disc = useRef<SVGCircleElement>(null);
  const cup = useRef<SVGGElement>(null);
  const knob = useRef<SVGCircleElement>(null);
  const nose = useRef<SVGGElement>(null);
  const fingers = useRef<SVGGElement>(null);
  const bubbles = useRef<(SVGGElement | null)[]>([]);
  const hand = useRef<SVGGElement>(null);
  const finger = useRef<SVGGElement>(null);
  const ripple = useRef<SVGCircleElement>(null);
  const at = useRef<{ x: number; y: number; down: number } | null>(null);

  useImperativeHandle(ref, () => {
    let was: string | null = null;
    return {
      draw(q, touch, giggle) {
        const id = q?.id ?? "idle";
        if (was !== id) {
          was = id;
          for (const [name, part] of Object.entries(parts.current))
            part.style.display = name === id ? "" : "none";
        }
        rim.current!.style.strokeDashoffset = String(
          ROUND * (1 - Math.min(1, giggle))
        );
        rim.current!.style.stroke = giggle > 0.72 ? "#ff7a5c" : "#ffcf7a";
        if (!q) return;
        if (q.id === "breathe") {
          disc.current!.style.transform = `scale(${(0.3 + 0.7 * swellOf(q)).toFixed(3)})`;
          disc.current!.style.fill =
            isSwelling(q) === touch.isDown ? "#8ccbe4" : "#ff9a76";
        } else if (q.id === "balance") {
          cup.current!.style.transform = `rotate(${(q.tilt * 48).toFixed(1)}deg)`;
          knob.current!.style.transform = `translateX(${(q.lean * 46).toFixed(1)}px)`;
        } else if (q.id === "sneeze") {
          const k = tickleOf(q);
          nose.current!.style.transform = `scale(${(0.72 + k * 0.5).toFixed(3)})`;
          nose.current!.style.fill = isComing(q) ? "#ff7a5c" : "#f2b79a";
          fingers.current!.style.opacity = touch.isDown ? "1" : "0.28";
          fingers.current!.style.transform = touch.isDown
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
      },
      show(q, touch, dt) {
        hand.current!.style.display = q ? "" : "none";
        if (!q) {
          at.current = null;
          return;
        }
        const to = pointAt(q);
        const now = (at.current ??= { ...to, down: 0 });
        const k = 1 - Math.exp(-dt * (q.id === "balance" ? 30 : 11));
        now.x += (to.x - now.x) * k;
        now.y += (to.y - now.y) * k;
        // A tap is over in no time: leave it down long enough to be seen.
        if (touch.isDown || q.id === "balance") now.down = 0.05;
        else if (touch.caught !== null) now.down = 0.22;
        else now.down = Math.max(0, now.down - dt);
        const isDown = now.down > 0;
        hand.current!.style.transform = `translate(${now.x.toFixed(1)}px, ${now.y.toFixed(1)}px)`;
        finger.current!.style.translate = isDown ? "0px 0px" : "9px 15px";
        finger.current!.style.scale = isDown ? "0.94" : "1.06";
        ripple.current!.style.scale = isDown ? "1" : "0.3";
        ripple.current!.style.opacity = isDown ? "0.95" : "0";
      },
    };
  }, []);

  const part = (id: Quiet["id"] | "idle") => (o: SVGGElement | null) => {
    if (o) parts.current[id] = o;
  };
  return (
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
          <path d="M52 58h56c0 24-10 42-28 42S52 82 52 58Z" fill="#fbf0d9" />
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
          <rect x="60" y="109" width="17" height="8" rx="4" fill="#fff6e0" />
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
      {/* Whose finger this is, while it is shown. */}
      <g ref={hand} style={{ display: "none" }}>
        <circle
          ref={ripple}
          r="21"
          fill="none"
          stroke="#fff6e0"
          strokeWidth="3"
          className="transition-[scale,opacity] duration-200"
        />
        <g ref={finger} className="transition-[translate,scale] duration-100">
          <g transform="scale(.82)">
            <path
              d="M-7 7a7 7 0 0 1 14 0v23l17 5c8 2.500 11 7 10 15l-3 24H-2c-6 0-9-3-12-8L-26 48c-4-7 4-13 10-8l9 8Z"
              fill="#ffe3c4"
              stroke="#5b2c22"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
            <path
              d="M8 36v9M18 38v8M27 41v6"
              fill="none"
              stroke="#5b2c22"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M-5 74h38l2 13H-7Z"
              fill="#d6452f"
              stroke="#5b2c22"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </g>
    </svg>
  );
}
