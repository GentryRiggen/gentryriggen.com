"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Session, Spot } from "@/lib/floodgate/types";
import { useFrame, type Frames, type TapAt, type Taps } from "./frames";
import { FOCUS, PRESS } from "./kit";
import Mark, { type MarkLook, type Wet } from "./Mark";
import { clear, keepIn, measureRoom, NO_ROOM, type Room } from "./pinRoom";

/** A place in the valley that wants something. */
export interface Pin {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** How far over the ground its foot is, in world units. */
  readonly up: number;
  /** It has no place on the board: it hangs under the line on top. */
  readonly isLoose?: boolean;
  /** It moves: where it is now. Null: gone. */
  where?(s: Session): Pick<Spot, "x" | "z"> | null;
  readonly label: string;
  readonly look: MarkLook;
  readonly of: Wet;
  readonly icon: ReactNode;
  /** The drawing is a drop or a flame itself. */
  readonly isWater?: boolean;
  /** 0 to 1: how much is done. Null: it is only pointed at. */
  part(s: Session): number | null;
}

interface PinsProps {
  taps: Taps;
  pins: readonly Pin[];
  frames: Frames;
  onLook: (pin: Pin) => void;
  isPhone: boolean;
  /** A dare has two or three, and they are what it is about. */
  isDare: boolean;
}

const ROUND = 2 * Math.PI * 17;
/**
 * `stem`: from the middle of a pin's head to its foot. `apart`: two that wait
 * at the same edge. `crowd`: one that stands this near another is only a dot.
 */
const SIZES = {
  big: { stem: 36, apart: 46, crowd: 34 },
  small: { stem: 24, apart: 34, crowd: 25 },
  bigDare: { stem: 40, apart: 52, crowd: 30 },
  smallDare: { stem: 27, apart: 36, crowd: 22 },
} as const;
const LOOKS: Record<keyof typeof SIZES, { head: string; stem: string }> = {
  big: { head: "size-10", stem: "top-[19px] h-[17px]" },
  small: { head: "size-6", stem: "top-3 h-3" },
  bigDare: { head: "size-12", stem: "top-6 h-4" },
  smallDare: { head: "size-[30px]", stem: "top-[15px] h-3" },
};

/** A finger this near the middle of a head is on it. */
const REACH = 24;

interface Shown {
  node: HTMLElement;
  x: number;
  y: number;
  /** Its place on the land, for one that moves. */
  at: Pick<Spot, "x" | "z">;
  /** How far the words and the controls push it aside. */
  dx: number;
  dy: number;
  /** Eased, so it steps to the edge and back rather than jumping. */
  small: number;
  isGone: boolean;
  isDot: boolean;
  isNew: boolean;
}

const pick = ({ x, z }: Pick<Spot, "x" | "z">) => ({ x, z });

function put(one: Shown, x: number, y: number): void {
  one.x = x;
  one.y = y;
  const { style } = one.node;
  style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  style.setProperty("--small", one.small.toFixed(3));
}

/**
 * The pins, moved with every picture from where their places are on the screen.
 * One whose place is out of the picture waits at the edge nearest to it.
 */
export default function Pins({
  taps,
  pins,
  frames,
  onLook,
  isPhone,
  isDare,
}: PinsProps) {
  const size = isPhone
    ? isDare
      ? "smallDare"
      : "small"
    : isDare
      ? "bigDare"
      : "big";
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(new Map<string, Shown>());
  const room = useRef<Room>(NO_ROOM);

  /**
   * A pin stands on the very ground a child wants to dig, so the valley keeps
   * the finger, and asks here what a mere tap was on.
   */
  const look = (pin: Pin) => {
    if (!pin.isLoose)
      onLook({ ...pin, ...pick(shown.current.get(pin.id)?.at ?? pin) });
  };
  const latest = useRef({ pins, look });
  useEffect(() => {
    latest.current = { pins, look };
  });
  useEffect(() => {
    const tapAt: TapAt = (x, y) => {
      const off = root.current?.getBoundingClientRect();
      if (!off) return null;
      let near = REACH;
      let hit: Pin | null = null;
      for (const pin of latest.current.pins) {
        const one = shown.current.get(pin.id);
        if (!one || one.isGone || one.isDot) continue;
        const far = Math.hypot(one.x + off.left - x, one.y + off.top - y);
        if (far >= near) continue;
        near = far;
        hit = pin;
      }
      return hit && (() => latest.current.look(hit));
    };
    taps.add(tapAt);
    return () => {
      taps.delete(tapAt);
    };
  }, [taps]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => {
      room.current = measureRoom(node, isPhone);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    // The controls come, go and grow by themselves.
    const timer = window.setInterval(measure, 500);
    return () => {
      watch.disconnect();
      window.clearInterval(timer);
    };
  }, [isPhone]);

  useFrame(frames, (engine, dt) => {
    const s = engine.session;
    const { left, right, top, bottom } = room.current;
    const { stem, apart, crowd } = SIZES[size];
    const heads: { x: number; y: number }[] = [];
    const out: { one: Shown; x: number; y: number }[] = [];
    const ease = Math.min(1, dt * 12);
    for (const pin of pins) {
      const one = shown.current.get(pin.id);
      if (!one) continue;
      const part = pin.part(s);
      const isDone = part !== null && part >= 1;
      if (isDone !== one.isGone) {
        one.isGone = isDone;
        one.node.dataset.done = String(isDone);
      }
      const place = pin.where ? pin.where(s) : pin;
      one.node.style.visibility = place ? "" : "hidden";
      if (!place) continue;
      one.at = place;
      if (pin.isLoose) {
        put(one, (left + right) / 2, top + stem / 2 + 14);
        continue;
      }
      const at = engine.screenOf(place.x, place.z, pin.up);
      let x = at.x;
      let y = at.y - stem;
      if (at.isBehind) {
        x = x < (left + right) / 2 ? right : left;
        y = bottom;
      }
      const inside = keepIn(room.current, x, y);
      const free = clear(room.current, x, y);
      // A word that comes and goes moves it over softly.
      const k = one.isNew ? 1 : ease;
      one.isNew = false;
      one.dx += (free.x - inside.x - one.dx) * k;
      one.dy += (free.y - inside.y - one.dy) * k;
      const { x: cx, y: cy } = keepIn(
        room.current,
        inside.x + one.dx,
        inside.y + one.dy
      );
      const isOut = at.isBehind || Math.hypot(cx - x, cy - y) > stem * 0.6;
      one.small += ((isOut ? 1 : 0) - one.small) * ease;
      if (!isDone) {
        one.node.dataset.out = String(isOut);
        const ring = one.node.querySelector<SVGCircleElement>("[data-ring]");
        if (ring && part !== null)
          ring.style.strokeDashoffset = String(ROUND * (1 - part));
        if (isOut) {
          one.isDot = false;
          one.node.dataset.dot = "false";
          out.push({ one, x: cx, y: cy });
          continue;
        }
        // Harder to stop being a dot than to become one, or it would flicker.
        const near = one.isDot ? crowd + 6 : crowd;
        const isDot = heads.some((h) => Math.hypot(h.x - cx, h.y - cy) < near);
        if (isDot !== one.isDot) {
          one.isDot = isDot;
          one.node.dataset.dot = String(isDot);
        }
        if (!isDot) heads.push({ x: cx, y: cy });
      }
      put(one, cx, cy);
    }
    // Those that wait at an edge make room for the ones that stand somewhere.
    for (const { one, x, y } of out) {
      let free = y;
      const way = y > (top + bottom) / 2 ? -1 : 1;
      for (let i = 0; i < 8; i += 1) {
        const hit = heads.find(
          (h) => Math.abs(h.x - x) < apart && Math.abs(h.y - free) < apart
        );
        if (!hit) break;
        free = hit.y + way * apart;
      }
      const at = clear(room.current, x, free);
      heads.push(at);
      put(one, at.x, at.y);
    }
  });

  return (
    <div
      ref={root}
      className="absolute inset-0 overflow-hidden pt-[env(safe-area-inset-top)] pr-[calc(env(safe-area-inset-right)+1rem)] pb-[calc(env(safe-area-inset-bottom)+1rem)] pl-[calc(env(safe-area-inset-left)+1rem)] transition-opacity duration-200 fg-phone:group-data-[swiping=true]/hud:opacity-35 group-data-[milestone=true]/hud:opacity-0"
    >
      {pins.map((pin) => (
        <div
          key={pin.id}
          ref={(node) => {
            // React lets go and takes hold again at every render: what the pin
            // was doing goes on.
            if (!node || shown.current.get(pin.id)?.node === node) return;
            shown.current.set(pin.id, {
              node,
              x: 0,
              y: 0,
              at: pin,
              small: 0,
              isGone: false,
              isDot: false,
              isNew: true,
              dx: 0,
              dy: 0,
            });
          }}
          className="group absolute top-0 left-0 size-0 will-change-transform"
        >
          <button
            type="button"
            aria-label={`${pin.label}. Look at it`}
            data-testid={`goal-${pin.id}`}
            onClick={() => look(pin)}
            className={`absolute -top-[22px] -left-[22px] grid size-11 place-items-center rounded-full ${PRESS} ${FOCUS}`}
          >
            <Mark
              look={pin.look}
              of={pin.of}
              icon={pin.icon}
              hasBadge={isDare && !pin.isWater && !pin.isLoose}
              isWater={pin.isWater}
              isSmall={isPhone}
              className={`${LOOKS[size].head} scale-[calc(1-var(--small,0)*.18)] transition-[opacity,translate] duration-300 group-data-[dot=true]:opacity-0 group-data-[done=true]:translate-y-8 group-data-[done=true]:opacity-0 motion-reduce:transition-opacity`}
            />
          </button>
          {/* Down to the very place. */}
          {!pin.isLoose && (
            <span
              aria-hidden="true"
              className={`absolute left-0 w-0.5 -translate-x-1/2 rounded-full bg-[#f4eee0] shadow-[0_0_4px_rgba(8,10,12,.7)] transition-opacity duration-200 group-data-[done=true]:opacity-0 group-data-[dot=true]:w-1.5 group-data-[out=true]:opacity-0 ${LOOKS[size].stem} ${isPhone ? "group-data-[dot=true]:top-5 group-data-[dot=true]:h-1.5" : "group-data-[dot=true]:top-8 group-data-[dot=true]:h-1.5"}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}
