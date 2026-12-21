"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import {
  ROOT_UID,
  snapTargets,
  type PlaneDesign,
} from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import type { CockpitId, PartId } from "@/lib/wingworks/parts/types";
import { setHolding, touched, type HangarBridge } from "./bridge";
import { IDLE_DRAG, type DragStore } from "./dragStore";

interface BuildDragOptions {
  bridge: HangarBridge;
  drag: DragStore;
  bin: RefObject<HTMLElement | null>;
  design: PlaneDesign;
  place: (part: PartId, owner: string, socket: string) => boolean;
  remove: (uid: string) => void;
  /** Swaps the plane's cockpit for the other one; false if it is refused. */
  swap?: (to: CockpitId) => boolean;
  /** A part was placed (for selection, sound later). */
  onPlaced?: () => void;
  onRemoved?: () => void;
}

/** A press that moves less than this is a tap, not a drag. */
const TAP_PX = 8;
const PEEK_MS = 1400;
/**
 * A finger on a tile in a tray row that overflows starts a drag only once
 * it has moved this far up or down: a sideways swipe is the row scrolling
 * (such a tile is touch-pan-x and carries `data-pan="x"`). A row that fits
 * has touch-none tiles, and a drag starts after TAP_PX any way.
 */
const LIFT_PX = 8;

/**
 * Where a part could go, nearest the plane's centre first: the order the
 * keyboard offers them in.
 */
export function targetsByCentre(
  design: PlaneDesign,
  part: PartId
): ReturnType<typeof snapTargets> {
  const targets = snapTargets(design, part);
  const placed = layout(design.parts);
  if (placed.length === 0) return targets;
  const c = { x: 0, y: 0, z: 0 };
  for (const r of placed) {
    c.x += r.pos.x / placed.length;
    c.y += r.pos.y / placed.length;
    c.z += r.pos.z / placed.length;
  }
  const dist = (t: (typeof targets)[number]) =>
    Math.hypot(t.pos.x - c.x, t.pos.y - c.y, t.pos.z - c.z);
  return targets
    .map((t, i) => ({ t, i, d: dist(t) }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((e) => e.t);
}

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
  swap,
  onPlaced,
  onRemoved,
}: BuildDragOptions) {
  const latest = useRef({ design, place, remove, swap, onPlaced, onRemoved });
  useEffect(() => {
    latest.current = { design, place, remove, swap, onPlaced, onRemoved };
  });
  const peekTimer = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  const keyStopRef = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      stopRef.current?.();
      keyStopRef.current?.();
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
      finish: (moved: boolean, x: number, y: number) => void,
      /** Has the press moved enough to be a drag? Default: any way, 8 px. */
      began: (dx: number, dy: number) => boolean = (dx, dy) =>
        Math.hypot(dx, dy) >= TAP_PX
    ) => {
      stopRef.current?.();
      let moved = false;
      const move = (e: PointerEvent) => {
        if (e.pointerId !== pointerId) return;
        if (!moved && !began(e.clientX - x0, e.clientY - y0)) return;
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
        pointerType?: string;
      }
    ) => {
      (e.currentTarget as HTMLElement).releasePointerCapture?.(e.pointerId);
      touched(bridge);
      setHolding(bridge, true);
      const start = (x: number, y: number) => {
        drag.setState({ ...IDLE_DRAG, kind: "part", part, x, y, peek: null });
      };
      // The other cockpit has no socket: anywhere on the plane means "swap
      // me for the cockpit", shown as a ghost over it.
      const isCockpit = PARTS[part].cockpit === true;
      const pick = (x: number, y: number) =>
        isCockpit
          ? bridge.pickPart?.(x, y)
            ? // "cockpit" is no real socket: BuildController swaps cockpits.
              { owner: ROOT_UID, socket: "cockpit" }
            : null
          : (bridge.pickSocket?.(x, y, part) ?? null);
      follow(
        e.pointerId,
        e.clientX,
        e.clientY,
        (x, y) => {
          if (drag.getState().kind !== "part") start(x, y);
          const target = pick(x, y);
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
          if (isCockpit) {
            if (latest.current.swap?.(part as CockpitId)) {
              latest.current.onPlaced?.();
            }
            return;
          }
          const { design: d, place: put, onPlaced: placed } = latest.current;
          const at = snapTargets(d, part).find(
            (t) => t.owner === s.target!.owner && t.socket === s.target!.socket
          )?.pos;
          if (put(part, s.target.owner, s.target.socket)) {
            const n = (drag.getState().join?.n ?? 0) + 1;
            if (at) drag.setState({ join: { at, n } });
            placed?.();
          }
        },
        e.pointerType === "touch" &&
          (e.currentTarget as HTMLElement).dataset?.pan === "x"
          ? (_dx, dy) => Math.abs(dy) >= LIFT_PX
          : undefined
      );
    },
    [bridge, drag, bin, follow]
  );

  /**
   * The keyboard picked a part up: its ghost goes on the free socket nearest
   * the plane's centre; Left/Right (or Tab) cycle the sockets, Enter or
   * Space places it, Escape puts it down. Same ghost and same place path as
   * a finger.
   */
  const startPartKey = useCallback(
    (part: PartId, anchor?: Element | null) => {
      stopRef.current?.();
      keyStopRef.current?.();
      const targets = targetsByCentre(latest.current.design, part);
      if (targets.length === 0) return;
      const box = anchor?.getBoundingClientRect();
      const x = box ? box.left + box.width / 2 : 0;
      const y = box ? box.top : 0;
      let at = 0;
      const show = () => {
        const t = targets[at];
        drag.setState({
          ...IDLE_DRAG,
          kind: "part",
          part,
          x,
          y,
          target: { owner: t.owner, socket: t.socket },
          peek: null,
        });
        touched(bridge);
      };
      const stop = () => {
        window.removeEventListener("keydown", onKey, true);
        window.removeEventListener("pointerdown", onPointer, true);
        window.removeEventListener("blur", stop);
        document.removeEventListener("visibilitychange", stop);
        setHolding(bridge, false);
        keyStopRef.current = null;
        drag.setState({ ...IDLE_DRAG });
        touched(bridge);
      };
      const onPointer = () => stop();
      const onKey = (e: KeyboardEvent) => {
        if (e.isComposing) return;
        const step = (by: number) => {
          at = (at + by + targets.length) % targets.length;
          show();
        };
        if (e.key === "ArrowRight" || (e.key === "Tab" && !e.shiftKey)) {
          step(1);
        } else if (e.key === "ArrowLeft" || (e.key === "Tab" && e.shiftKey)) {
          step(-1);
        } else if (e.key === "Enter" || e.key === " ") {
          // Holding the key down repeats it: only a fresh press places.
          if (e.repeat) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          const t = targets[at];
          const { design: d, place: put, onPlaced: placed } = latest.current;
          const pos = snapTargets(d, part).find(
            (s) => s.owner === t.owner && s.socket === t.socket
          )?.pos;
          stop();
          if (put(part, t.owner, t.socket)) {
            const n = (drag.getState().join?.n ?? 0) + 1;
            if (pos) drag.setState({ join: { at: pos, n } });
            placed?.();
          }
        } else if (e.key === "Escape") {
          stop();
        } else {
          return;
        }
        e.preventDefault();
        e.stopPropagation();
      };
      window.addEventListener("keydown", onKey, true);
      window.addEventListener("pointerdown", onPointer, true);
      // The window loses the keyboard (another app, another tab): put it down.
      window.addEventListener("blur", stop);
      document.addEventListener("visibilitychange", stop);
      keyStopRef.current = stop;
      setHolding(bridge, true);
      show();
    },
    [bridge, drag]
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
          // A tap on the selected part changes nothing (Rotate is on the
          // selection bar): only a carry to the bin removes it.
          if (!moved) return;
          if (inside(bin.current, x, y)) {
            latest.current.remove(uid);
            latest.current.onRemoved?.();
          }
        }
      );
    },
    [bridge, drag, bin, follow]
  );

  return { startPart, startPartKey, startMove };
}
