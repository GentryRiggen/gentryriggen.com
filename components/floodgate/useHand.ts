"use client";

import { useState } from "react";
import type { Tool, ToyId } from "@/lib/floodgate/types";
import type { Ear } from "./audio/ear";

/**
 * What the finger does, the toy it drops, the tray they lie in, and whether the
 * land is seen in its depths.
 */
export function useHand(ear: Ear) {
  const [tool, setTool] = useState<Tool>("dig");
  const [toy, setToy] = useState<ToyId>("duck");
  const [isTrayOpen, setIsTrayOpen] = useState(false);
  const [isDepths, setIsDepths] = useState(false);
  return {
    tool,
    toy,
    isTrayOpen,
    isDepths,
    turnDepths: () => {
      ear.depths(!isDepths);
      setIsDepths(!isDepths);
    },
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
