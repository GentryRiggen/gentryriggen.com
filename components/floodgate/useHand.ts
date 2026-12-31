"use client";

import { useState } from "react";
import type { Tool, ToyId } from "@/lib/floodgate/types";
import type { FloodSound } from "./audio/useFloodSound";
import { isFirst } from "./options";

/** What the finger does, the toy it drops, and the tray they lie in. */
export function useHand(a: FloodSound) {
  const [tool, setTool] = useState<Tool>("dig");
  const [toy, setToy] = useState<ToyId>("duck");
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  return {
    tool,
    toy,
    isTrayOpen,
    closeTray: () => setIsTrayOpen(false),
    /** A valley opens with this in the hand. */
    start: (first: Tool) => {
      setTool(first);
      setIsTrayOpen(false);
    },
    take: (next: Tool) => {
      a.play("tap");
      // Toy, pressed again.
      setIsTrayOpen(next === "toy" && tool === "toy" && !isTrayOpen);
      setTool(next);
      if (isFirst(next)) a.say(`how-${next}`);
    },
    takeToy: (next: ToyId) => {
      a.play(next === "duck" ? "quack" : next === "piano" ? "piano" : "tap");
      setToy(next);
      setIsTrayOpen(false);
    },
  };
}
