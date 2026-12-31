"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import type { Stick } from "../engine/Engine";
import { DISPLAY, FOCUS } from "./kit";

/** The ring's own size (px), and what of it does something: a thumb laid
 *  down never quite lies still, and flat out comes well before the edge. */
const REACH = 58;
const STILL = 0.14;
const FLAT_OUT = 0.74;
/** How hard a push is, from how far the thumb went (in rings). */
export const push = (far: number) =>
  Math.min(1, Math.max(0, far - STILL) / (FLAT_OUT - STILL));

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
const KNOB =
  "border-[3px] border-[#fff3dc] bg-radial-[at_50%_20%] from-white via-[#f6e6c6] to-[#d9bf8e] shadow-[0_5px_14px_rgba(6,20,26,.45)]";
const isTyping = (e: KeyboardEvent) =>
  e.target instanceof HTMLElement &&
  e.target.closest("input, textarea, [role=dialog]") !== null;

interface ControlsProps {
  /** Where the engine reads the thumb. */
  onStick: (s: Stick) => void;
  onTurbo: (isOn: boolean) => void;
  onHonk: () => void;
  /** Filled from outside, ten times a second. */
  tank: RefObject<SVGCircleElement | null>;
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
    // A games pad, if there is one: left stick, A or a trigger, and B or X.
    let raf = 0;
    const pad = { isIn: false, isTurbo: false, isHonk: false };
    const poll = () => {
      raf = requestAnimationFrame(poll);
      const p = navigator.getGamepads?.().find((g) => g?.connected);
      if (!p) return;
      const [x = 0, y = 0] = p.axes;
      const cross = (a: number, b: number) =>
        (p.buttons[b]?.pressed ? 1 : 0) - (p.buttons[a]?.pressed ? 1 : 0);
      const dx = x + cross(14, 15);
      const dy = y + cross(12, 13);
      const far = Math.hypot(dx, dy);
      const isIn = far > 0.2;
      if (isIn || pad.isIn) {
        const k = isIn ? Math.min(1, far) / far : 0;
        latest.current.onStick({ x: dx * k, y: dy * k });
      }
      pad.isIn = isIn;
      const isGoing = [0, 5, 7].some((i) => p.buttons[i]?.pressed);
      if (isGoing !== pad.isTurbo) {
        pad.isTurbo = isGoing;
        latest.current.onTurbo(isGoing);
        setIsTurbo(isGoing);
      }
      const isHonk = [1, 2, 3].some((i) => p.buttons[i]?.pressed);
      if (isHonk && !pad.isHonk) latest.current.onHonk();
      pad.isHonk = isHonk;
    };
    const plugged = () => {
      cancelAnimationFrame(raf);
      poll();
    };
    if (navigator.getGamepads?.().some((g) => g?.connected)) plugged();
    window.addEventListener("gamepadconnected", plugged);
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
      cancelAnimationFrame(raf);
      window.removeEventListener("gamepadconnected", plugged);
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
    const now = Math.max(1, Math.hypot(dx, dy));
    const gas = push(now / REACH) / now;
    onStick({ x: dx * gas, y: dy * gas });
    const k = Math.min(1, REACH / now);
    setKnob({ x: t.x, y: t.y, dx: dx * k, dy: dy * k });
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
      {knob ? (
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
          <span className="absolute -top-[4.5rem] -left-[4.5rem] size-36 rounded-full border-[3px] border-[#fff3dc]/70 bg-[#0c2b34]/30" />
          <span
            className={`absolute -top-9 -left-9 size-[4.5rem] rounded-full ${KNOB}`}
            ref={(el) => {
              el?.style.setProperty(
                "transform",
                `translate(${knob.dx}px, ${knob.dy}px)`
              );
            }}
          />
        </div>
      ) : (
        // Where a thumb goes; anywhere does, really. Not with a mouse.
        <div
          aria-hidden="true"
          data-testid="stick-rest"
          className="pointer-events-none absolute bottom-[max(2rem,calc(env(safe-area-inset-bottom)+0.75rem))] left-[max(2rem,calc(env(safe-area-inset-left)+0.75rem))] hidden size-32 place-items-center rounded-full border-[3px] border-[#fff3dc]/45 bg-[#0c2b34]/20 pointer-coarse:grid short:size-28"
        >
          <span className={`size-14 rounded-full opacity-70 ${KNOB}`} />
        </div>
      )}
      <div className="pointer-events-none absolute right-[max(1.25rem,env(safe-area-inset-right))] bottom-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col items-end gap-5 short:gap-3">
        <button
          type="button"
          tabIndex={-1}
          data-testid="honk"
          onPointerDown={(e) => {
            e.preventDefault();
            onHonk();
          }}
          className={`pointer-events-auto relative mr-1 grid touch-none place-items-center rounded-full border-[3px] border-[#fff3dc] text-center leading-none font-extrabold shadow-[0_4px_16px_rgba(6,20,26,.4),inset_0_2px_0_rgba(255,255,255,.35),inset_0_-6px_10px_rgba(6,20,26,.18)] transition-transform duration-75 before:absolute before:-inset-3 before:rounded-full active:scale-90 ${isPing ? "size-24 bg-[#0b8f8a] text-xl text-white" : "size-[4.75rem] bg-[#ffb52e] text-base text-[#12343b]"} ${FOCUS}`}
        >
          {isPing ? "PING" : "HONK"}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-pressed={isTurbo}
          aria-label="Turbo"
          data-testid="turbo"
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            turbo(true, e.pointerId);
          }}
          onPointerUp={(e) => turbo(false, e.pointerId)}
          onPointerCancel={(e) => turbo(false, e.pointerId)}
          onLostPointerCapture={(e) => turbo(false, e.pointerId)}
          className={`group pointer-events-auto relative grid size-32 touch-none place-items-center rounded-full bg-[#0c2b34]/85 shadow-[0_6px_22px_rgba(6,20,26,.45)] transition-transform duration-75 before:absolute before:-inset-5 before:rounded-full sm:size-36 short:size-28 ${isTurbo ? "scale-95" : ""} ${FOCUS}`}
        >
          {/* How much is in the tank, round the edge. safe-area-ok: inside
              the button. */}
          <svg
            viewBox="0 0 100 100"
            aria-hidden="true"
            className="absolute inset-0 size-full -rotate-90"
          >
            <circle
              cx="50"
              cy="50"
              r="45"
              fill="none"
              stroke="#fff3dc"
              strokeOpacity="0.22"
              strokeWidth="7"
            />
            <circle
              ref={tank}
              cx="50"
              cy="50"
              r="45"
              fill="none"
              pathLength="100"
              strokeDasharray="100 100"
              strokeWidth="7"
              className="stroke-[#ffb52e] transition-[stroke-dashoffset] duration-100 ease-linear group-data-low:stroke-[#ff5a3c]"
            />
          </svg>
          <span
            aria-hidden="true"
            className={`grid size-[78%] place-items-center rounded-full bg-radial-[at_50%_22%] from-[#ff8a4a] via-[#f2571a] to-[#c93a08] shadow-[inset_0_2px_0_rgba(255,255,255,.45),inset_0_-5px_10px_rgba(80,14,0,.35)] transition-[filter] group-data-low:grayscale-[.65] ${isTurbo ? "brightness-110" : ""}`}
          >
            <span
              className={`${DISPLAY} text-[1.45rem] leading-none text-white [-webkit-text-stroke:4px_#7a2404] [paint-order:stroke_fill] sm:text-[1.7rem] short:text-[1.25rem]`}
            >
              <span className="group-data-air:hidden">TURBO</span>
              <span className="hidden group-data-air:inline">FLIP!</span>
            </span>
          </span>
        </button>
      </div>
    </>
  );
}
