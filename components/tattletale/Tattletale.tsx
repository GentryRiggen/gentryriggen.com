"use client";

import { useEffect, useRef, useState } from "react";
import { learn, newMemory } from "@/lib/tattletale/memory";
import { KINDS } from "@/lib/tattletale/kinds";
import { createTestHooks } from "@/lib/game-kit/testHooks";
import type { Memory, Round, RoundEvent } from "@/lib/tattletale/types";
import GameShell from "@/components/game-kit/GameShell";
import { Game } from "./engine/Game";
import { emojiOf } from "./engine/grey";
import { bodyPoint, thingPoint } from "./engine/layout";
import { pointers } from "./engine/pointers";

const CLUE: Record<string, string> = { wrong: "❓", many: "🔢", moved: "↔️", again: "🔁", door: "🚪", prints: "👣", dark: "🌑", dog: "🐕", noise: "👂", stir: "👀", giggle: "🤭", lost: "❔", look: "🔍", aha: "‼️", oops: "🤦", huh: "❔", doubt: "🙅", use: "🙂" };

export default function Tattletale() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const game = useRef<Game | null>(null);
  const memory = useRef<Memory>(newMemory());
  const [end, setEnd] = useState<Round | null>(null);
  const [night, setNight] = useState(1);

  useEffect(() => {
    const onEvents = (events: readonly RoundEvent[], r: Round) => {
      for (const e of events) if (e.is === "over") { memory.current = learn(r); setEnd(r); }
    };
    const g = new Game(canvas.current!, {
      onEvents,
      onFrame: (r, eye) => {
        const v = { x: 0, y: 0, z: 0 };
        bodyPoint(r.house, r.gran.at, v);
        const a = eye.toScreen(v.x, v.y + 1.9, v.z);
        const b = r.gran.bubble;
        bubble.current!.style.transform = `translate(${a.x - 40}px,${a.y - 44}px)`;
        bubble.current!.textContent = b ? `${CLUE[b.clue] ?? b.clue}${b.count ?? ""}${b.thing ? emojiOf(b.thing) : ""}${b.spot ? "🛏️" : ""}${b.way === 1 ? "→" : b.way === -1 ? "←" : ""}` : r.phase === "count" ? `🙈 ${Math.ceil(r.toCount)}${r.isSettled ? " skip a few" : ""}` : r.gran.isHumming ? "♪" : "";
        if (r.kid.as) thingPoint(r.house, r.kid.as, r.kid.at, v); else bodyPoint(r.house, r.kid.at, v);
        const k = eye.toScreen(v.x, v.y + (r.kid.as ? KINDS[r.kid.as].tall : 1.2) + 0.15, v.z);
        ring.current!.style.transform = `translate(${k.x - 30}px,${k.y - 20}px)`;
        ring.current!.textContent = `${"🤭".repeat(Math.round(r.kid.giggle * 5))}${r.kid.isHolding ? "😤" + Math.round(r.kid.breath * 5) : ""}` || "▾";
        const left = r.phase === "count" ? r.toCount : r.night.hunt - r.hunted;
        top.current!.textContent = `night ${r.night.n} ${r.phase} ${Math.max(0, Math.ceil(left))} ${r.isClockLit ? "🕰️ LIT" : ""}`;
      },
    });
    game.current = g;
    g.start(1, 3, memory.current);
    const size = () => g.resize();
    window.addEventListener("resize", size);
    const kd = (e: KeyboardEvent) => { if (g.hands.key(e.code, true)) e.preventDefault(); };
    const ku = (e: KeyboardEvent) => g.hands.key(e.code, false);
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);
    const off = createTestHooks("__tattletale", { game: g, ...pointers(g) });
    return () => { off(); g.dispose(); window.removeEventListener("resize", size); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, []);

  const go = (n: number) => { setNight(n); setEnd(null); game.current!.start(n, Math.floor(Math.random() * 1e9), memory.current); };
  return (
    <GameShell className="bg-black text-white">
      <canvas
        ref={canvas}
        className="absolute inset-0 size-full touch-none"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); game.current!.hands.press(e.pointerId, e.nativeEvent.offsetX, e.nativeEvent.offsetY); }}
        onPointerMove={(e) => game.current!.hands.move(e.pointerId, e.nativeEvent.offsetX, e.nativeEvent.offsetY)}
        onPointerUp={(e) => game.current!.hands.release(e.pointerId)}
        onPointerCancel={() => game.current!.hands.cancel()}
      />
      <div ref={bubble} className="pointer-events-none absolute top-0 left-0 text-3xl" />
      <div ref={ring} className="pointer-events-none absolute top-0 left-0 text-xl" />
      <div ref={top} className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2" />
      {end && (
        <div className="absolute inset-x-0 bottom-8 flex flex-col items-center gap-3 text-2xl">
          <p>{end.ending} {end.wasFound ? `found by ${end.foundBy}` : "never found"} {end.fooledHer ? "fooled her" : ""}</p>
          <div className="flex gap-3">{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className={`rounded bg-white/20 px-4 py-2 ${n === night ? "bg-white/50" : ""}`} onClick={() => go(n)}>{n}</button>)}</div>
        </div>
      )}
    </GameShell>
  );
}
