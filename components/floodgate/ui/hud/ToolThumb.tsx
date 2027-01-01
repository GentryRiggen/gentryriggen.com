"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { TOOLS, TOY_IDS, type Tool, type ToyId } from "@/lib/floodgate/types";
import { Disc } from "./Earth";
import {
  CREAM,
  DEEP_GLASS,
  FADES,
  GLASS,
  LEGIBLE,
  LineIcon,
  PRESS,
  ToolIcon,
  ToyIcon,
} from "./kit";
import { TOOL_NAMES, TOY_NAMES } from "./names";

interface ToolThumbProps {
  tool: Tool;
  toy: ToyId;
  tools?: readonly Tool[];
  earth: number | null;
  undos: number;
  /** The land is shown in its depths. */
  isDepths: boolean;
  onDepths: () => void;
  onTool: (tool: Tool) => void;
  onToy: (toy: ToyId) => void;
  onUndo: () => void;
}

/** What the thumb is over: the disc itself, a tool, or a toy. */
type Over = "disc" | `tool:${Tool}` | `toy:${ToyId}`;

const CELL = "grid size-11 place-items-center rounded-full";
const lit = (isOn: boolean) =>
  isOn ? "bg-[#f4eee0] text-[#15181a]" : "text-[#f4eee0]";

/** A thumb is not exact: this far beside a thing is still on it. */
const SLACK = 12;

/**
 * What lies there, by where things come to rest: a quick thumb is up again
 * before the tools have finished growing out of the disc.
 */
function overAt(root: HTMLElement, x: number, y: number): Over | null {
  const off = root.getBoundingClientRect();
  let near = SLACK;
  let hit: Over | null = null;
  for (const node of root.querySelectorAll<HTMLElement>("[data-over]")) {
    let left = off.left;
    let top = off.top;
    for (
      let at: HTMLElement | null = node;
      at && at !== root;
      at = at.offsetParent as HTMLElement | null
    ) {
      left += at.offsetLeft;
      top += at.offsetTop;
    }
    const dx = Math.max(left - x, 0, x - left - node.offsetWidth);
    const dy = Math.max(top - y, 0, y - top - node.offsetHeight);
    const far = Math.hypot(dx, dy);
    if (far >= near) continue;
    near = far;
    hit = node.dataset.over as Over;
  }
  return hit;
}

/**
 * The tools on a phone: one disc under the left thumb, the tool in the hand.
 * A thumb on it opens the rest over it; slide to one and let go, or tap, and
 * tap again. It closes by itself.
 */
export default function ToolThumb({
  tool,
  toy,
  tools = TOOLS,
  earth,
  undos,
  isDepths,
  onDepths,
  onTool,
  onToy,
  onUndo,
}: ToolThumbProps) {
  const root = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [over, setOver] = useState<Over | null>(null);
  /** The toys lie beside the toy tool while the thumb is about there. */
  const [hasToys, setHasToys] = useState(false);
  const thumb = useRef<{ id: number; wasOpen: boolean } | null>(null);
  const liftedAt = useRef(-Infinity);

  const close = () => {
    setIsOpen(false);
    setHasToys(false);
    setOver(null);
  };
  useEffect(() => {
    if (!isOpen) return;
    const press = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", press, true);
    return () => document.removeEventListener("pointerdown", press, true);
  }, [isOpen]);

  const pick = (what: Over) => {
    const [kind, id] = what.split(":");
    if (kind === "toy") {
      if (tool !== "toy") onTool("toy");
      onToy(id as ToyId);
    } else if (id === "toy" && tool === "toy" && !hasToys) {
      setHasToys(true);
      return;
    } else if (id !== tool) onTool(id as Tool);
    close();
  };

  const under = (e: PointerEvent): Over | null =>
    root.current && overAt(root.current, e.clientX, e.clientY);
  const slide = (what: Over | null) => {
    setOver(what);
    if (what === "tool:toy" || what?.startsWith("toy:")) setHasToys(true);
    else if (what?.startsWith("tool:")) setHasToys(false);
  };

  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || thumb.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    thumb.current = { id: e.pointerId, wasOpen: isOpen };
    setIsOpen(true);
    setOver(under(e));
  };
  const move = (e: PointerEvent) => {
    if (thumb.current?.id !== e.pointerId) return;
    const what = under(e);
    if (what !== over) slide(what);
  };
  const lift = (e: PointerEvent, isDone: boolean) => {
    const was = thumb.current;
    if (was?.id !== e.pointerId) return;
    thumb.current = null;
    liftedAt.current = e.timeStamp;
    const what = isDone ? under(e) : null;
    setOver(null);
    if (what === "disc") {
      // The first tap leaves it open for the second.
      if (was.wasOpen) close();
    } else if (what) pick(what);
    else close();
  };
  /** Enter, or a screen reader: a click that no finger has just done. */
  const click = (e: { timeStamp: number }, work: () => void) => {
    if (e.timeStamp - liftedAt.current > 600) work();
  };

  return (
    <div data-fades className={`relative flex items-center gap-1 ${FADES}`}>
      <div
        ref={root}
        role="group"
        aria-label="Tools"
        onPointerDown={press}
        onPointerMove={move}
        onPointerUp={(e) => lift(e, true)}
        onPointerCancel={(e) => lift(e, false)}
        className="pointer-events-auto relative size-11 touch-none select-none"
      >
        <button
          type="button"
          aria-label={`${tool === "toy" ? TOY_NAMES[toy] : TOOL_NAMES[tool]}. Change tool`}
          aria-expanded={isOpen}
          data-testid="tool-disc"
          data-tool={tool}
          data-over="disc"
          onClick={(e) => click(e, () => (isOpen ? close() : setIsOpen(true)))}
          // On top: the tools grow out from behind it, and a quick tap is its own.
          className={`relative z-10 block size-11 rounded-full text-[#15181a] ${PRESS}`}
        >
          <Disc earth={earth} />
          <ToolIcon
            tool={tool}
            toy={toy}
            className="absolute inset-0 m-auto size-7"
          />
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
        </button>

        {isOpen && (
          <div
            data-testid="tools-open"
            className={`fg-grow absolute bottom-full -left-1 mb-2.5 flex flex-col-reverse rounded-full p-1 ${DEEP_GLASS}`}
          >
            {tools.map((id) => (
              <button
                key={id}
                type="button"
                aria-label={id === "toy" ? "Toys" : TOOL_NAMES[id]}
                aria-pressed={id === tool}
                data-testid={`tool-${id}`}
                data-over={`tool:${id}`}
                onClick={(e) => click(e, () => pick(`tool:${id}`))}
                className={`relative ${CELL} ${lit(over ? over === `tool:${id}` || (id === "toy" && over.startsWith("toy:")) : id === tool)}`}
              >
                <ToolIcon tool={id} toy={toy} className="size-7" />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute left-full ml-4 text-xl font-semibold whitespace-nowrap text-[#f4eee0] ${LEGIBLE} ${over === `tool:${id}` && id !== "toy" ? "" : "hidden"}`}
                >
                  {TOOL_NAMES[id]}
                </span>
              </button>
            ))}
            {hasToys && (
              <div
                role="group"
                aria-label="Toys"
                data-testid="toys"
                className={`fg-slide absolute top-0 left-full ml-2 grid w-max grid-cols-5 rounded-[1.65rem] p-1 landscape:grid-cols-10 ${DEEP_GLASS}`}
              >
                {TOY_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={TOY_NAMES[id]}
                    aria-pressed={toy === id}
                    data-testid={`toy-${id}`}
                    data-over={`toy:${id}`}
                    onClick={(e) => click(e, () => pick(`toy:${id}`))}
                    className={`${CELL} ${lit(over?.startsWith("toy:") ? over === `toy:${id}` : toy === id)}`}
                  >
                    <ToyIcon id={id} className="size-7" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        aria-label="Depths"
        aria-pressed={isDepths}
        data-testid="depths"
        onClick={onDepths}
        className={`pointer-events-auto grid size-11 place-items-center ${PRESS}`}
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
          className={`fg-fade pointer-events-auto grid size-11 place-items-center text-[#f4eee0] ${PRESS}`}
        >
          <span
            className={`grid size-8 place-items-center rounded-full ${GLASS}`}
          >
            <LineIcon is="undo" className="size-4.5" />
          </span>
        </button>
      )}
    </div>
  );
}
