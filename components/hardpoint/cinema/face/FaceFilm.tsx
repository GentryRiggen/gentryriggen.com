"use client";

import { useEffect, useRef, useState } from "react";
import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import { faceArt } from "../../art/art";
import { sceneSpeed } from "../speed";
import { makeFace } from "./films";
import type { FaceWay } from "./ways";

export interface FaceFilmProps {
  who: CommanderId;
  way: FaceWay;
  /** Null is from black. */
  from: Expression | null;
  to: Expression;
  /** Rolling. Before that it only gets its pictures ready. */
  isOn: boolean;
  /** How bright `to` is shown, as on the poster under it. */
  light?: number;
}

/** Kind to an old iPad. */
const MAX_PIXELS = 900_000;
/** Pictures later than this: go without. */
const PATIENCE_MS = 700;

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

/** A face as the poster under it shows it: filling, cut from the top. */
function plate(
  img: HTMLImageElement | null,
  w: number,
  h: number,
  light: number
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("No canvas");
  g.fillStyle = "#000";
  g.fillRect(0, 0, w, h);
  if (!img) return c;
  const size = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const [iw, ih] = [img.naturalWidth * size, img.naturalHeight * size];
  g.drawImage(img, (w - iw) / 2, 0, iw, ih);
  // Safari has no canvas filters: light on light does the same.
  g.globalCompositeOperation = "lighter";
  g.globalAlpha = Math.min(1, light - 1);
  if (light > 1) g.drawImage(img, (w - iw) / 2, 0, iw, ih);
  return c;
}

/**
 * A commander's picture going over to another one (0.57.0), on top of the
 * poster, which already shows how it ends.
 */
export default function FaceFilm({
  who,
  way,
  from,
  to,
  isOn,
  light = 1,
}: FaceFilmProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [isOver, setIsOver] = useState(false);
  const pictures = useRef<Promise<(HTMLImageElement | null)[]> | null>(null);

  useEffect(() => {
    pictures.current = Promise.all(
      [from, to].map((look) => (look ? load(faceArt(who, look)) : null))
    );
    // Whoever waits for it hears about it.
    pictures.current.catch(() => undefined);
  }, [from, to, who]);

  useEffect(() => {
    const canvas = ref.current;
    if (!isOn || !canvas) return;
    let isGone = false;
    let raf = 0;
    const stop = () => {
      if (isGone) return;
      isGone = true;
      window.cancelAnimationFrame(raf);
      setIsOver(true);
    };
    const patience = window.setTimeout(stop, PATIENCE_MS);
    // Turned on its side, the poster is another shape.
    window.addEventListener("resize", stop);
    const g = canvas.getContext("2d", { alpha: false });
    if (g)
      pictures.current
        ?.then(([a, b]) => {
          if (isGone) return;
          window.clearTimeout(patience);
          const [cw, ch] = [canvas.clientWidth, canvas.clientHeight];
          const ratio = Math.min(
            2,
            window.devicePixelRatio || 1,
            Math.sqrt(MAX_PIXELS / Math.max(1, cw * ch))
          );
          const w = Math.max(1, Math.round(cw * ratio));
          const h = Math.max(1, Math.round(ch * ratio));
          canvas.width = w;
          canvas.height = h;
          const film = makeFace(way, {
            g,
            w,
            h,
            a: plate(a, w, h, 1),
            b: plate(b, w, h, light),
          });
          let t = a ? 0 : (film.fromBlack ?? 0);
          let last = 0;
          const frame = (now: number) => {
            if (isGone) return;
            // A stall slows it, and never skips it. A frame's own time can be
            // a little before the moment that asked for it.
            const dt = last ? Math.max(0, now - last) / 1000 : 0;
            t += Math.min(0.05, dt) * sceneSpeed();
            last = now;
            try {
              film.draw(Math.min(t, film.end));
            } catch {
              // The poster under it already shows how it ends.
              return stop();
            }
            if (t < film.end) raf = window.requestAnimationFrame(frame);
            else if (!film.isKept) stop();
          };
          frame(performance.now());
        })
        .catch(stop);
    return () => {
      isGone = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(patience);
      window.removeEventListener("resize", stop);
    };
  }, [isOn, light, way]);

  if (isOver) return null;
  return (
    <canvas
      ref={ref}
      data-testid="hp-face-film"
      data-way={way}
      className={`absolute inset-0 h-full w-full ${isOn ? "bg-black" : "invisible"}`}
    />
  );
}
