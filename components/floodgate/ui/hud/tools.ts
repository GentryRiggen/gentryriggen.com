import type { Tool, ToyId } from "@/lib/floodgate/types";

/** What both shapes of the tools are given: the strip, and a phone's row. */
export interface ToolsProps {
  tool: Tool;
  toy: ToyId;
  /** What may be used here; a dare may leave some out. */
  tools?: readonly Tool[];
  /** The open hand: one finger moves the land. */
  isLooking: boolean;
  /** The flood years: what is left of the earth, 0 to 1. Null: there is no end to it. */
  earth: number | null;
  isTrayOpen: boolean;
  undos: number;
  /** The land is shown in its depths. */
  isDepths: boolean;
  onHand: () => void;
  onDepths: () => void;
  onTool: (tool: Tool) => void;
  onToy: (toy: ToyId) => void;
  onUndo: () => void;
}
