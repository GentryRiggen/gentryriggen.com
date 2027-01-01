"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Gate } from "@/lib/floodgate/types";
import { useFrame, type Frames } from "./frames";
import { DISPLAY, FADES, LEGIBLE, LineIcon, Spring } from "./kit";
import { TubeWater } from "./tubeWater";

const NAMES = ["Shut", "River", "Flood"] as const;
/** The glass, and from the handle's stop to the end of it, in CSS pixels. */
const BIG = { wide: 30, pad: 25 } as const;
const SMALL = { wide: 20, pad: 16 } as const;
/** On a phone the word goes again, this long after a pull. */
const WORD_MS = 1500;
/** The gate goes over to the next stop a little past halfway, so it can't chatter. */
const STICK = 0.08;
/** How far a flick carries it, in seconds of its speed. */
const FLICK = 0.07;
/** Pressed on the bare glass, the handle comes to the finger this fast. */
const CATCH = 14;
/** Up again this soon and this near, it was a tap on the handle. */
const TAP = { ms: 260, far: 6 };
/** How far the handle gives when it is locked, or at an end, in pixels. */
const GIVE = 9;

interface GateTubeProps {
  frames: Frames;
  gate: Gate;
  onGate: (gate: Gate) => void;
  /** The flood years: only shut and flood, and none of it while one runs. */
  stops?: "three" | "two";
  isLocked?: boolean;
  /** A dare that leaves the gate as it is: plain iron, and no grip. */
  isBolted?: boolean;
  /** A dare won: so many drops fall into the glass. */
  drops?: number;
  /** First time: every stop has its name, and a line says which way. */
  hint: string | null;
  isCalm: boolean;
  /** Under the right thumb: slim, and it speaks only when it is pulled. */
  isPhone: boolean;
}

/**
 * The gate: one glass tube with a brass handle. What stands in the glass is the
 * river backing up. The handle is under the finger exactly; let go, it springs
 * into the nearest stop.
 */
export default function GateTube({
  frames,
  gate,
  onGate,
  stops = "three",
  isLocked = false,
  isBolted = false,
  drops = 0,
  hint,
  isCalm,
  isPhone,
}: GateTubeProps) {
  const { wide, pad } = isPhone ? SMALL : BIG;
  const box = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isHeld, setIsHeld] = useState(false);
  const [near, setNear] = useState<Gate>(gate);
  const [at] = useState(() => new Spring());
  const [water] = useState(() => new TubeWater());
  /** The finger: where it is, and how far off the handle's middle. */
  const held = useRef<{
    id: number;
    y: number;
    off: number;
    isCatching: boolean;
    /** Where and when it came down. */
    from: number;
    t: number;
  } | null>(null);
  const size = useRef({ h: 0, ratio: 1 });
  const [isFresh, setIsFresh] = useState(false);
  const wordTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(wordTimer.current), []);

  const allowed: readonly Gate[] = stops === "two" ? [0, 2] : [0, 1, 2];
  const nearest = (y: number): Gate =>
    allowed.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));

  useEffect(() => water.drip(drops), [water, drops]);
  useEffect(() => {
    at.calm(isCalm);
  }, [at, isCalm]);
  useEffect(() => {
    if (!held.current) at.go(gate);
  }, [at, gate, isHeld]);
  useEffect(() => {
    const node = canvas.current!;
    const measure = () => {
      // Leaving, the size may still change once after the gate has gone.
      if (!box.current) return;
      const h = box.current.clientHeight;
      const ratio = Math.min(3, window.devicePixelRatio || 1);
      size.current = { h, ratio };
      node.width = Math.round(wide * ratio);
      node.height = Math.round(h * ratio);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, [wide]);

  const put = () => {
    const way = size.current.h - pad * 2;
    handle.current?.style.setProperty(
      "transform",
      `translate3d(-50%, ${pad + (at.at / 2) * way}px, 0) translateY(-50%)`
    );
  };
  /** 0 to 2 for a finger, with a little give past the ends. */
  const placeOf = (y: number): number => {
    const way = Math.max(1, size.current.h - pad * 2);
    const raw = ((y - pad) / way) * 2;
    const [lo, hi] = isLocked ? [gate, gate] : [0, 2];
    const give = (GIVE / way) * 2;
    if (raw < lo) return lo - give * (1 - Math.exp((raw - lo) / give / 3));
    if (raw > hi) return hi + give * (1 - Math.exp((hi - raw) / give / 3));
    return raw;
  };

  const go = (next: Gate) => {
    setNear(next);
    if (next !== gate) onGate(next);
  };

  useFrame(frames, (engine, dt) => {
    const s = engine.session;
    const was = at.at;
    const f = held.current;
    if (f) {
      if (f.isCatching) {
        f.off *= Math.exp(-dt * CATCH);
        if (Math.abs(f.off) < 0.5) f.isCatching = false;
      }
      at.hold(placeOf(f.y - f.off), dt);
    } else at.step(dt);
    if (dt > 0) water.push((at.at - was) / dt);
    put();

    const c = canvas.current?.getContext("2d");
    if (!c) return;
    const { h, ratio } = size.current;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    const isOut = s.gate === 2;
    const now = Math.max(s.tank, isOut ? s.surge : 0);
    const run = isOut
      ? Math.max(0.12, now)
      : s.gate === 1 && now > 0.02
        ? 0.12
        : 0;
    water.draw(c, wide, h, dt, now, run, isCalm);
  });

  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || held.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const y = e.clientY - box.current!.getBoundingClientRect().top;
    const way = size.current.h - pad * 2;
    const off = y - (pad + (at.at / 2) * way);
    held.current = {
      id: e.pointerId,
      y,
      off,
      isCatching: Math.abs(off) > 30,
      from: y,
      t: e.timeStamp,
    };
    setNear(gate);
    setIsHeld(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const f = held.current;
    if (!f || f.id !== e.pointerId) return;
    f.y = e.clientY - box.current!.getBoundingClientRect().top;
    if (isLocked) return;
    const y = placeOf(f.y - (f.isCatching ? 0 : f.off));
    if (!f.isCatching) {
      // Now, not with the next picture.
      at.put(y);
      put();
    }
    const next = nearest(y);
    const line = allowed.length === 2 ? 1 : (gate + next) / 2;
    // Two stops: nothing runs until it is really pulled.
    if (stops === "two") setNear(next);
    else if (next !== gate && Math.abs(y - line) > STICK) go(next);
  };
  const lift = (e: PointerEvent<HTMLDivElement>, isDone: boolean) => {
    const f = held.current;
    if (!f || f.id !== e.pointerId) return;
    held.current = null;
    setIsHeld(false);
    setIsFresh(true);
    window.clearTimeout(wordTimer.current);
    wordTimer.current = window.setTimeout(() => setIsFresh(false), WORD_MS);
    if (isLocked) {
      at.go(gate);
      return;
    }
    // A tap on the handle itself: open, or shut again. A tap on the glass, or
    // on a name, is a tap on that stop. The flood years want a pull, or the name.
    const isTap =
      isDone &&
      stops === "three" &&
      e.timeStamp - f.t < TAP.ms &&
      Math.abs(f.y - f.from) < TAP.far;
    if (isTap && nearest(placeOf(f.y)) === gate) {
      const to: Gate = gate === 0 ? 1 : 0;
      at.go(to);
      go(to);
      return;
    }
    const isCaught = e.timeStamp - f.t < TAP.ms && Math.abs(f.off) > 1;
    const y = f.isCatching || isCaught ? placeOf(f.y) : at.at + at.v * FLICK;
    const next = isDone ? nearest(y) : gate;
    at.go(next);
    go(next);
  };

  const isRunning = gate === 2;
  return (
    <div
      data-fades
      data-held={isHeld}
      className={`relative data-[held=true]:!opacity-100 ${FADES}`}
    >
      <div
        ref={box}
        role="slider"
        tabIndex={0}
        aria-label="The gate"
        aria-orientation="vertical"
        aria-valuemin={0}
        aria-valuemax={2}
        aria-valuenow={gate}
        aria-valuetext={NAMES[gate]}
        aria-disabled={isLocked}
        aria-keyshortcuts="G"
        data-testid="lever"
        data-gate={gate}
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={(e) => lift(e, true)}
        onPointerCancel={(e) => lift(e, false)}
        onLostPointerCapture={(e) => lift(e, true)}
        onKeyDown={(e) => {
          const by =
            e.key === "ArrowDown" || e.key === "ArrowRight"
              ? 1
              : e.key === "ArrowUp" || e.key === "ArrowLeft"
                ? -1
                : 0;
          if (!by) return;
          e.preventDefault();
          e.stopPropagation();
          const to = allowed[allowed.indexOf(gate) + by];
          if (to !== undefined && !isLocked) go(to);
        }}
        className={`group pointer-events-auto relative cursor-grab touch-none outline-none select-none active:cursor-grabbing ${isPhone ? "h-[min(46vh,14rem)] w-16 max-[359px]:w-12" : "h-[min(56vh,27rem)] w-[4.5rem]"}`}
      >
        {/* The glass. */}
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-1/2 ${isPhone ? "w-5" : "w-[30px]"} -translate-x-1/2 overflow-hidden rounded-full bg-[linear-gradient(90deg,rgba(12,14,16,.62),rgba(20,24,27,.42)_45%,rgba(12,14,16,.62))]`}
        >
          <canvas ref={canvas} className="absolute inset-0 size-full" />
          <span className="absolute inset-0 rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,.4),inset_0_0_0_1px_rgba(255,255,255,.17)]" />
        </span>

        {/* The stops: a hairline each, and a name when there is need of one. */}
        {allowed.map((stop) => {
          const isOn = stop === (isHeld ? near : gate);
          const isSeen = isPhone
            ? isHeld || (isOn && isFresh)
            : isOn || isHeld || hint !== null;
          return (
            <span
              key={stop}
              data-testid={`gate-${stop}`}
              // A name that shows can be pressed: that stop, and no dragging.
              onPointerDown={(e) => {
                e.stopPropagation();
                if (isLocked || e.button !== 0) return;
                at.go(stop);
                setIsFresh(true);
                window.clearTimeout(wordTimer.current);
                wordTimer.current = window.setTimeout(
                  () => setIsFresh(false),
                  WORD_MS
                );
                go(stop);
              }}
              className={`${isSeen && !isLocked ? "pointer-events-auto cursor-pointer" : "pointer-events-none"} absolute right-full -mr-2.5 flex min-h-11 pl-3 -translate-y-1/2 items-center gap-3 ${stop === 1 ? "top-1/2" : isPhone ? (stop === 0 ? "top-4" : "top-[calc(100%-1rem)]") : stop === 0 ? "top-[25px]" : "top-[calc(100%-25px)]"}`}
            >
              <span
                // Pins keep off it (pinRoom.ts).
                data-said={isSeen}
                className={`origin-right transition-[opacity,transform] duration-200 motion-reduce:transition-none ${DISPLAY} ${isPhone ? "text-xl" : "text-2xl"} ${LEGIBLE} ${isSeen ? (isOn ? "opacity-100" : "opacity-80") : "opacity-0"} ${stop === 2 && isRunning ? (isPhone ? "scale-[1.7]" : "scale-[2.1]") : ""}`}
              >
                {NAMES[stop]}
              </span>
              <span
                aria-hidden="true"
                className={`h-0.5 w-2 rounded-full bg-[#f4eee0]/70 shadow-[0_0_4px_rgba(0,0,0,.6)] ${isPhone && !isHeld ? "opacity-0" : ""}`}
              />
            </span>
          );
        })}

        <span
          ref={handle}
          aria-hidden="true"
          className={`absolute top-0 left-1/2 ${isPhone ? "h-8 w-12" : "h-9 w-[4.1rem]"} rounded-full group-focus-visible:ring-[3px] group-focus-visible:ring-[#f4eee0] ${isBolted ? "bg-[linear-gradient(180deg,#8b9193,#6c7275)]" : "bg-[linear-gradient(180deg,#ecc77a,#d3a044_55%,#bd8a35)]"} shadow-[inset_0_1px_0_rgba(255,246,214,.85),0_2px_5px_rgba(8,10,12,.4)]`}
        >
          {!isBolted && (
            <span
              className={`absolute inset-0 m-auto flex h-3 w-5 flex-col justify-between ${isPhone ? "scale-75" : ""}`}
            >
              <span className="h-0.5 rounded-full bg-[#5d3f0f]/55" />
              <span className="h-0.5 rounded-full bg-[#5d3f0f]/55" />
              <span className="h-0.5 rounded-full bg-[#5d3f0f]/55" />
            </span>
          )}
        </span>
      </div>

      {/* Over the land there is no room for words: an arrow in the glass. */}
      {hint && isPhone && !isHeld && (
        <LineIcon
          is="down"
          className="pointer-events-none absolute top-9 left-1/2 size-4 -translate-x-1/2 stroke-[3] text-[#f4eee0]"
        />
      )}
      {hint && !isPhone && !isHeld && (
        <span
          data-testid="lever-arrow"
          className={`pointer-events-none absolute top-[14%] right-full mr-3 flex items-center gap-1.5 whitespace-nowrap ${LEGIBLE} text-lg font-semibold`}
        >
          {hint}
          <LineIcon is="down" className="size-6" />
        </span>
      )}
    </div>
  );
}
