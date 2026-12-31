"use client";

import { useEffect, useRef } from "react";
import { OPEN_EDGE } from "@/lib/tides-out/regions";
import { MAP_PICTURE } from "../pictures";
import { FOCUS, GLASS } from "./kit";
import RoadLines from "./RoadLines";

interface MiniMapProps {
  /** Where she is, asked for every frame. */
  where: () => { x: number; z: number; yaw: number } | undefined;
  onOpen: () => void;
}

/** How far across the map's picture a place is, 0 to 100 (Atlas has the same). */
const across = (v: number) => 50 + (v / (OPEN_EDGE + 70)) * 50;

/** The sea bed round her, north up; the whole map is behind it. */
export default function MiniMap({ where, onOpen }: MiniMapProps) {
  const map = useRef<HTMLSpanElement>(null);
  const you = useRef<SVGSVGElement>(null);
  const ask = useRef(where);
  useEffect(() => {
    ask.current = where;
  });
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const at = ask.current();
      if (!at) return;
      map.current?.style.setProperty(
        "transform",
        `translate(${-across(at.x)}%, ${-across(at.z)}%)`
      );
      you.current?.style.setProperty("transform", `rotate(${at.yaw}rad)`);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <button
      type="button"
      aria-label="Worlds, map and lost things"
      data-testid="open-map"
      onClick={onOpen}
      className={`pointer-events-auto relative size-24 shrink-0 touch-manipulation overflow-hidden rounded-full short:size-16 ${GLASS} !border-[3px] !border-[#fff3dc] active:scale-95 ${FOCUS}`}
    >
      {/* safe-area-ok: inside the button. */}
      <span aria-hidden="true" className="absolute top-1/2 left-1/2 size-full">
        <span
          ref={map}
          className="absolute top-0 left-0 block size-[560%] origin-top-left will-change-transform"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={MAP_PICTURE}
            alt=""
            draggable={false}
            className="absolute inset-0 size-full max-w-none"
          />
          <RoadLines className="absolute top-0 left-0 size-full" />
        </span>
      </span>
      <svg
        ref={you}
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="absolute inset-0 m-auto size-8 short:size-6"
      >
        <path
          d="M22 12L4 4l4 8-4 8z"
          fill="#f2571a"
          stroke="#fff3dc"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
