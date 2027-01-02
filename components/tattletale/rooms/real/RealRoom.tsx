"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { CameraName, Stage } from "./stage";

const PLACES: { name: CameraName; label: string }[] = [
  { name: "doorway", label: "From the doorway" },
  { name: "lamp", label: "By the lamp" },
  { name: "shelf", label: "Close to the shelf" },
  { name: "outside", label: "From outside, with the front wall away" },
];

/** Look A: Gran's living room as a real room. A place to walk about and judge. */
export default function RealRoom() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage | null>(null);
  const [share, setShare] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [stick, setStick] = useState<Stage["walk"]["stick"]>(null);
  const isStill = usePrefersReducedMotion();

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let isGone = false;
    let mine: Stage | null = null;
    const onResize = () => mine?.resize();
    const onKey = (e: KeyboardEvent) => {
      const p = PLACES[Number(e.key) - 1];
      if (p) mine?.goTo(p.name);
    };
    const onHide = () => {
      if (document.hidden) mine?.stop();
      else mine?.start();
    };
    void (async () => {
      try {
        const { Stage } = await import("./stage");
        if (isGone) return;
        mine = new Stage(el, isStill, setShare);
        stage.current = mine;
        mine.walk.onStick = setStick;
        await mine.load();
        if (isGone) return;
        mine.start();
        setState("ready");
        window.addEventListener("resize", onResize);
        window.addEventListener("keydown", onKey);
        document.addEventListener("visibilitychange", onHide);
        if (process.env.NODE_ENV === "development")
          (window as unknown as { __room?: Stage }).__room = mine;
      } catch (e) {
        console.error(e);
        if (!isGone) setState("failed");
      }
    })();
    return () => {
      isGone = true;
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onHide);
      mine?.dispose();
      stage.current = null;
    };
  }, [isStill]);

  return (
    <main
      // safe-area-ok: a page for looking at the room, linked from nowhere
      className="fixed inset-0 touch-none overflow-hidden bg-[#0b0806] text-[#f3dcb6] select-none"
    >
      <canvas
        ref={canvas}
        className={`h-full w-full touch-none transition-opacity duration-1000 ${state === "ready" ? "opacity-100" : "opacity-0"}`}
        aria-label="Gran's living room at night. Drag to look round."
      />
      {state !== "ready" && (
        <p
          className="absolute inset-0 flex items-center justify-center text-lg"
          role="status"
        >
          {state === "failed"
            ? "The room could not be drawn on this device."
            : `Lighting the lamps… ${Math.round(share * 100)}%`}
        </p>
      )}
      {stick && (
        <div
          className="pointer-events-none absolute top-0 left-0 h-28 w-28 rounded-full border border-[#f3dcb6]/25"
          ref={(d) => {
            if (d)
              d.style.transform = `translate(${stick.x0 - 56}px, ${stick.y0 - 56}px)`;
          }}
        >
          <div
            className="absolute top-1/2 left-1/2 h-10 w-10 rounded-full bg-[#f3dcb6]/30"
            ref={(d) => {
              if (d)
                d.style.transform = `translate(calc(-50% + ${stick.x * 40}px), calc(-50% + ${stick.y * 40}px))`;
            }}
          />
        </div>
      )}
      {state === "ready" && (
        <nav
          aria-label="Places to look from"
          className="absolute top-0 right-0 flex gap-1 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(0.5rem,env(safe-area-inset-right))]"
        >
          {PLACES.map((p, i) => (
            <button
              key={p.name}
              type="button"
              aria-label={p.label}
              onClick={() => stage.current?.goTo(p.name)}
              className="h-11 w-11 rounded-full text-base text-[#f3dcb6]/70 hover:text-[#f3dcb6] focus-visible:outline-2 focus-visible:outline-[#f3dcb6]"
            >
              {i + 1}
            </button>
          ))}
        </nav>
      )}
    </main>
  );
}
