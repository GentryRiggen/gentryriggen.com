"use client";

import { useEffect, useRef, useState } from "react";
import { Color } from "three";
import { ISLANDS, islandReach, WORLD } from "@/lib/wingworks/world/archipelago";
import type { AirportId } from "@/lib/wingworks/world/world";
import { GLASS } from "../look/palette";
import { landColour, seaColour } from "./terrain";
import type { HudStore } from "./track";

/**
 * The square the map shows: every island with a little sea round it
 * (each island's square, less most of its sea), centred on them all.
 */
export const MAP = (() => {
  let x0 = Infinity;
  let x1 = -Infinity;
  let z0 = Infinity;
  let z1 = -Infinity;
  for (const d of ISLANDS) {
    const r = islandReach(d);
    const half = r.half - 180;
    x0 = Math.min(x0, r.cx - half);
    x1 = Math.max(x1, r.cx + half);
    z0 = Math.min(z0, r.cz - half);
    z1 = Math.max(z1, r.cz + half);
  }
  return {
    cx: (x0 + x1) / 2,
    cz: (z0 + z1) / 2,
    /** Half the side, m. */
    span: Math.max(x1 - x0, z1 - z0) / 2,
  };
})();
const SPAN = MAP.span;
const PX = 192;

/** Where a world point is on the map, -1..1 across and down. */
export function mapPoint(x: number, z: number): { u: number; v: number } {
  return { u: (x - MAP.cx) / SPAN, v: (z - MAP.cz) / SPAN };
}

let picture: string | null = null;

/** The islands from above, drawn once from the world's heights. */
function mapPicture(): string | null {
  if (picture) return picture;
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = PX;
  c.height = PX;
  const g = c.getContext("2d");
  if (!g) return null;
  const img = g.createImageData(PX, PX);
  const col = new Color();
  for (let j = 0; j < PX; j++) {
    for (let i = 0; i < PX; i++) {
      const x = MAP.cx + ((i + 0.5) / PX) * 2 * SPAN - SPAN;
      const z = MAP.cz + ((j + 0.5) / PX) * 2 * SPAN - SPAN;
      const h = WORLD.heightAt(x, z);
      if (h < 0.3) seaColour(-h, col);
      else landColour(h, 0, x, z, col);
      // getHex gives sRGB, as the canvas wants.
      const hex = col.getHex();
      const k = (j * PX + i) * 4;
      img.data[k] = (hex >> 16) & 255;
      img.data[k + 1] = (hex >> 8) & 255;
      img.data[k + 2] = hex & 255;
      img.data[k + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  // Every airport's runway in grey, edged in white so it reads small.
  for (const r of WORLD.runways) {
    const { u, v } = mapPoint(r.centre.x, r.centre.z);
    g.save();
    g.translate(((u + 1) / 2) * PX, ((v + 1) / 2) * PX);
    g.rotate(r.heading);
    const l = Math.max((r.length / (2 * SPAN)) * PX, 9);
    const w = 3;
    g.fillStyle = "#ffffff";
    g.fillRect(-l / 2 - 1, -w / 2 - 1, l + 2, w + 2);
    g.fillStyle = "#5e646c";
    g.fillRect(-l / 2, -w / 2, l, w);
    g.restore();
  }
  picture = c.toDataURL();
  return picture;
}

/** Where an airport is on the map (its runway's middle). */
function airportPoint(id: AirportId): { u: number; v: number } | null {
  const a = WORLD.airports.find((p) => p.id === id);
  const r = a && WORLD.runways.find((w) => w.id === a.runway);
  return r ? mapPoint(r.centre.x, r.centre.z) : null;
}

interface MiniMapProps {
  hud: HudStore;
  /** A delivery's destination: a ring round its airport. */
  destination?: AirportId | null;
}

/**
 * The islands from above with the plane on them, north up, every airport
 * and (on a delivery) a ring round the one to fly to. Off the edge, the
 * plane waits at the rim, still pointing the way it flies.
 */
export default function MiniMap({ hud, destination = null }: MiniMapProps) {
  const [src, setSrc] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const goal = destination ? airportPoint(destination) : null;
  useEffect(() => {
    // Drawn on a canvas, so only once mounted in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSrc(mapPicture());
  }, []);
  useEffect(() => {
    const place = () => {
      const m = marker.current;
      const b = box.current;
      if (!m || !b) return;
      const { x, z, heading } = hud.getState();
      let { u, v } = mapPoint(x, z);
      const out = Math.max(Math.abs(u), Math.abs(v));
      if (out > 0.92) {
        u = (u / out) * 0.92;
        v = (v / out) * 0.92;
      }
      const half = b.clientWidth / 2;
      m.style.transform = `translate(${u * half}px, ${v * half}px) rotate(${heading}rad)`;
    };
    place();
    return hud.subscribe(place);
  }, [hud]);
  return (
    <div
      data-testid="flight-map"
      role="img"
      aria-label="Map of the islands"
      className={`${GLASS} size-24 overflow-hidden rounded-2xl p-1 sm:size-28`}
    >
      {/* The picture's own square: the plane and the ring are placed on it. */}
      <div ref={box} className="relative size-full">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            className="size-full rounded-xl object-cover"
            draggable={false}
          />
        )}
        {goal && (
          <div
            data-testid="flight-map-destination"
            className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-[#ff7a3d] shadow-[0_0_0_1.5px_white]"
            style={{
              left: `${((goal.u + 1) / 2) * 100}%`,
              top: `${((goal.v + 1) / 2) * 100}%`,
            }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div ref={marker} className="size-5">
            <svg
              viewBox="0 0 24 24"
              className="size-5 drop-shadow"
              aria-hidden="true"
            >
              <path
                d="M21 12c0-.6-.5-1-1.2-1h-4.1L11 4.8H9l2.2 6.2H7.3L5.9 9.2H4.4l.8 2.8-.8 2.8h1.5l1.4-1.8h3.9L9 19.2h2l4.7-6.2h4.1c.7 0 1.2-.4 1.2-1z"
                fill="#ff7a3d"
                stroke="#ffffff"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
