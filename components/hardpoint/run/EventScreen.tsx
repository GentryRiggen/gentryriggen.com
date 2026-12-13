"use client";

import { useState } from "react";
import {
  EVENTS,
  choiceBlock,
  hasOpenChoice,
  outcomeLines,
} from "@/lib/hardpoint/run/events";
import type { RunState } from "@/lib/hardpoint/run/types";
import { cardName } from "../battle/cardName";
import CardFace from "../battle/CardFace";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import HullBar from "./HullBar";
import MapNodeIcon from "./MapNodeIcon";
import { CARD, TILE, TILE_IDLE, TILE_OFF, TILE_PICKED } from "./rewardTiles";

interface EventScreenProps {
  run: RunState;
  /** Takes choice `index` (-1: "Move on", when neither can be taken). */
  onChoose: (index: number) => void;
  /** Leaves once the choice is made. */
  onContinue: () => void;
}

/**
 * An event on the map (0.11.0): a short scene, two choices with what each
 * gives and costs said plainly, then what happened. Tap a choice, then
 * confirm it; a choice you can't afford says why.
 */
export default function EventScreen({
  run,
  onChoose,
  onContinue,
}: EventScreenProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const event = run.event;
  if (!event) return null;
  const def = EVENTS[event.id];
  const outcome = event.outcome;
  const isStuck = !outcome && !hasOpenChoice(run, event.id);
  const upgradedCard = outcome?.upgraded
    ? run.deck.find((c) => c.id === outcome.upgraded?.cardId)
    : undefined;

  return (
    <div
      data-testid="hp-event"
      data-event={event.id}
      data-done={!!outcome}
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3">
        <div className="hp-rise flex flex-col items-center gap-1 pt-2 text-center">
          <span className="grid size-16 place-items-center rounded-2xl border-2 border-[#7c4204] bg-[#0b0f14]/70">
            <MapNodeIcon kind="event" className="size-11" />
          </span>
          <p
            className={`${DISPLAY} text-xs font-bold tracking-[0.25em] text-[#7dd3fc] uppercase`}
          >
            On the road · Row {run.stage + 1}
          </p>
          <h1
            className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]`}
          >
            {def.title}
          </h1>
          <p className="text-base leading-snug text-[#e6edf0]/85">{def.text}</p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col justify-center gap-3 overflow-y-auto px-1 py-1">
          {outcome ? (
            <div
              data-testid="hp-event-result"
              className="hp-rise flex flex-col items-center gap-3 rounded-2xl border-2 border-[#d97706] bg-[#1a1408]/80 p-4 text-center"
            >
              <p className={`${DISPLAY} text-lg font-bold text-[#e6edf0]`}>
                {outcome.choice >= 0
                  ? def.choices[outcome.choice].label
                  : "You move on"}
              </p>
              <p className="text-sm leading-snug text-[#e6edf0]/85">
                {outcome.choice >= 0
                  ? def.choices[outcome.choice].result
                  : "Nothing here you can use right now."}
              </p>
              {upgradedCard && (
                <span className={`${CARD} w-24`}>
                  <CardFace
                    {...upgradedCard}
                    size="large"
                    className="shadow-[0_0_18px_rgba(255,193,69,.55)]"
                  />
                </span>
              )}
              <ul className="flex flex-col gap-0.5">
                {outcomeLines(outcome, run.deck).map((line) => (
                  <li
                    key={line}
                    className={`${DISPLAY} text-sm font-bold ${
                      line.includes("−") || line.startsWith("Gone")
                        ? "text-[#fca5a5]"
                        : "text-[#4ade80]"
                    }`}
                  >
                    {line}
                  </li>
                ))}
              </ul>
              {upgradedCard && (
                <p className="sr-only">Now: {cardName(upgradedCard)}</p>
              )}
            </div>
          ) : (
            def.choices.map((choice, index) => {
              const block = choiceBlock(run, event.id, index);
              const isPicked = picked === index;
              return (
                <button
                  key={choice.label}
                  type="button"
                  data-testid={`hp-event-choice-${index}`}
                  aria-pressed={isPicked}
                  disabled={block !== null}
                  onClick={() => setPicked(isPicked ? null : index)}
                  className={`hp-rise ${TILE} ${
                    block ? TILE_OFF : isPicked ? TILE_PICKED : TILE_IDLE
                  } [animation-delay:120ms]`}
                >
                  <span
                    className={`${DISPLAY} block text-lg leading-tight font-bold text-[#e6edf0]`}
                  >
                    {choice.label}
                  </span>
                  <span className="mt-1 block text-sm leading-snug text-[#4ade80]">
                    {choice.gain || "Nothing gained, nothing lost"}
                  </span>
                  <span
                    className={`block text-sm leading-snug ${
                      choice.hullCost > 0
                        ? "text-[#fca5a5]"
                        : "text-[#e6edf0]/60"
                    }`}
                  >
                    {choice.hullCost > 0
                      ? `Costs ${choice.hullCost} Walker hull`
                      : "No cost"}
                  </span>
                  {block && (
                    <span className="mt-1 block text-xs text-[#fca5a5]/90">
                      {block}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        <HullBar label="Your Walker" hull={run.walker} max={run.walkerMax} />

        {outcome ? (
          <button
            type="button"
            data-testid="hp-event-continue"
            onClick={onContinue}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold`}
          >
            {outcome.then === "battle"
              ? "Into the fight"
              : outcome.then === "module"
                ? "Open the crate"
                : "Back to the map"}
          </button>
        ) : isStuck ? (
          <button
            type="button"
            data-testid="hp-event-move-on"
            onClick={() => onChoose(-1)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold`}
          >
            Move on
          </button>
        ) : (
          <button
            type="button"
            data-testid="hp-event-take"
            disabled={picked === null}
            onClick={() => picked !== null && onChoose(picked)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold disabled:opacity-40`}
          >
            {picked === null ? "Tap a choice" : def.choices[picked].label}
          </button>
        )}
      </div>
    </div>
  );
}
