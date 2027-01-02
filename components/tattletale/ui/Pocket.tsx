"use client";

import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import type { Own } from "@/lib/tattletale/types";
import { SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { Game } from "../engine/Game";
import type { Frames } from "./Hud";
import { FOCUS, GLOW, THREAD } from "./style";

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
  /** Off the row, and under a finger over the house. */
  const [up, setIsUp] = useState<Own | null>(null);

  useLayoutEffect(() => {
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
        setIsUp(null);
      },
      onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
        const h = held.current;
        if (h?.id !== e.pointerId) return;
        if (!h.isUp && Math.hypot(e.clientX - h.x, e.clientY - h.y) < SLOP)
          return;
        h.isUp = true;
        setIsUp(kind);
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
        setIsUp(null);
      },
      onPointerCancel: () => {
        held.current = null;
        setIsUp(null);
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
    "h-14 w-13 max-sm:h-15 max-sm:w-[min(3.75rem,15.5vw)] max-[820px]:w-11 max-sm:max-[820px]:w-[min(3.75rem,15.5vw)] short:h-13 short:w-11 short:max-[740px]:w-9";
  const picture = (src: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- drawn just now, in the game
    <img
      src={src}
      alt=""
      draggable={false}
      className={`pointer-events-none size-full object-contain object-bottom ${GLOW}`}
    />
  );
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-2 flex justify-center ${isTucked ? "" : "max-sm:bottom-19"} ${SAFE_INSETS}`}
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
          className={`pointer-events-auto relative h-14 w-14 cursor-pointer touch-manipulation pb-1.5 transition-[scale] duration-100 active:scale-90 motion-reduce:transition-none ${FOCUS}`}
        >
          {picture(own.find((o) => o.kind === as)?.picture ?? "")}
          <span className={THREAD} />
        </button>
      ) : (
        <div
          ref={row}
          // They stand on a shelf, which is only a thread of light.
          className="relative grid grid-cols-11 before:absolute before:-inset-x-6 before:bottom-1.5 before:h-px before:bg-[linear-gradient(90deg,transparent,rgba(255,220,152,.55)_12%,rgba(255,220,152,.55)_88%,transparent)] max-sm:grid-cols-6 max-sm:before:inset-x-0 max-sm:after:absolute max-sm:after:inset-x-0 max-sm:after:bottom-[calc(50%+0.375rem)] max-sm:after:h-px max-sm:after:bg-[linear-gradient(90deg,transparent,rgba(255,220,152,.55)_12%,rgba(255,220,152,.55)_88%,transparent)]"
          role="group"
          aria-label="What you can be tonight"
        >
          {own.map(({ kind, picture: src }) => (
            <button
              key={kind}
              type="button"
              data-testid={`own-${kind}`}
              data-up={up === kind}
              aria-label={nameOf(kind)}
              className={`group pointer-events-auto relative ${size} cursor-pointer touch-none pb-1.5 select-none [-webkit-touch-callout:none] data-[used=true]:pointer-events-none ${FOCUS}`}
              {...pull(kind)}
            >
              <span className="block size-full origin-bottom px-0.5 transition-[scale,translate,opacity] duration-150 group-hover:-translate-y-0.5 group-active:scale-115 group-data-[up=true]:scale-90 group-data-[up=true]:opacity-25 group-data-[used=true]:scale-90 group-data-[used=true]:opacity-25 group-data-[used=true]:grayscale motion-reduce:transition-none">
                {picture(src)}
              </span>
              <span
                className={`${THREAD} opacity-0 transition-opacity group-data-[wish=true]:opacity-100 ${kind === as ? "opacity-100!" : ""}`}
              />
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-3 mx-auto hidden size-6 fill-none stroke-[#ff9a76] stroke-[2.2] [stroke-linecap:round] group-data-[used=true]:block ${GLOW}`}
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
