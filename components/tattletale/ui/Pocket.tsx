"use client";

import { type RefObject, useEffect, useRef, useState } from "react";
import type { Own } from "@/lib/tattletale/types";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import type { Frames } from "./Hud";
import { FOCUS } from "./style";

interface PocketProps {
  frames: Frames;
  game: RefObject<Game | null>;
  /** What you have tonight, each with its picture. */
  own: readonly { kind: Own; picture: string }[];
  /** Nobody is counting yet: a tap only says what it is. */
  isPlanning: boolean;
  onName: (kind: Own) => void;
}

/** Farther than this and it has been picked up. */
const SLOP = 9;
/** A finger hides what it holds, so that is held above it. */
const LIFT = 46;

const nameOf = (kind: Own): string =>
  kind === "me" ? "Only you" : SCRIPT[`what-${kind}`][0].split(".")[0];

/**
 * You, and the ten things you can be tonight, in a row at the edge. A tap is "be it
 * here"; one pulled out over the house is "be it there". Once you are
 * something only that is left of the row, until it is asked for.
 */
export default function Pocket({
  frames,
  game,
  own,
  isPlanning,
  onName,
}: PocketProps) {
  const row = useRef<HTMLDivElement>(null);
  const held = useRef<{
    id: number;
    kind: Own;
    x: number;
    y: number;
    isUp: boolean;
  }>(null);
  const [as, setAs] = useState<Own | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    let was: Own | null = null;
    const onFrame = (g: Game) => {
      const { round: r } = g;
      const now = r.kid.as ?? (r.kid.spot ? "me" : null);
      if (now !== was) {
        was = now;
        setAs(was);
        // Never away from under a finger that is holding one of them.
        setIsOpen(held.current !== null);
      }
      if (r.ending) setIsOver(true);
      const all = row.current?.children;
      if (!all) return;
      (all[0] as HTMLElement | undefined)?.setAttribute(
        "data-wish",
        String(g.wish?.kind === "me")
      );
      r.pocket.forEach((o, i) => {
        // After you yourself, who are never used up.
        const el = all[i + 1] as HTMLElement | undefined;
        if (!el) return;
        el.dataset.used = String(o.isUsed);
        (el as HTMLButtonElement).disabled = o.isUsed;
        // Found out while it was being held: a button that is off says no more.
        if (o.isUsed && held.current?.kind === o.kind) {
          held.current = null;
          g.letGo(false);
        }
        el.dataset.wish = String(
          (g.wish?.kind ?? null) === o.kind || g.hands.chosen === i
        );
      });
    };
    frames.add(onFrame);
    return () => void frames.delete(onFrame);
  }, [frames]);

  const pull = (kind: Own) => {
    const where = (e: React.PointerEvent) => {
      const box = row.current!.parentElement!.parentElement!;
      const at = box.getBoundingClientRect();
      return [e.clientX - at.left, e.clientY - at.top] as const;
    };
    /** Back over the row: no, not that one. */
    const isBack = (e: React.PointerEvent) =>
      e.clientY > row.current!.getBoundingClientRect().top;
    return {
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (held.current) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        held.current = {
          id: e.pointerId,
          kind,
          x: e.clientX,
          y: e.clientY,
          isUp: false,
        };
      },
      onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
        const h = held.current;
        if (h?.id !== e.pointerId) return;
        if (!h.isUp && Math.hypot(e.clientX - h.x, e.clientY - h.y) < SLOP)
          return;
        h.isUp = true;
        if (isBack(e)) game.current?.letGo(false);
        else
          game.current?.hold(
            kind,
            ...where(e),
            e.pointerType === "mouse" ? 0 : LIFT
          );
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        const h = held.current;
        if (h?.id !== e.pointerId) return;
        // The click that follows is only one if it was never picked up.
        if (h.isUp) game.current?.letGo(!isBack(e));
        e.currentTarget.dataset.pulled = String(h.isUp);
        held.current = null;
      },
      onPointerCancel: () => {
        held.current = null;
        game.current?.letGo(false);
      },
      onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
        const wasPulled = e.currentTarget.dataset.pulled === "true";
        e.currentTarget.dataset.pulled = "false";
        e.currentTarget.blur();
        if (wasPulled) return;
        if (isPlanning) onName(kind);
        else if (kind === as) setIsOpen(false);
        else game.current?.hands.be(kind);
      },
    };
  };

  if (isOver) return null;
  const isTucked = as !== null && !isOpen;
  const size =
    "size-12 max-sm:size-[min(3.25rem,14.5vw)] short:size-11 max-[820px]:size-11 max-sm:max-[820px]:size-[min(3.25rem,14.5vw)]";
  const picture = (src: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- drawn just now, in the game
    <img
      src={src}
      alt=""
      draggable={false}
      className="pointer-events-none size-full object-contain drop-shadow-[0_1px_3px_rgba(8,10,20,.9)]"
    />
  );
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 flex justify-center max-sm:bottom-16 ${isTucked ? "max-sm:!bottom-0" : ""} ${SAFE_INSETS}`}
      data-testid="pocket"
    >
      {isTucked ? (
        <button
          type="button"
          data-testid="pocket-open"
          aria-label={`You are this: ${nameOf(as)}. Show the others.`}
          onClick={(e) => {
            setIsOpen(true);
            e.currentTarget.blur();
          }}
          className={`pointer-events-auto relative size-14 cursor-pointer touch-manipulation p-1 transition-[scale] active:scale-90 ${FOCUS}`}
        >
          {picture(own.find((o) => o.kind === as)?.picture ?? "")}
          <span className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded-full bg-[#ffcf7a]" />
        </button>
      ) : (
        <div
          ref={row}
          className="grid grid-cols-11 max-sm:grid-cols-6"
          role="group"
          aria-label="What you can be tonight"
        >
          {own.map(({ kind, picture: src }) => (
            <button
              key={kind}
              type="button"
              data-testid={`own-${kind}`}
              aria-label={nameOf(kind)}
              className={`group pointer-events-auto relative ${size} cursor-pointer touch-none p-0.5 select-none transition-[scale] duration-100 [-webkit-touch-callout:none] active:scale-110 data-[used=true]:pointer-events-none motion-reduce:transition-none ${FOCUS}`}
              {...pull(kind)}
            >
              <span className="block size-full group-data-[used=true]:opacity-30">
                {picture(src)}
              </span>
              <span
                className={`absolute inset-x-2.5 bottom-0 h-0.5 rounded-full bg-[#ffcf7a] opacity-0 group-data-[wish=true]:opacity-100 ${kind === as ? "opacity-100" : ""}`}
              />
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="absolute inset-1.5 hidden fill-none stroke-[#ff9a76] stroke-[2.5] [stroke-linecap:round] group-data-[used=true]:block"
              >
                <path d="M5 6l14 12M19 5L5 19" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
