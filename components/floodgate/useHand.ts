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
  const [isLooking, setIsLooking] = useState(false);
  return {
    /** The open hand: one finger moves the land, the tool is put away. */
    isLooking,
    look: () => {
      ear.tap();
      setIsLooking(true);
      setIsTrayOpen(false);
    },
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
      setIsLooking(false);
      setIsTrayOpen(false);
    },
    take: (next: Tool) => {
      // The toys come out with the toy; pressed again, they go.
      setIsTrayOpen(next === "toy" && !isTrayOpen);
      setTool(next);
      setIsLooking(false);
      ear.tool(next);
    },
    takeToy: (next: ToyId) => {
      ear.toy(next);
      setToy(next);
      setIsTrayOpen(false);
    },
  };
}
