"use client";

import { useState } from "react";
import type { Tool, ToyId } from "@/lib/floodgate/types";
import type { Ear } from "./audio/ear";

/** What the finger does, the toy it drops, and the tray they lie in. */
export function useHand(ear: Ear) {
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
      // Toy, pressed again.
      setIsTrayOpen(next === "toy" && tool === "toy" && !isTrayOpen);
      setTool(next);
      ear.tool(next);
    },
    takeToy: (next: ToyId) => {
      ear.toy(next);
      setToy(next);
      setIsTrayOpen(false);
    },
  };
}
