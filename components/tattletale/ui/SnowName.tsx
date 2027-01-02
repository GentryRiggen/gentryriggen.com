"use client";

import { useEffect, useRef } from "react";

/**
 * The game's name, as lamplit letters that it has snowed on. The snow is found
 * from the letters themselves: wherever there is a top, there is some on it.
 * Away from the winter they are only lamplit.
 */

const NAME = "Tattletale";

function sheet(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d")!;
}

function draw(
  into: HTMLCanvasElement,
  size: number,
  family: string,
  isSnowy: boolean
): void {
  const k = Math.min(3, window.devicePixelRatio || 1);
  const s = size * k;
  const font = `900 ${s}px ${family}`;
  const probe = sheet(1, 1);
  probe.font = font;
  const pad = Math.ceil(s * 0.16);
  const w = Math.ceil(probe.measureText(NAME).width) + pad * 2;
  const h = Math.ceil(s * 1.14);
  const base = s * 0.95;

  const letters = sheet(w, h);
  letters.font = font;
  letters.fillText(NAME, pad, base);

  // What is over a letter and not in it, a little way up, is snow.
  const cap = sheet(w, h);
  const deep = s * 0.05;
  for (let i = 0; i <= 8; i += 1)
    cap.drawImage(letters.canvas, 0, -deep * (i / 8));
  cap.globalCompositeOperation = "destination-out";
  cap.drawImage(letters.canvas, 0, s * 0.022);
  // Rounded off, and lying over the edge here and there.
  const snow = sheet(w, h);
  const r = s * 0.013;
  for (let a = 0; a < 12; a += 1)
    snow.drawImage(
      cap.canvas,
      Math.cos((a / 6) * Math.PI) * r,
      Math.sin((a / 6) * Math.PI) * r
    );
  const colour = (
    g: CanvasRenderingContext2D,
    fill: string | CanvasGradient
  ) => {
    g.globalCompositeOperation = "source-in";
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "source-over";
  };
  const under = sheet(w, h);
  under.drawImage(snow.canvas, 0, 0);
  colour(under, "#8fa6da");
  colour(snow, "#f7faff");

  const lamp = letters.createLinearGradient(0, base - s * 0.75, 0, base);
  lamp.addColorStop(0, "#fff0cb");
  lamp.addColorStop(0.55, "#ffd990");
  lamp.addColorStop(1, "#f5a94d");
  const side = sheet(w, h);
  side.drawImage(letters.canvas, 0, 0);
  colour(side, "#8a3f1f");
  colour(letters, lamp);

  into.width = w;
  into.height = h;
  into.style.width = `${w / k}px`;
  into.style.height = `${h / k}px`;
  const g = into.getContext("2d")!;
  g.shadowColor = "rgba(6,9,24,.6)";
  g.shadowBlur = s * 0.12;
  g.shadowOffsetY = s * 0.03;
  g.drawImage(side.canvas, 0, s * 0.02);
  g.shadowColor = "transparent";
  // As thick as they are cut.
  for (let i = 4; i > 0; i -= 1)
    g.drawImage(side.canvas, 0, (s * 0.03 * i) / 4);
  g.drawImage(letters.canvas, 0, 0);
  if (!isSnowy) return;
  // The snow's own shadow stays on the letters.
  const shade = sheet(w, h);
  shade.drawImage(under.canvas, 0, s * 0.014);
  g.globalAlpha = 0.85;
  g.drawImage(shade.canvas, 0, 0);
  g.globalAlpha = 1;
  g.drawImage(snow.canvas, 0, 0);
}

interface SnowNameProps {
  isSnowy: boolean;
  className: string;
}

export default function SnowName({ isSnowy, className }: SnowNameProps) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let isGone = false;
    const go = () => {
      if (isGone || !box.current || !canvas.current) return;
      const look = getComputedStyle(box.current);
      draw(canvas.current, parseFloat(look.fontSize), look.fontFamily, isSnowy);
    };
    const look = getComputedStyle(box.current!);
    void document.fonts.load(`900 40px ${look.fontFamily}`, NAME).then(go, go);
    window.addEventListener("resize", go);
    return () => {
      isGone = true;
      window.removeEventListener("resize", go);
    };
  }, [isSnowy]);
  return (
    <div ref={box} aria-hidden="true" className={className}>
      <canvas ref={canvas} className="inline-block" />
    </div>
  );
}
