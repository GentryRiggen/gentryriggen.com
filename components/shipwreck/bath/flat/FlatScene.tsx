"use client";

import { useEffect, useRef } from "react";
import type { Goo } from "@/lib/shipwreck/bath/goo";
import { getShip } from "@/lib/shipwreck/ships";
import type { BathSceneProps } from "../BathScene";
import { ShipSprites, Studio } from "./bake";
import { FlatStage } from "./stage";

interface FlatSceneProps extends Omit<BathSceneProps, "isLooking"> {
  goo: Goo;
}

/** Points to a chunky pixel, for a screen this small. */
function chunkOf(width: number, height: number): number {
  return Math.max(2, Math.round(Math.min(width, height) / 250));
}

/** The 2D bath on its canvas: the frame loop, the fingers, the pictures. */
export default function FlatScene({
  game,
  livery,
  style,
  isReducedMotion,
  panelPx,
  hasHat,
  goo,
  onSurprise,
  onSound,
  onReady,
  infoRef,
}: FlatSceneProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<FlatStage | null>(null);
  const links = useRef({ onSurprise, onSound, onReady });
  useEffect(() => {
    links.current = { onSurprise, onSound, onReady };
  });
  const gooRef = useRef(goo);

  useEffect(() => {
    const el = canvas.current;
    const g = el?.getContext("2d", { alpha: false });
    if (!el || !g) return;
    const s = new FlatStage(
      {
        sound: (sound, level) => links.current.onSound(sound, level),
        surprise: (id) => links.current.onSurprise(id),
      },
      gooRef.current
    );
    stage.current = s;

    let studio: Studio | null = null;
    /** What is on the pictures now; a new one when it no longer fits. */
    let shot = "";
    let chunk = 3;
    let size = { w: 0, h: 0 };
    let told = "";
    const measure = () => {
      const box = el.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) return;
      chunk = chunkOf(box.width, box.height);
      size = {
        w: Math.round(box.width / chunk),
        h: Math.round(box.height / chunk),
      };
      el.width = size.w;
      el.height = size.h;
    };
    /** Her pictures, big enough for this screen. */
    const develop = () => {
      const { ship, filament } = game.getState();
      const isLost = studio?.isLost ?? false;
      const key = `${ship}:${size.w}x${size.h}`;
      if (size.w === 0 || (key === shot && !isLost)) return;
      if (isLost) {
        studio?.dispose();
        studio = null;
      }
      const isNew = !studio;
      studio ??= new Studio();
      studio.setDay(filament === "glow" ? 0 : 1);
      s.ship?.dispose();
      s.ship = null;
      const spec = getShip(ship);
      // Sized by her hull and spars, in the part over the panel.
      const her = new ShipSprites(studio, spec, filament, livery, style);
      const free = size.h * 0.7;
      const px = Math.min(
        (size.w * (size.w > size.h ? 0.56 : 0.84)) / (her.half * 2),
        free / (her.tall * 1.15 + 7)
      );
      const wasPx = s.view.px;
      her.setScale(px);
      s.ship = her;
      const breakX = game.getState().track?.breakX;
      if (breakX !== null && breakX !== undefined) her.breakAt(breakX);
      if (isNew || !s.toys || wasPx !== px) s.toys = studio.toys(px);
      s.setView({ ...size, panel: 0, px });
      shot = key;
      if (told !== ship) {
        s.drop();
        s.drawn = 0;
      }
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);

    const off = game.subscribe((now, was) => {
      if (now.filament !== was.filament) {
        studio?.setDay(now.filament === "glow" ? 0 : 1);
        s.ship?.setFilament(now.filament);
      }
      const at = now.track?.breakX ?? null;
      if (at !== null && at !== (was.track?.breakX ?? null))
        s.ship?.breakAt(at);
    });

    let raf = 0;
    let last = performance.now();
    let waited = 0;
    let panel = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000));
      last = t;
      // Two frames late, so the "printing" words are on screen first.
      waited += 1;
      if (waited < 3) return;
      develop();
      if (!s.ship) return;
      panel = Math.round(panelPx.current / chunk);
      s.view = { ...s.view, ...size, panel };
      const was = game.getState();
      if (s.drawn > 1) was.step(dt);
      const now = game.getState();
      if (!now.isPaused) s.step(now, was, dt);
      s.draw(g, now);
      if (s.drawn >= 2 && told !== now.ship) {
        told = now.ship;
        links.current.onReady(now.ship);
      }
    };
    raf = requestAnimationFrame(loop);

    // Fingers. The first one down has it; more are let be.
    let finger: number | null = null;
    let at = { x: 0, y: 0, t: 0 };
    const spot = (e: PointerEvent): [number, number] => {
      const box = el.getBoundingClientRect();
      return [
        ((e.clientX - box.left) / box.width) * size.w,
        ((e.clientY - box.top) / box.height) * size.h,
      ];
    };
    const down = (e: PointerEvent) => {
      if (finger !== null || !s.ship) return;
      finger = e.pointerId;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // A pointer already gone.
      }
      const [x, y] = spot(e);
      at = { x, y, t: performance.now() };
      s.down(x, y, game.getState());
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      const [x, y] = spot(e);
      const now = performance.now();
      const dt = Math.max(0.004, Math.min(0.1, (now - at.t) / 1000));
      at = { x, y, t: now };
      s.move(x, y, dt, game.getState());
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      finger = null;
      s.up();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    if (infoRef) {
      const onScreen = ([x, y]: [number, number]): [number, number] => [
        x * chunk,
        y * chunk,
      ];
      infoRef.current = () => ({
        calls: 0,
        triangles: 0,
        isReady: s.drawn > 2 && told === game.getState().ship,
        shipAt: onScreen(s.toView(s.centre.x, s.centre.y)),
        spotOf: (id) => {
          const p = s.spotOf(id);
          return p && onScreen(p);
        },
      });
    }
    return () => {
      cancelAnimationFrame(raf);
      watch.disconnect();
      off();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      if (infoRef) infoRef.current = null;
      s.ship?.dispose();
      studio?.dispose();
      stage.current = null;
    };
  }, [game, livery, style, panelPx, infoRef]);

  useEffect(() => {
    if (stage.current) stage.current.isCalm = isReducedMotion;
  }, [isReducedMotion]);
  useEffect(() => {
    if (stage.current) stage.current.hasHat = hasHat;
  }, [hasHat]);
  useEffect(() => {
    if (gooRef.current === goo) return;
    gooRef.current = goo;
    stage.current?.pour(goo);
  }, [goo]);

  return (
    <canvas
      ref={canvas}
      data-testid="shipwreck-bath-flat"
      className="block size-full touch-none [image-rendering:pixelated]"
    />
  );
}
