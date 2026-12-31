"use client";

import { TOOLS, TOY_IDS, type Tool, type ToyId } from "@/lib/floodgate/types";
import { DISPLAY, enamel, FOCUS, Plate, Rim } from "./kit";
import { ToolIcon, ToyIcon } from "./toolIcons";

export const TOOL_NAMES: Record<Tool, string> = {
  dig: "Dig",
  pile: "Pile",
  stone: "Stone",
  boom: "Boom",
  toy: "Toy",
};

const TOY_NAMES: Record<ToyId, string> = {
  duck: "Duck",
  bathtub: "Bathtub",
  rowboat: "Rowing boat",
  beachball: "Beach ball",
  piano: "Piano",
  toilet: "Toilet",
  barrel: "Barrel",
  log: "Log",
  canoe: "Canoe",
  gnome: "Gnome",
};

/** The one in the hand stands up out of the row, ringed in brass. */
const button = (isOn: boolean) =>
  `relative flex touch-manipulation flex-col items-center justify-center rounded-[10px] transition-transform duration-75 active:brightness-90 ${enamel("blue")} ${FOCUS} ${isOn ? "z-10 -translate-y-1.5 !shadow-[inset_0_1px_1px_rgba(255,255,255,.6),0_0_0_4px_#f2bf55,0_8px_14px_3px_rgba(4,12,28,.5)] brightness-115" : ""}`;

interface ToolBarProps {
  tool: Tool;
  toy: ToyId;
  isTrayOpen: boolean;
  /** Pressing Toy again opens the tray: the root's call. */
  onTool: (tool: Tool) => void;
  onToy: (toy: ToyId) => void;
}

export default function ToolBar({
  tool,
  toy,
  isTrayOpen,
  onTool,
  onToy,
}: ToolBarProps) {
  return (
    <div className="pointer-events-auto relative">
      {isTrayOpen && (
        <div className="fg-rise absolute inset-x-0 bottom-full mb-3 flex justify-center">
          <Plate className="p-2.5">
            <div
              role="group"
              aria-label="Toys"
              data-testid="toys"
              className="grid w-max grid-cols-5 gap-1 sm:gap-2"
            >
              {TOY_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-label={TOY_NAMES[id]}
                  aria-pressed={toy === id}
                  data-testid={`toy-${id}`}
                  onClick={() => onToy(id)}
                  className={`grid size-16 touch-manipulation place-items-center rounded-lg active:scale-95 sm:size-18 short:size-15 ${FOCUS} ${toy === id ? "bg-[#f8f4e7]/25 ring-[3px] ring-[#f2bf55]" : "bg-[#071a3d]/35"}`}
                >
                  <ToyIcon
                    id={id}
                    className="size-12 sm:size-14 short:size-11"
                  />
                </button>
              ))}
            </div>
          </Plate>
        </div>
      )}
      <div
        role="group"
        aria-label="Tools"
        className="flex justify-center gap-1.5 sm:gap-2.5"
      >
        {TOOLS.map((id, i) => (
          <button
            key={id}
            type="button"
            aria-label={TOOL_NAMES[id]}
            aria-pressed={tool === id}
            aria-keyshortcuts={String(i + 1)}
            data-testid={`tool-${id}`}
            onClick={() => onTool(id)}
            className={`size-16 sm:h-22 sm:w-20 short:size-16 ${button(tool === id)}`}
          >
            <Rim />
            <ToolIcon
              tool={id}
              toy={toy}
              className="size-10.5 sm:size-12 short:size-10.5"
            />
            <span
              className={`${DISPLAY} hidden text-xl leading-none sm:mt-0.5 sm:block short:hidden`}
            >
              {TOOL_NAMES[id]}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
