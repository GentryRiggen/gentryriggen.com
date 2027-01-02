/**
 * Fingers on the picture. One moves you, wherever it is put down. Two turn
 * the picture and bring it nearer. It never depends on where or for how long:
 * a second finger ends what the first was doing, and the one that is left
 * does nothing until both are gone.
 */
export interface Does {
  /** One finger has gone so far since it was put down, and where that was. */
  drag(dx: number, dy: number, x0: number, y0: number): void;
  /** And let go; or it turned out to be the first of two. */
  drop(isUndone: boolean): void;
  /** Two have gone so far since the last time, and this much apart. */
  turn(dx: number, dy: number, twist: number, times: number): void;
  wheel(times: number): void;
  /** Does a quick touch mean something now? A small hand slips as it taps. */
  canTap(): boolean;
  /** One finger that went nowhere: it points at something. */
  tap(x: number, y: number): void;
}

/** A first finger that has gone no further was on its way to being two. */
const SLOP = 14;
/** No longer than this, and no further than that slop, is still a tap. */
const TAP_MS = 280;
/** Nothing stays quite still under a finger that only rests. */
const STILL = 3;

interface Finger {
  x: number;
  y: number;
}

export function watchFingers(el: HTMLElement, does: Does): () => void {
  const down = new Map<number, Finger>();
  let first: (Finger & { id: number; isMoved: boolean; since: number }) | null =
    null;
  let isTwo = false;
  let isTurning = false;

  const pair = () => {
    const [a, b] = [...down.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      far: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)),
      way: Math.atan2(b.y - a.y, b.x - a.x),
    };
  };

  const onDown = (e: PointerEvent) => {
    if (e.button > 2) return;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // It has gone already.
    }
    down.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === "mouse" && e.button !== 0) {
      isTurning = true;
      return;
    }
    if (down.size === 1)
      first = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        isMoved: false,
        since: e.timeStamp,
      };
    else if (first) {
      const f = down.get(first.id);
      const gone = f ? Math.hypot(f.x - first.x, f.y - first.y) : 0;
      if (first.isMoved) does.drop(gone < SLOP);
      first = null;
      isTwo = true;
    }
  };

  const onMove = (e: PointerEvent) => {
    const f = down.get(e.pointerId);
    if (!f) return;
    if (isTurning) {
      does.turn(e.clientX - f.x, e.clientY - f.y, 0, 1);
      f.x = e.clientX;
      f.y = e.clientY;
      return;
    }
    if (isTwo) {
      if (down.size !== 2) {
        f.x = e.clientX;
        f.y = e.clientY;
        return;
      }
      const a = pair();
      f.x = e.clientX;
      f.y = e.clientY;
      const b = pair();
      let twist = b.way - a.way;
      if (twist > Math.PI) twist -= Math.PI * 2;
      if (twist < -Math.PI) twist += Math.PI * 2;
      does.turn(b.x - a.x, b.y - a.y, twist, a.far / b.far);
      return;
    }
    f.x = e.clientX;
    f.y = e.clientY;
    if (first?.id !== e.pointerId) return;
    const dx = f.x - first.x;
    const dy = f.y - first.y;
    if (!first.isMoved) {
      if (Math.hypot(dx, dy) < STILL) return;
      first.isMoved = true;
      // From here on, so that it doesn't jump by what was forgiven.
      first.x = f.x;
      first.y = f.y;
      return;
    }
    const on = el.getBoundingClientRect();
    does.drag(dx, dy, first.x - on.left, first.y - on.top);
  };

  const onUp = (e: PointerEvent) => {
    if (!down.delete(e.pointerId)) return;
    if (first?.id === e.pointerId) {
      const isUp = e.type === "pointerup";
      const isSlip =
        isUp &&
        does.canTap() &&
        e.timeStamp - first.since < TAP_MS &&
        Math.hypot(e.clientX - first.x, e.clientY - first.y) < SLOP;
      if (first.isMoved) does.drop(isSlip);
      if (isUp && (isSlip || !first.isMoved)) {
        const on = el.getBoundingClientRect();
        does.tap(first.x - on.left, first.y - on.top);
      }
      first = null;
    }
    if (down.size === 0) {
      isTwo = false;
      isTurning = false;
    }
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const by = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    // A trackpad's pinch comes as a small wheel with Control held.
    does.wheel(
      Math.exp(Math.max(-0.4, Math.min(0.4, by * (e.ctrlKey ? 0.01 : 0.0016))))
    );
  };
  const onMenu = (e: Event) => e.preventDefault();

  el.addEventListener("pointerdown", onDown);
  el.addEventListener("pointermove", onMove);
  el.addEventListener("pointerup", onUp);
  el.addEventListener("pointercancel", onUp);
  el.addEventListener("wheel", onWheel, { passive: false });
  el.addEventListener("contextmenu", onMenu);
  return () => {
    el.removeEventListener("pointerdown", onDown);
    el.removeEventListener("pointermove", onMove);
    el.removeEventListener("pointerup", onUp);
    el.removeEventListener("pointercancel", onUp);
    el.removeEventListener("wheel", onWheel);
    el.removeEventListener("contextmenu", onMenu);
  };
}
