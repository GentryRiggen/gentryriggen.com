"use client";

/* eslint-disable @next/next/no-img-element -- pictures are data URLs made on the device */
import { useEffect, useLayoutEffect, useRef } from "react";
import { useStore } from "zustand";
import { partThumb } from "../look/partThumbs";
import type { DragStore } from "./dragStore";

interface DragChipProps {
  drag: DragStore;
}

/**
 * The held part's picture under the finger, a little above it so the
 * finger doesn't hide it. It fades while the part's ghost sits on a socket.
 */
export default function DragChip({ drag }: DragChipProps) {
  const el = useRef<HTMLDivElement>(null);
  const kind = useStore(drag, (s) => s.kind);
  const part = useStore(drag, (s) => s.part);
  const snapped = useStore(drag, (s) => s.kind === "part" && s.target !== null);
  const overBin = useStore(drag, (s) => s.overBin);

  // Follow the finger without re-rendering at 60 Hz.
  useEffect(() => {
    const put = (s: { x: number; y: number }) => {
      if (el.current) {
        el.current.style.transform = `translate3d(${s.x - 48}px, ${s.y - 104}px, 0)`;
      }
    };
    return drag.subscribe(put);
  }, [drag]);
  useLayoutEffect(() => {
    const s = drag.getState();
    if (el.current) {
      el.current.style.transform = `translate3d(${s.x - 48}px, ${s.y - 104}px, 0)`;
    }
  }, [drag, kind]);

  if (!kind || !part) return null;
  const src = partThumb(part);
  return (
    <div
      ref={el}
      aria-hidden="true"
      className={`pointer-events-none fixed top-0 left-0 z-40 size-24 transition-opacity duration-150 ${
        snapped ? "opacity-0" : overBin ? "opacity-60" : "opacity-100"
      }`}
    >
      <div className="grid size-full place-items-center rounded-3xl bg-white/55 shadow-[0_12px_30px_rgba(20,40,70,0.22)] ring-1 ring-white/80 backdrop-blur-md">
        {src && (
          <img
            src={src}
            alt=""
            className="size-20 object-contain"
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}
