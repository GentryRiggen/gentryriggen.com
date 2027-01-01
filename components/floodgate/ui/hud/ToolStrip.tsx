"use client";

import { useEffect, useState } from "react";
import { TOOLS, TOY_IDS, type Tool, type ToyId } from "@/lib/floodgate/types";
import {
  CREAM,
  FADES,
  FOCUS,
  GLASS,
  LEGIBLE,
  LineIcon,
  PRESS,
  SPRING,
  ToolIcon,
  ToyIcon,
  TYPE,
} from "./kit";
import { Disc, Fill } from "./Earth";
import { HAND, TOOL_NAMES, TOY_NAMES } from "./names";
import type { ToolsProps } from "./tools";

const NAME_MS = 1100;
/** One tool's room along the strip: the disc moves by it. */
const SPOT = "size-13";
const UNDER: Record<number, string> = {
  0: "",
  1: "translate-y-full",
  2: "translate-y-[200%]",
  3: "translate-y-[300%]",
  4: "translate-y-[400%]",
  5: "translate-y-[500%]",
};

/**
 * The tools: one slim strip of glass at the left hand, the open hand on
 * top, which moves the land. The one in the hand is the cream disc, which slides.
 */
export default function ToolStrip({
  tool,
  toy,
  tools = TOOLS,
  isLooking,
  earth,
  isTrayOpen,
  undos,
  isDepths,
  onHand,
  onDepths,
  onTool,
  onToy,
  onUndo,
}: ToolsProps) {
  /** Said beside it for a moment when it is taken, then gone. */
  const [named, setNamed] = useState<Tool | "move" | "all" | null>(null);
  useEffect(() => {
    if (!named) return;
    const timer = window.setTimeout(() => setNamed(null), NAME_MS);
    return () => window.clearTimeout(timer);
  }, [named]);

  const take = (id: Tool) => {
    setNamed(id === tool && !isLooking ? null : id);
    onTool(id);
  };
  const look = () => {
    setNamed(isLooking ? "all" : "move");
    onHand();
  };
  const at = isLooking ? 0 : Math.max(0, tools.indexOf(tool)) + 1;

  return (
    <div data-fades className={`relative ${FADES}`}>
      <div
        role="group"
        aria-label="Tools"
        className={`pointer-events-auto relative flex flex-col rounded-full p-1 ${GLASS}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1 left-1 rounded-full transition-transform ${SPRING} ${SPOT} ${UNDER[at]}`}
        >
          <Disc
            earth={
              !isLooking && (tool === "pile" || tool === "stone") ? earth : null
            }
          />
        </span>
        <button
          type="button"
          aria-label={HAND.move}
          aria-pressed={isLooking}
          aria-keyshortcuts="H"
          data-testid="tool-hand"
          onPointerDown={(e) => {
            if (e.button === 0) look();
          }}
          onClick={(e) => {
            if (e.detail === 0) look();
          }}
          className={`relative grid cursor-pointer place-items-center rounded-full ${SPOT} ${PRESS} ${FOCUS} ${isLooking ? "text-[#15181a]" : "text-[#f4eee0]"}`}
        >
          <LineIcon is="hand" className="size-7.5" />
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-full ml-3 whitespace-nowrap text-[#f4eee0] transition-opacity ${TYPE.line} ${LEGIBLE} ${named === "move" || named === "all" ? "opacity-100 duration-75" : "opacity-0 duration-300"}`}
          >
            {named === "all" ? HAND.all : HAND.move}
          </span>
        </button>
        {tools.map((id) => {
          const isOn = !isLooking && id === tool;
          return (
            <button
              key={id}
              type="button"
              aria-label={
                id === "toy" ? `Toy: ${TOY_NAMES[toy]}` : TOOL_NAMES[id]
              }
              aria-pressed={isOn}
              aria-expanded={id === "toy" ? isTrayOpen : undefined}
              aria-keyshortcuts={String(TOOLS.indexOf(id) + 1)}
              data-testid={`tool-${id}`}
              // At once, not when the finger comes up again.
              onPointerDown={(e) => {
                if (e.button === 0) take(id);
              }}
              onClick={(e) => {
                if (e.detail === 0) take(id);
              }}
              className={`relative grid cursor-pointer place-items-center rounded-full ${SPOT} ${PRESS} ${FOCUS} ${isOn ? "text-[#15181a]" : "text-[#f4eee0]"}`}
            >
              <ToolIcon tool={id} toy={toy} className="size-8" />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute left-full ml-3 whitespace-nowrap text-[#f4eee0] transition-opacity ${TYPE.line} ${LEGIBLE} ${named === id && !isTrayOpen ? "opacity-100 duration-75" : "opacity-0 duration-300"}`}
              >
                {TOOL_NAMES[id]}
              </span>
            </button>
          );
        })}
      </div>

      {earth !== null && <Measure earth={earth} />}
      {isTrayOpen && <Toys toy={toy} onToy={onToy} />}

      <button
        type="button"
        aria-label="Depths"
        aria-pressed={isDepths}
        aria-keyshortcuts="D"
        data-testid="depths"
        onClick={onDepths}
        className={`pointer-events-auto absolute bottom-full left-1/2 mb-3 grid size-12 -translate-x-1/2 cursor-pointer place-items-center rounded-full ${isDepths ? CREAM : GLASS} ${PRESS} ${FOCUS}`}
      >
        <LineIcon is="depths" className="size-7" />
      </button>
      <button
        type="button"
        aria-label="Take back the last swipe"
        aria-keyshortcuts="Z"
        data-testid="undo"
        disabled={undos === 0}
        onClick={onUndo}
        className={`absolute top-full left-1/2 mt-3 grid size-12 -translate-x-1/2 cursor-pointer place-items-center rounded-full ${GLASS} ${PRESS} ${FOCUS} ${undos ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
      >
        <LineIcon is="undo" className="size-6.5" />
      </button>
    </div>
  );
}

/** How much earth is left, whatever is in the hand. */
function Measure({ earth }: { earth: number }) {
  return (
    <span
      role="meter"
      aria-label="Earth left"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.min(1, earth) * 100)}
      data-testid="earth"
      className={`absolute inset-y-6 left-full ml-2 w-1.5 overflow-hidden rounded-full bg-[#f4eee0]/30 shadow-[0_0_4px_rgba(8,10,12,.5)]`}
    >
      <Fill part={earth} />
    </span>
  );
}

/** With the toy in the hand: all ten slide out beside it. */
function Toys({ toy, onToy }: { toy: ToyId; onToy: (toy: ToyId) => void }) {
  return (
    <div
      role="group"
      aria-label="Toys"
      data-testid="toys"
      className={`fg-slide pointer-events-auto absolute bottom-0 left-full ml-3 flex rounded-full p-1 ${GLASS}`}
    >
      {TOY_IDS.map((id) => (
        <button
          key={id}
          type="button"
          aria-label={TOY_NAMES[id]}
          aria-pressed={toy === id}
          data-testid={`toy-${id}`}
          onClick={() => onToy(id)}
          className={`grid cursor-pointer place-items-center rounded-full ${SPOT} ${PRESS} ${FOCUS} ${toy === id ? "bg-[#f4eee0] text-[#15181a]" : ""}`}
        >
          <ToyIcon id={id} className="size-8" />
        </button>
      ))}
    </div>
  );
}
