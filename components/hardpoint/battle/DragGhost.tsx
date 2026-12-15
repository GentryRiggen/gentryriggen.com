"use client";

import { type Ref, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { CardId } from "@/lib/hardpoint/battle/types";
import { hpBody, hpDisplay } from "../fonts";
import CardFace from "./CardFace";

export interface DragGhostHandle {
  /** Follow the pointer; `lock` is the middle of a place it may land on. */
  move: (x: number, y: number, lock: { x: number; y: number } | null) => void;
}

interface DragGhostProps {
  ref: Ref<DragGhostHandle>;
  /** Where the drag began, in viewport pixels. */
  start: { x: number; y: number };
  /** The card in hand, or null when a mech is taking aim. */
  card: CardId | null;
  /** The middle of the mech taking aim: the line starts here. */
  from: { x: number; y: number } | null;
  cardWidth: string;
  /** Your paint and trim. */
  className?: string;
}

/**
 * What follows the finger: the card itself, tilting as it swings, or a
 * mech's line of fire. Moved by hand, not by state, so a drag never redraws
 * the board.
 */
export default function DragGhost({
  ref,
  start,
  card,
  from,
  cardWidth,
  className = "",
}: DragGhostProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<SVGGElement>(null);
  const lastX = useRef(start.x);
  const tilt = useRef(0);

  const move = (
    x: number,
    y: number,
    lock: { x: number; y: number } | null
  ) => {
    if (cardRef.current) {
      // It swings from its top edge, like a card held by a corner.
      const swing = Math.max(-14, Math.min(14, (x - lastX.current) * 1.6));
      tilt.current = tilt.current * 0.7 + swing * 0.3;
      lastX.current = x;
      cardRef.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -68%) rotate(${tilt.current}deg) scale(${lock ? 1.04 : 1.16})`;
    }
    const line = lineRef.current;
    if (line && from) {
      const to = lock ?? { x, y };
      line.querySelectorAll("line").forEach((l) => {
        l.setAttribute("x1", String(from.x));
        l.setAttribute("y1", String(from.y));
        l.setAttribute("x2", String(to.x));
        l.setAttribute("y2", String(to.y));
      });
      const sight = line.querySelector("[data-sight]");
      sight?.setAttribute("transform", `translate(${to.x} ${to.y})`);
      line.setAttribute("data-locked", String(!!lock));
    }
  };
  useImperativeHandle(ref, () => ({ move }));

  useLayoutEffect(() => {
    move(start.x, start.y, null);
    // Only where it begins: every later move comes through the handle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (card) {
    return createPortal(
      // It lives outside the shell, so it brings the shell's fonts along.
      // safe-area-ok: it follows the finger, wherever that is
      <div
        ref={cardRef}
        aria-hidden="true"
        data-testid="hp-drag-card"
        className={`pointer-events-none fixed top-0 left-0 z-[70] aspect-[3/4] drop-shadow-[0_22px_22px_rgba(0,0,0,.65)] will-change-transform ${hpDisplay.variable} ${hpBody.variable} font-[family-name:var(--font-hp-body)] ${cardWidth} ${className}`}
      >
        <CardFace unit={card} size="hand" />
      </div>,
      document.body
    );
  }
  return createPortal(
    // safe-area-ok: a line of fire, nothing touchable
    <svg
      aria-hidden="true"
      data-testid="hp-drag-aim"
      className="pointer-events-none fixed inset-0 z-[70] h-full w-full"
    >
      <g
        ref={lineRef}
        className="group text-white/70 data-[locked=true]:text-[#ff2d3d]"
      >
        <line
          strokeWidth={10}
          strokeLinecap="round"
          className="stroke-current opacity-25"
        />
        <line
          strokeWidth={3}
          strokeLinecap="round"
          strokeDasharray="2 10"
          className="stroke-current"
        />
        <g data-sight="" className="fill-none stroke-current stroke-[3]">
          <circle r={17} />
          <path d="M-26 0h12M14 0h12M0-26v12M0 14v12" />
        </g>
      </g>
    </svg>,
    document.body
  );
}
