// The hangar camera's fingers, apart from three.js so jsdom can test them:
// one finger on empty space orbits, two pinch, a still press is a tap. A
// finger that lands while a part is held never steers.
import { touched, type HangarBridge } from "./bridge";

/** The parts of the camera's state the fingers move. */
export interface OrbitGoal {
  goalAz: number;
  goalEl: number;
  goalDist: number;
  /** Still at the fitted distance (nobody zoomed). */
  framed: boolean;
  fit: number;
}

export interface PointerLike {
  pointerId: number;
  clientX: number;
  clientY: number;
  type: string;
}

interface OrbitOptions {
  bridge: HangarBridge;
  view: OrbitGoal;
  minEl: number;
  maxEl: number;
  /** A still press: select what is under it. */
  onTap: (clientX: number, clientY: number) => void;
  /** First finger down: true if the page took it (carrying a part). */
  onGrab?: (event: PointerLike) => boolean;
}

/** A press that moves less than this is a tap. */
export const TAP_PX = 8;

export function clampDist(view: OrbitGoal, d: number): number {
  return Math.min(view.fit * 1.9, Math.max(view.fit * 0.35, d));
}

/**
 * Returns the pointer handlers; `down` says whether it kept the pointer
 * (so the caller captures it).
 */
export function orbitGestures({
  bridge,
  view: v,
  minEl,
  maxEl,
  onTap,
  onGrab,
}: OrbitOptions) {
  const pointers = new Map<number, { x: number; y: number }>();
  let start: {
    x: number;
    y: number;
    id: number;
    moved: boolean;
    /** Left over from a pinch: it orbits, but never taps. */
    pinched: boolean;
  } | null = null;
  let pinch = 0;

  const pinchOf = () => {
    const [a, b] = [...pointers.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };

  /** One finger left after a pinch: it orbits again from where it is. */
  const rearm = () => {
    const [[id, p]] = [...pointers.entries()];
    start = { x: p.x, y: p.y, id, moved: false, pinched: true };
  };

  const down = (e: PointerLike): boolean => {
    touched(bridge);
    // A part is held (from the tray, or the selected one on its way to the
    // bin): another finger on the view is ignored.
    if (bridge.holding) return false;
    if (pointers.size === 0 && onGrab?.(e)) return false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      start = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        moved: false,
        pinched: false,
      };
    } else {
      start = null;
      pinch = pinchOf();
    }
    return true;
  };

  const move = (e: PointerLike) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    touched(bridge);
    // A part picked up meanwhile: the view stays still under it.
    if (bridge.holding) {
      if (start) start.moved = true;
      return;
    }
    if (pointers.size >= 2) {
      const d = pinchOf();
      if (pinch > 0 && d > 0) {
        v.goalDist = clampDist(v, v.goalDist * (pinch / d));
        v.framed = false;
      }
      pinch = d;
      return;
    }
    if (start && !start.moved) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < TAP_PX) return;
      start.moved = true;
    }
    v.goalAz -= dx * 0.0085;
    v.goalEl = Math.min(maxEl, Math.max(minEl, v.goalEl + dy * 0.006));
  };

  const up = (e: PointerLike) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (
      start &&
      start.id === e.pointerId &&
      !start.moved &&
      !start.pinched &&
      e.type === "pointerup"
    ) {
      onTap(e.clientX, e.clientY);
    }
    if (pointers.size === 0) start = null;
    else if (pointers.size === 1) rearm();
    else pinch = pinchOf();
    touched(bridge);
  };

  return { down, move, up };
}
