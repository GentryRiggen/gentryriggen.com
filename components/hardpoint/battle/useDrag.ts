"use client";

import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

/** Moved this far, a press is a drag and no longer a tap. */
const DRAG_PX = 9;

export interface DragState<T> {
  item: T;
  /** Where the drag began, in viewport pixels. */
  x: number;
  y: number;
}

interface DragHandlers<T> {
  /** The press became a drag. Return false to refuse it. */
  onStart: (item: T) => boolean;
  /**
   * The pointer moved, in viewport pixels. Move things by hand here: a
   * state change per move would redraw the whole board.
   */
  onMove: (item: T, x: number, y: number) => void;
  /** Let go at a point (`isCancelled`: the system took the pointer). */
  onDrop: (item: T, x: number, y: number, isCancelled: boolean) => void;
}

/**
 * Drag with a finger or a mouse, beside the taps that were always there: a
 * press that never travels stays a click. The elements it starts on need
 * `touch-none`, or the page would scroll instead.
 */
export function useDrag<T>({ onStart, onMove, onDrop }: DragHandlers<T>) {
  const [drag, setDrag] = useState<DragState<T> | null>(null);
  const press = useRef<{
    id: number;
    item: T;
    x: number;
    y: number;
    isDragging: boolean;
  } | null>(null);
  /** The click that ends a drag isn't a tap. */
  const swallow = useRef(false);
  const handlers = useRef({ onStart, onMove, onDrop });
  useEffect(() => {
    handlers.current = { onStart, onMove, onDrop };
  });

  useEffect(() => {
    const move = (event: PointerEvent) => {
      const p = press.current;
      if (!p || event.pointerId !== p.id) return;
      if (!p.isDragging) {
        if (Math.hypot(event.clientX - p.x, event.clientY - p.y) < DRAG_PX) {
          return;
        }
        if (!handlers.current.onStart(p.item)) {
          press.current = null;
          return;
        }
        p.isDragging = true;
        setDrag({ item: p.item, x: event.clientX, y: event.clientY });
      }
      handlers.current.onMove(p.item, event.clientX, event.clientY);
    };
    const end = (event: PointerEvent) => {
      const p = press.current;
      if (!p || event.pointerId !== p.id) return;
      press.current = null;
      if (!p.isDragging) return;
      swallow.current = true;
      // A drag that ends off its element may send no click at all.
      window.setTimeout(() => {
        swallow.current = false;
      }, 60);
      setDrag(null);
      handlers.current.onDrop(
        p.item,
        event.clientX,
        event.clientY,
        event.type === "pointercancel"
      );
    };
    const click = (event: MouseEvent) => {
      if (!swallow.current) return;
      swallow.current = false;
      event.stopPropagation();
      event.preventDefault();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("click", click, true);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("click", click, true);
    };
  }, []);

  /** Put on an element's `onPointerDown`. */
  const begin = useCallback((item: T, event: ReactPointerEvent) => {
    if (event.button !== 0 || press.current) return;
    press.current = {
      id: event.pointerId,
      item,
      x: event.clientX,
      y: event.clientY,
      isDragging: false,
    };
  }, []);

  return { drag, begin };
}
