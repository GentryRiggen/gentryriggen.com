"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { snapTargets, type PlaneDesign } from "@/lib/wingworks/build/design";
import type { PartId } from "@/lib/wingworks/parts/types";
import { setHolding, touched, type HangarBridge } from "./bridge";
import { IDLE_DRAG, type DragStore } from "./dragStore";

interface BuildDragOptions {
  bridge: HangarBridge;
  drag: DragStore;
  bin: RefObject<HTMLElement | null>;
  design: PlaneDesign;
  place: (part: PartId, owner: string, socket: string) => boolean;
  remove: (uid: string) => void;
  /** A part was placed (for selection, sound later). */
  onPlaced?: () => void;
  onRemoved?: () => void;
  /** The selected part was tapped again (it turns). */
  onTapHeld?: (uid: string) => void;
}

/** A press that moves less than this is a tap, not a drag. */
const TAP_PX = 8;
const PEEK_MS = 1400;

function inside(el: HTMLElement | null, x: number, y: number): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const pad = 16;
  return (
    x >= r.left - pad &&
    x <= r.right + pad &&
    y >= r.top - pad &&
    y <= r.bottom + pad
  );
}

/**
 * Fingers on the page while building: drag a tile from the tray onto a
 * socket (lift the finger to place it), carry a selected part to the bin,
 * or tap a tile to see where it can go.
 */
export default function useBuildDrag({
  bridge,
  drag,
  bin,
  design,
  place,
  remove,
  onPlaced,
  onRemoved,
  onTapHeld,
}: BuildDragOptions) {
  const latest = useRef({
    design,
    place,
    remove,
    onPlaced,
    onRemoved,
    onTapHeld,
  });
  useEffect(() => {
    latest.current = { design, place, remove, onPlaced, onRemoved, onTapHeld };
  });
  const peekTimer = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stopRef.current?.();
      window.clearTimeout(peekTimer.current);
    },
    []
  );

  /** Follows one pointer until it lifts; `finish` runs on a real release. */
  const follow = useCallback(
    (
      pointerId: number,
      x0: number,
      y0: number,
      onMove: (x: number, y: number) => void,
      finish: (moved: boolean, x: number, y: number) => void
    ) => {
      stopRef.current?.();
      let moved = false;
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        if (!moved && Math.hypot(e.clientX - x0, e.clientY - y0) < TAP_PX)
          return;
        moved = true;
        onMove(e.clientX, e.clientY);
      };
      const end = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        stop();
        if (e.type === "pointerup") finish(moved, e.clientX, e.clientY);
        else drag.setState({ ...IDLE_DRAG });
      };
      const stop = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
        setHolding(bridge, false);
        stopRef.current = null;
        touched(bridge);
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
      stopRef.current = stop;
    },
    [bridge, drag]
  );

  /** A finger came down on a tray tile. */
  const startPart = useCallback(
    (
      part: PartId,
      e: {
        pointerId: number;
        clientX: number;
        clientY: number;
        currentTarget: Element;
      }
    ) => {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      touched(bridge);
      setHolding(bridge, true);
      const start = (x: number, y: number) => {
        drag.setState({ ...IDLE_DRAG, kind: "part", part, x, y, peek: null });
      };
      follow(
        e.pointerId,
        e.clientX,
        e.clientY,
        (x, y) => {
          if (drag.getState().kind !== "part") start(x, y);
          const target = bridge.pickSocket?.(x, y, part) ?? null;
          const prev = drag.getState().target;
          const same =
            prev === target ||
            (prev &&
              target &&
              prev.owner === target.owner &&
              prev.socket === target.socket);
          drag.setState({
            x,
            y,
            overBin: inside(bin.current, x, y),
            ...(same ? {} : { target }),
          });
        },
        (moved, x, y) => {
          const s = drag.getState();
          drag.setState({ ...IDLE_DRAG });
          if (!moved) {
            // A tap: show where this part can go, for a moment.
            window.clearTimeout(peekTimer.current);
            drag.setState({ peek: part });
            peekTimer.current = window.setTimeout(() => {
              drag.setState({ peek: null });
              bridge.invalidate?.();
            }, PEEK_MS);
            return;
          }
          if (inside(bin.current, x, y) || !s.target) return;
          const { design: d, place: put, onPlaced: placed } = latest.current;
          const at = snapTargets(d, part).find(
            (t) => t.owner === s.target!.owner && t.socket === s.target!.socket
          )?.pos;
          if (put(part, s.target.owner, s.target.socket)) {
            const n = (drag.getState().join?.n ?? 0) + 1;
            if (at) drag.setState({ join: { at, n } });
            placed?.();
          }
        }
      );
    },
    [bridge, drag, bin, follow]
  );

  /** A finger came down on the selected part: carry it to the bin. */
  const startMove = useCallback(
    (uid: string, part: PartId, e: PointerEvent) => {
      touched(bridge);
      setHolding(bridge, true);
      follow(
        e.pointerId,
        e.clientX,
        e.clientY,
        (x, y) => {
          drag.setState({
            ...(drag.getState().kind === "move"
              ? {}
              : { ...IDLE_DRAG, kind: "move", part, uid }),
            x,
            y,
            overBin: inside(bin.current, x, y),
          });
        },
        (moved, x, y) => {
          drag.setState({ ...IDLE_DRAG });
          if (!moved) {
            latest.current.onTapHeld?.(uid);
            return;
          }
          if (inside(bin.current, x, y)) {
            latest.current.remove(uid);
            latest.current.onRemoved?.();
          }
        }
      );
    },
    [bridge, drag, bin, follow]
  );

  return { startPart, startMove };
}
