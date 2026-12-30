"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { Stick } from "../engine/Engine";
import { DISPLAY } from "./kit";

const REACH = 58;

/** The keys that drive, as places on the stick. */
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};
const isTyping = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  e.target.closest("input, textarea, [role=dialog]") !== null;

interface ControlsProps {
  /** Where the engine reads the thumb. */
  onStick: (s: Stick) => void;
  onTurbo: (isOn: boolean) => void;
  onHonk: () => void;
  /** Filled from outside, ten times a second. */
  tank: RefObject<HTMLSpanElement | null>;
  isPing: boolean;
}

/**
 * The left thumb's stick comes up wherever the thumb goes down; the right has
 * TURBO and the horn. A finger can hold one and slide the other: every
 * pointer is followed by its own id.
 */
export default function Controls({
  onStick,
  onTurbo,
  onHonk,
  tank,
  isPing,
}: ControlsProps) {
  const [knob, setKnob] = useState<{
    x: number;
    y: number;
    dx: number;
    dy: number;
  } | null>(null);
  const [isTurbo, setIsTurbo] = useState(false);
  const thumb = useRef<{ id: number; x: number; y: number } | null>(null);
  const press = useRef<number | null>(null);
  const latest = useRef({ onStick, onTurbo, onHonk });
  useEffect(() => {
    latest.current = { onStick, onTurbo, onHonk };
  });

  useEffect(() => {
    const down = new Set<string>();
    const steer = () => {
      let x = 0;
      let y = 0;
      for (const k of down) {
        x += KEYS[k]?.[0] ?? 0;
        y += KEYS[k]?.[1] ?? 0;
      }
      const l = Math.max(1, Math.hypot(x, y));
      latest.current.onStick({ x: x / l, y: y / l });
    };
    const isGo = (c: string) =>
      c === "Space" || c === "ShiftLeft" || c === "ShiftRight";
    const onDown = (e: KeyboardEvent) => {
      if (isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (KEYS[e.code]) {
        down.add(e.code);
        steer();
      } else if (isGo(e.code)) {
        latest.current.onTurbo(true);
        setIsTurbo(true);
      } else if (e.code === "KeyH" && !e.repeat) latest.current.onHonk();
      else return;
      e.preventDefault();
    };
    const onUp = (e: KeyboardEvent) => {
      if (KEYS[e.code]) {
        down.delete(e.code);
        steer();
      } else if (isGo(e.code)) {
        latest.current.onTurbo(false);
        setIsTurbo(false);
      }
    };
    /** Nothing stays held when she looks away. */
    const letGo = () => {
      down.clear();
      thumb.current = null;
      press.current = null;
      setKnob(null);
      setIsTurbo(false);
      latest.current.onStick({ x: 0, y: 0 });
      latest.current.onTurbo(false);
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", letGo);
    document.addEventListener("visibilitychange", letGo);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", letGo);
      document.removeEventListener("visibilitychange", letGo);
      letGo();
    };
  }, []);

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (thumb.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    thumb.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    setKnob({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
  };
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const t = thumb.current;
    if (!t || t.id !== e.pointerId) return;
    let dx = e.clientX - t.x;
    let dy = e.clientY - t.y;
    const far = Math.hypot(dx, dy);
    if (far > REACH * 1.6) {
      // It follows a thumb that wanders off, so turning back is quick.
      const k = 1 - (REACH * 1.6) / far;
      t.x += dx * k;
      t.y += dy * k;
      dx -= dx * k;
      dy -= dy * k;
    }
    const k = 1 / Math.max(REACH, Math.hypot(dx, dy));
    onStick({ x: dx * k, y: dy * k });
    setKnob({ x: t.x, y: t.y, dx: dx * k * REACH, dy: dy * k * REACH });
  };
  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (thumb.current?.id !== e.pointerId) return;
    thumb.current = null;
    setKnob(null);
    onStick({ x: 0, y: 0 });
  };
  const turbo = (isOn: boolean, id: number) => {
    if (isOn) press.current = id;
    else if (press.current !== id) return;
    else press.current = null;
    onTurbo(isOn);
    setIsTurbo(isOn);
  };

  return (
    <>
      <div
        data-testid="stick-area"
        className="absolute inset-0 touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
      />
      {knob && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 size-0"
          ref={(el) => {
            el?.style.setProperty(
              "transform",
              `translate(${knob.x}px, ${knob.y}px)`
            );
          }}
        >
          <span className="absolute -top-16 -left-16 size-32 rounded-full border-4 border-[#fff3dc]/80 bg-[#12343b]/25" />
          <span
            className="absolute -top-8 -left-8 size-16 rounded-full border-4 border-[#12343b] bg-[#fff3dc]"
            ref={(el) => {
              el?.style.setProperty(
                "transform",
                `translate(${knob.dx}px, ${knob.dy}px)`
              );
            }}
          />
        </div>
      )}
      <div className="pointer-events-none absolute right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-end gap-4">
        <button
          type="button"
          tabIndex={-1}
          data-testid="honk"
          onPointerDown={(e) => {
            e.preventDefault();
            onHonk();
          }}
          className={`pointer-events-auto grid size-[4.5rem] touch-none place-items-center rounded-full border-4 border-[#12343b] text-center text-base leading-none font-extrabold shadow-[0_5px_0_#12343b] active:translate-y-1 active:shadow-none ${isPing ? "size-24 bg-[#0b8f8a] text-xl text-white" : "bg-[#ffb52e] text-[#12343b]"}`}
        >
          {isPing ? "PING" : "HONK"}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={isTurbo}
          data-testid="turbo"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            turbo(true, e.pointerId);
          }}
          onPointerUp={(e) => turbo(false, e.pointerId)}
          onPointerCancel={(e) => turbo(false, e.pointerId)}
          onLostPointerCapture={(e) => turbo(false, e.pointerId)}
          className={`pointer-events-auto relative grid size-28 touch-none place-items-center overflow-hidden rounded-full border-[5px] border-[#12343b] bg-[#fff3dc] sm:size-32 short:size-24 ${isTurbo ? "translate-y-1.5" : "shadow-[0_7px_0_#12343b]"}`}
        >
          {/* How much is in the tank. safe-area-ok: inside the button. */}
          <span
            ref={tank}
            className="absolute inset-0 origin-bottom bg-[#f2571a] transition-transform duration-100 ease-linear"
          />
          <span
            className={`${DISPLAY} relative text-2xl text-white [-webkit-text-stroke:5px_#12343b] [paint-order:stroke_fill] sm:text-3xl short:text-xl`}
          >
            TURBO
          </span>
        </button>
      </div>
    </>
  );
}
