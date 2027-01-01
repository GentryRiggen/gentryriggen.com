"use client";

import { useEffect, useRef, useState } from "react";
import { wideCoverUrl } from "@/lib/game-kit/covers";
import { CONSOLE_GAMES } from "@/lib/games-console/catalog";

interface BackdropProps {
  selected: string;
  /** The games either side too, so the next picture is already here. */
  nearby: readonly string[];
  isDimmed: boolean;
  isStill: boolean;
}

/** The chosen game's picture over the whole screen; it leans with the pointer. */
export default function Backdrop({
  selected,
  nearby,
  isDimmed,
  isStill,
}: BackdropProps) {
  const frame = useRef<HTMLDivElement>(null);
  // Once shown, a picture stays, so any two games can fade into each other.
  const [seen, setSeen] = useState(nearby);
  const fresh = nearby.filter((id) => !seen.includes(id));
  if (fresh.length > 0) setSeen([...seen, ...fresh]);

  useEffect(() => {
    if (isStill) return;
    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      frame.current?.style.setProperty(
        "transform",
        `translate3d(${(-x * 22).toFixed(1)}px, ${(-y * 14).toFixed(1)}px, 0)`
      );
    };
    window.addEventListener("pointermove", lean, { passive: true });
    return () => window.removeEventListener("pointermove", lean);
  }, [isStill]);

  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 overflow-hidden transition-[filter,opacity] duration-500 motion-reduce:transition-none ${isDimmed ? "opacity-30 blur-2xl" : ""}`}
    >
      <div
        ref={frame}
        className="absolute inset-x-[-1.5rem] top-[-1rem] h-[64%] transition-transform duration-300 ease-out sm:bottom-[-1rem] sm:h-auto"
      >
        {seen.map((id) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={id}
            src={wideCoverUrl(id)}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority={id === selected ? "high" : "low"}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${CONSOLE_GAMES[id]?.focus ?? ""} ${
              id === selected
                ? "animate-[gc-breathe_24s_ease-in-out_infinite_alternate] opacity-100 motion-reduce:animate-none"
                : "opacity-0"
            }`}
          />
        ))}
      </div>
      {/* Tall screens fade the picture into the page; wide ones shade the
          corner the words sit in. */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(7,9,12,.8)_0%,rgba(7,9,12,.66)_calc(env(safe-area-inset-top)_+_2rem),transparent_calc(env(safe-area-inset-top)_+_6.5rem)),linear-gradient(to_bottom,transparent_32%,#07090c_60%)] sm:bg-[linear-gradient(to_bottom,rgba(7,9,12,.6)_0%,transparent_20%,transparent_45%,rgba(7,9,12,.92)_100%),linear-gradient(75deg,rgba(7,9,12,.9)_0%,rgba(7,9,12,.58)_36%,transparent_66%)]" />
    </div>
  );
}
