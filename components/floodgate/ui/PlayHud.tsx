"use client";

import type { ReactNode } from "react";
import type { Gate, Goal, Tool, ToyId } from "@/lib/floodgate/types";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { EarthGauge, HeldMarks, NextFlood } from "./HoldHud";
import { Mark, Round } from "./kit";
import Lever from "./Lever";
import Places from "./Places";
import PutBack from "./PutBack";
import ToolBar from "./ToolBar";
import type { View } from "./views";

interface PlayHudProps {
  view: View;
  gate: Gate;
  tool: Tool;
  toy: ToyId;
  isTrayOpen: boolean;
  hasArrow: boolean;
  best: number;
  onBack: () => void;
  onGate: (gate: Gate) => void;
  onTool: (tool: Tool) => void;
  onToy: (toy: ToyId) => void;
  onLook: (goal: Goal) => void;
  onFinds: () => void;
  onPutBack: () => void;
  onCome: () => void;
  /** Hangs under the top row, in the middle: news and captions. */
  children?: ReactNode;
  /** Stands by the tools for a while: over them on a tall screen, else left. */
  offer?: ReactNode;
}

/** Everything over the valley while it is played; its middle stays clear. */
export default function PlayHud({
  view: { places, hold },
  gate,
  tool,
  toy,
  isTrayOpen,
  hasArrow,
  best,
  onBack,
  onGate,
  onTool,
  onToy,
  onLook,
  onFinds,
  onPutBack,
  onCome,
  children,
  offer,
}: PlayHudProps) {
  const isOver = hold?.stage === "over";
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      <div
        className={`absolute inset-x-0 top-0 flex flex-col gap-2 ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        {/* The menu's own button is at the end of this row. */}
        <div className="flex flex-wrap items-center gap-2 pr-16 sm:gap-3">
          <Round
            label="Back to the start"
            testId="back"
            onClick={onBack}
            className="size-13 sm:size-14 short:size-13"
          >
            <Mark is="back" />
          </Round>
          <PutBack onYes={onPutBack} />
          {hold && <HeldMarks held={hold.held} best={best} />}
          <div className="max-sm:portrait:-mr-16 max-sm:portrait:basis-full">
            <Places
              view={places}
              hasGoals={!hold}
              onLook={onLook}
              onFinds={onFinds}
            />
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 landscape:items-start">
          {children}
        </div>
      </div>

      {!hold && (
        <div
          className={`absolute right-0 bottom-24 sm:portrait:bottom-0 landscape:bottom-1/2 landscape:translate-y-1/2 short:!bottom-0 short:!translate-y-0 ${SAFE_BOTTOM} pr-[max(0.75rem,env(safe-area-inset-right))]`}
        >
          <Lever gate={gate} onGate={onGate} hasArrow={hasArrow} />
        </div>
      )}
      {!isOver && (
        <div
          className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
        >
          {offer && (
            <div className="max-sm:self-start landscape:absolute landscape:bottom-0 landscape:left-0 landscape:pb-[max(0.75rem,env(safe-area-inset-bottom))] landscape:pl-[max(1rem,env(safe-area-inset-left))]">
              {offer}
            </div>
          )}
          {hold && (
            <div className="flex w-full items-end justify-between landscape:absolute landscape:inset-x-0 landscape:bottom-0 landscape:pr-[max(1rem,env(safe-area-inset-right))] landscape:pb-[max(0.75rem,env(safe-area-inset-bottom))] landscape:pl-[max(1rem,env(safe-area-inset-left))]">
              <EarthGauge earth={hold.earth} />
              <NextFlood hold={hold} onCome={onCome} />
            </div>
          )}
          {/* On a tall tablet the lever stands beside them. */}
          <div className={hold ? "" : "sm:portrait:mr-16"}>
            <ToolBar
              tool={tool}
              toy={toy}
              isTrayOpen={isTrayOpen}
              onTool={onTool}
              onToy={onToy}
            />
          </div>
        </div>
      )}
    </div>
  );
}
