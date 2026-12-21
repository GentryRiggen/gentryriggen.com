"use client";

import { useEffect, useRef, useState } from "react";
import { Color } from "three";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import { GLASS } from "../look/palette";
import { landColour, seaColour } from "./terrain";
import type { HudStore } from "./track";

/** Half the side of the square the map shows, m. */
const SPAN = 1250;
const PX = 112;

let picture: string | null = null;

/** The island from above, drawn once from the world's heights. */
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
      const x = ((i + 0.5) / PX) * 2 * SPAN - SPAN;
      const z = ((j + 0.5) / PX) * 2 * SPAN - SPAN;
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
  // Runways in grey.
  g.fillStyle = "#5e646c";
  for (const r of WORLD.runways) {
    g.save();
    g.translate(
      ((r.centre.x + SPAN) / (2 * SPAN)) * PX,
      ((r.centre.z + SPAN) / (2 * SPAN)) * PX
    );
    g.rotate(r.heading);
    const l = (r.length / (2 * SPAN)) * PX;
    const w = Math.max((r.width / (2 * SPAN)) * PX, 2.2);
    g.fillRect(-l / 2, -w / 2, l, w);
    g.restore();
  }
  picture = c.toDataURL();
  return picture;
}

interface MiniMapProps {
  hud: HudStore;
}

/**
 * The island from above with the plane on it, north up. Off the edge, the
 * plane waits at the rim, still pointing the way it flies.
 */
export default function MiniMap({ hud }: MiniMapProps) {
  const [src, setSrc] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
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
      let u = x / SPAN;
      let v = z / SPAN;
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
      ref={box}
      data-testid="flight-map"
      role="img"
      aria-label="Map of the island"
      className={`${GLASS} relative size-24 overflow-hidden rounded-2xl p-1 sm:size-28`}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="size-full rounded-xl object-cover"
          draggable={false}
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
  );
}
