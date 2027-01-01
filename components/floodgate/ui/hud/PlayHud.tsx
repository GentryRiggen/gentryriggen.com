"use client";

import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import type {
  BoonId,
  Gate,
  Tool,
  ToyId,
  ValleyId,
} from "@/lib/floodgate/types";
import { VALLEYS } from "@/lib/floodgate/valleys";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { View } from "../views";
import type { Frames, TapAt, Taps } from "./frames";
import GateTube from "./GateTube";
import Helps from "./Helps";
import { LEGIBLE, TYPE } from "./kit";
import Pins, { type Pin } from "./Pins";
import Swipes from "./Swipes";
import ToolRow from "./ToolRow";
import ToolStrip from "./ToolStrip";
import TopLine from "./TopLine";
import { useIsPhone } from "./useIsPhone";
import { useSwipeNear } from "./useSwipeNear";
import type { ToolsProps } from "./tools";

interface PlayHudProps {
  canvas: RefObject<HTMLCanvasElement | null>;
  frames: Frames;
  taps: Taps;
  valley: ValleyId;
  view: View;
  gate: Gate;
  tool: Tool;
  toy: ToyId;
  tools?: readonly Tool[];
  pins: readonly Pin[];
  /** The open hand: one finger moves the land. */
  isLooking: boolean;
  onHand: () => void;
  isTrayOpen: boolean;
  /** The land is shown in its depths. */
  isDepths: boolean;
  onDepths: () => void;
  /** A sheet lies over it. */
  isCovered: boolean;
  /** A dare just won: how well. */
  drops: number;
  /** Beside the handle, until it has been pulled once on this device. */
  hint: string | null;
  isCalm: boolean;
  onGate: (gate: Gate) => void;
  onTool: (tool: Tool) => void;
  onToy: (toy: ToyId) => void;
  onUndo: () => void;
  onLook: (pin: Pin) => void;
  onSheet: () => void;
  onHelp: (id: BoonId) => void;
  /** Somebody from the town stands there. */
  folkAt: TapAt;
  news?: ReactNode;
  /** A milestone, large over the valley. */
  milestone?: ReactNode;
  words?: ReactNode;
  /** What ends a thing, low in the middle. */
  bar?: ReactNode;
}

/**
 * Everything over the valley while it is played: tools at the left hand, the
 * gate at the right, one line on top, words low down. The rest is valley.
 */
export default function PlayHud({
  canvas,
  frames,
  taps,
  valley,
  view,
  gate,
  tool,
  toy,
  tools,
  pins,
  isLooking,
  onHand,
  isTrayOpen,
  isDepths,
  onDepths,
  hint,
  isCalm,
  isCovered,
  drops,
  onGate,
  onTool,
  onToy,
  onUndo,
  onLook,
  onSheet,
  onHelp,
  folkAt,
  news,
  milestone,
  words,
  bar,
}: PlayHudProps) {
  const root = useRef<HTMLDivElement>(null);
  useSwipeNear(canvas, root);
  const isPhone = useIsPhone();
  // After the pins, which are a child of this: a pin wins.
  const folk = useRef(folkAt);
  useEffect(() => {
    folk.current = folkAt;
  });
  useEffect(() => {
    const tapAt: TapAt = (x, y) => folk.current(x, y);
    taps.add(tapAt);
    return () => {
      taps.delete(tapAt);
    };
  }, [taps]);
  const { hold, dare } = view;
  const isOver = hold?.stage === "over" || (dare && dare.stage !== "on");
  // A phone has room for one thing at a time.
  const isBusy = isOver || (isPhone && hold?.offer);
  const handed: ToolsProps = {
    tool,
    toy,
    tools,
    isLooking,
    earth: hold ? hold.earth : null,
    isTrayOpen,
    undos: view.undos,
    isDepths,
    onHand,
    onDepths,
    onTool,
    onToy,
    onUndo,
  };
  return (
    <div
      ref={root}
      data-milestone={Boolean(milestone)}
      className={`group/hud pointer-events-none absolute inset-0 z-10 text-[#f4eee0] transition-opacity duration-150 ${isCovered ? "invisible opacity-0" : ""}`}
    >
      <Pins
        taps={taps}
        pins={pins}
        frames={frames}
        onLook={onLook}
        isPhone={isPhone}
        isDare={dare !== null}
      />

      <div
        className={`absolute inset-x-0 top-0 flex flex-col items-center ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        {dare ? (
          <button
            type="button"
            data-testid="valley-sheet-open"
            onClick={onSheet}
            className="pointer-events-auto flex max-w-[min(34rem,70vw)] fg-phone:max-w-[calc(100vw-8.5rem)] cursor-pointer flex-col items-center gap-2 pt-2 fg-phone:min-h-11 fg-phone:gap-1 fg-phone:pt-0 text-center text-balance"
          >
            <span className={`${TYPE.line} ${LEGIBLE}`} data-testid="dare-ask">
              {dare.ask}
            </span>
            <Swipes swipes={dare.swipes} par={dare.par} />
          </button>
        ) : (
          <TopLine
            name={VALLEYS[valley].name}
            count={
              hold
                ? `Flood ${hold.stage === "build" ? hold.held + 1 : Math.max(1, hold.flood)}`
                : ""
            }
            folk={hold ? null : (view.town?.folk ?? 0)}
            onOpen={onSheet}
          />
        )}
        {news}
        {/* The game goes on beside it, so on a phone it keeps off the thumbs. */}
        {isPhone && !isOver && bar}
      </div>

      {!isBusy && tools?.length !== 0 && (
        <div
          className={`absolute left-0 flex ${isPhone ? "bottom-0 z-10 pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] max-[359px]:pl-1" : "inset-y-0 items-center pl-[max(0.875rem,env(safe-area-inset-left))]"}`}
        >
          {isPhone ? <ToolRow {...handed} /> : <ToolStrip {...handed} />}
        </div>
      )}

      {!(isPhone && isBusy) && (
        <div
          className={`absolute right-0 flex ${isPhone ? "bottom-0 pr-[env(safe-area-inset-right)] pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "inset-y-0 items-center pr-[max(0.375rem,env(safe-area-inset-right))]"}`}
        >
          <GateTube
            frames={frames}
            gate={hold ? (hold.stage === "flood" ? 2 : 0) : gate}
            onGate={onGate}
            stops={hold ? "two" : "three"}
            isLocked={
              hold
                ? hold.stage !== "build" || hold.offer !== null
                : dare !== null && (dare.isGateFixed || dare.stage !== "on")
            }
            isBolted={dare?.isGateFixed}
            drops={drops}
            hint={hold?.offer ? null : hint}
            isCalm={isCalm}
            isPhone={isPhone}
          />
        </div>
      )}

      {milestone}

      {hold?.offer && (
        // safe-area-ok: in the middle, clear of every edge
        <div className="absolute inset-0 grid place-items-center">
          <Helps offer={hold.offer} onTake={onHelp} />
        </div>
      )}

      <div
        className={`absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 fg-phone:gap-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        {!(isPhone && isTrayOpen) && words}
        {/* A tall phone is too narrow for words between the two thumbs. */}
        {isPhone && !isBusy && <div className="hidden h-28 portrait:block" />}
        {(!isPhone || isOver) && bar}
      </div>
    </div>
  );
}
