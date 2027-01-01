"use client";

import { useEffect, useState } from "react";
import { TOOLS, TOY_IDS, type Tool } from "@/lib/floodgate/types";
import { Disc } from "./Earth";
import {
  CREAM,
  DEEP_GLASS,
  FADES,
  FOCUS,
  GLASS,
  LEGIBLE,
  LineIcon,
  PRESS,
  ToolIcon,
  ToyIcon,
} from "./kit";
import { HAND, TOOL_NAMES, TOY_NAMES } from "./names";
import type { ToolsProps } from "./tools";

const NAME_MS = 900;
const CELL =
  "relative grid size-11 touch-manipulation place-items-center rounded-full";
const ink = (isOn: boolean) => (isOn ? "text-[#15181a]" : "text-[#f4eee0]");

/**
 * The tools on a phone: all of them, always there, one tap each. A slim row at
 * the left thumb; held sideways, a column. Nothing to open, nothing to aim.
 */
export default function ToolRow({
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
  const [named, setNamed] = useState<string | null>(null);
  useEffect(() => {
    if (!named) return;
    const timer = window.setTimeout(() => setNamed(null), NAME_MS);
    return () => window.clearTimeout(timer);
  }, [named]);
  const take = (id: Tool) => {
    setNamed(id === "toy" ? null : TOOL_NAMES[id]);
    onTool(id);
  };
  const look = () => {
    setNamed(isLooking ? HAND.all : HAND.move);
    onHand();
  };

  return (
    <div data-fades className={`relative ${FADES}`}>
      <div
        role="group"
        aria-label="Tools"
        data-testid="tool-row"
        data-tool={isLooking ? "hand" : tool}
        className={`pointer-events-auto flex rounded-full p-1 max-[359px]:p-0.5 select-none landscape:flex-col ${GLASS}`}
      >
        <button
          type="button"
          aria-label={HAND.move}
          aria-pressed={isLooking}
          data-testid="tool-hand"
          onPointerDown={(e) => {
            if (e.button === 0) look();
          }}
          onClick={(e) => {
            if (e.detail === 0) look();
          }}
          className={`${CELL} ${PRESS} ${FOCUS} ${ink(isLooking)}`}
        >
          {isLooking && <Disc earth={null} />}
          <LineIcon is="hand" className="absolute inset-0 m-auto size-6.5" />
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
              data-testid={`tool-${id}`}
              onPointerDown={(e) => {
                if (e.button === 0) take(id);
              }}
              onClick={(e) => {
                if (e.detail === 0) take(id);
              }}
              className={`${CELL} ${PRESS} ${FOCUS} ${ink(isOn)}`}
            >
              {isOn && (
                <Disc earth={id === "pile" || id === "stone" ? earth : null} />
              )}
              <ToolIcon
                tool={id}
                toy={toy}
                className="absolute inset-0 m-auto size-7"
              />
            </button>
          );
        })}
      </div>

      {earth !== null && (
        <span
          role="meter"
          aria-label="Earth left"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(Math.min(1, earth) * 100)}
          data-testid="earth"
          className="sr-only"
        />
      )}

      <div className="absolute bottom-full left-0 mb-0.5 flex items-center landscape:bottom-0 landscape:left-full landscape:mb-0 landscape:ml-0.5">
        <button
          type="button"
          aria-label="Depths"
          aria-pressed={isDepths}
          data-testid="depths"
          onClick={onDepths}
          className={`pointer-events-auto grid size-11 touch-manipulation place-items-center ${PRESS}`}
        >
          <span
            className={`grid size-8 place-items-center rounded-full ${isDepths ? CREAM : GLASS}`}
          >
            <LineIcon is="depths" className="size-5" />
          </span>
        </button>
        {undos > 0 && (
          <button
            type="button"
            aria-label="Take back the last swipe"
            data-testid="undo"
            onClick={onUndo}
            className={`fg-fade pointer-events-auto grid size-11 touch-manipulation place-items-center text-[#f4eee0] ${PRESS}`}
          >
            <span
              className={`grid size-8 place-items-center rounded-full ${GLASS}`}
            >
              <LineIcon is="undo" className="size-4.5" />
            </span>
          </button>
        )}
        <span
          aria-hidden="true"
          className={`pointer-events-none ml-2 text-lg font-semibold whitespace-nowrap transition-opacity ${LEGIBLE} ${named && !isTrayOpen ? "opacity-100 duration-75" : "opacity-0 duration-300"}`}
        >
          {named}
        </span>
      </div>

      {isTrayOpen && (
        <div
          role="group"
          aria-label="Toys"
          data-testid="toys"
          className={`fg-slide pointer-events-auto absolute bottom-full left-0 z-10 mb-2 grid w-max grid-cols-5 rounded-[1.65rem] p-1 landscape:bottom-0 landscape:left-full landscape:mb-0 landscape:ml-2 ${DEEP_GLASS}`}
        >
          {TOY_IDS.map((id) => (
            <button
              key={id}
              type="button"
              aria-label={TOY_NAMES[id]}
              aria-pressed={toy === id}
              data-testid={`toy-${id}`}
              onClick={() => onToy(id)}
              className={`grid size-11 touch-manipulation place-items-center rounded-full ${PRESS} ${FOCUS} ${toy === id ? "bg-[#f4eee0] text-[#15181a]" : "text-[#f4eee0]"}`}
            >
              <ToyIcon id={id} className="size-7" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
