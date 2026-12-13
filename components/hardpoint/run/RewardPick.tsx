"use client";

import { useState } from "react";
import { UPGRADES, cardDef, isOrder } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";
import { commanderAt, upgraded } from "@/lib/hardpoint/run/run";
import type {
  Reward,
  RewardPick as Pick,
  RunState,
  Track,
} from "@/lib/hardpoint/run/types";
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

interface RewardPickProps {
  run: RunState;
  onTake: (pick: Pick) => void;
}

const TILE =
  "w-full touch-manipulation rounded-2xl border-2 p-3 text-left transition-[transform,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]";
const TILE_IDLE = "border-[#334155] bg-[#1a232d]/90 active:scale-[0.98]";
const TILE_PICKED =
  "border-[#ffc145] bg-[#2a2310] shadow-[0_0_0_3px_rgba(255,193,69,.35),0_10px_30px_rgba(0,0,0,.5)]";
/** A reward card: bigger than the board's. */
const CARD = "aspect-[3/4] min-w-0 max-w-[6.75rem] flex-1 sm:max-w-32";

function TileTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <span className="mb-2 flex items-baseline gap-2">
      <span
        className={`${DISPLAY} text-xs font-bold tracking-[0.18em] text-[#7dd3fc] uppercase`}
      >
        {kicker}
      </span>
      <span className="truncate text-sm font-semibold text-[#e6edf0]">
        {title}
      </span>
    </span>
  );
}

/** Each upgrade track's name, and what one step does for a card. */
const TRACK_WORDS: Record<
  Track,
  { kicker: string; what: (name: string) => string }
> = {
  guns: {
    kicker: "Guns",
    what: (name) => `+${UPGRADES.gunsStep} attack for one ${name}`,
  },
  plating: {
    kicker: "Plating",
    what: (name) => `+${UPGRADES.platingStep} hull for one ${name}`,
  },
  legs: {
    kicker: "Legs",
    what: (name) => `One ${name} can step a slot a turn`,
  },
};

/** After a win: pick one of three, then take it. */
export default function RewardPick({ run, onTake }: RewardPickProps) {
  const [picked, setPicked] = useState<Pick | null>(null);
  const offers = run.rewards ?? [];
  const beaten = commanderAt(run.stage - 1);
  const next = commanderAt(run.stage);

  const isPicked = (index: number, unit?: CardId) =>
    picked?.index === index && (unit === undefined || picked.unit === unit);

  const renderOffer = (reward: Reward, index: number) => {
    if (reward.kind === "upgrade") {
      const card = run.deck.find((c) => c.id === reward.cardId);
      if (!card) return null;
      const after = upgraded(card, reward.track);
      const words = TRACK_WORDS[reward.track];
      return (
        <button
          type="button"
          data-testid={`hp-reward-${index}`}
          aria-pressed={isPicked(index)}
          aria-label={`Upgrade ${cardName(card)} to ${cardName(after)}`}
          onClick={() => setPicked({ index })}
          className={`${TILE} ${isPicked(index) ? TILE_PICKED : TILE_IDLE}`}
        >
          <TileTitle
            kicker={words.kicker}
            title={words.what(cardDef(card.unit).name)}
          />
          <span className="flex items-center justify-center gap-3">
            <span className={CARD}>
              <CardFace {...card} size="large" />
            </span>
            <span
              aria-hidden="true"
              className={`${DISPLAY} text-3xl font-black text-[#ffc145]`}
            >
              →
            </span>
            <span className={CARD}>
              <CardFace
                {...after}
                size="large"
                className="shadow-[0_0_18px_rgba(255,193,69,.55)]"
              />
            </span>
          </span>
        </button>
      );
    }
    if (reward.kind === "recruit") {
      return (
        <div
          data-testid={`hp-reward-${index}`}
          className={`${TILE} ${isPicked(index) ? TILE_PICKED : TILE_IDLE}`}
        >
          <TileTitle
            kicker="Recruit"
            title={
              reward.units.some(isOrder)
                ? "Add a mech or an order to your deck"
                : "Add a new card to your deck"
            }
          />
          <span className="flex justify-center gap-2">
            {reward.units.map((unit) => (
              <button
                key={unit}
                type="button"
                data-testid={`hp-recruit-${unit}`}
                aria-pressed={isPicked(index, unit)}
                aria-label={`Recruit ${isOrder(unit) ? "the order" : "a"} ${cardDef(unit).name}`}
                onClick={() => setPicked({ index, unit })}
                className={`${CARD} touch-manipulation rounded-xl transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                  isPicked(index, unit)
                    ? "-translate-y-1 shadow-[0_0_0_3px_#ffc145,0_10px_24px_rgba(0,0,0,.6)]"
                    : "active:scale-95"
                }`}
              >
                <CardFace
                  unit={unit}
                  guns={0}
                  plating={0}
                  legs={0}
                  size="large"
                />
              </button>
            ))}
          </span>
        </div>
      );
    }
    return (
      <button
        type="button"
        data-testid={`hp-reward-${index}`}
        aria-pressed={isPicked(index)}
        aria-label={`Field repair: Walker +${reward.amount} hull`}
        onClick={() => setPicked({ index })}
        className={`${TILE} ${isPicked(index) ? TILE_PICKED : TILE_IDLE}`}
      >
        <TileTitle
          kicker="Field repair"
          title={`Your Walker +${reward.amount} hull`}
        />
        <HullBar
          label="Your Walker"
          hull={run.walker}
          max={run.walkerMax}
          after={Math.min(run.walkerMax, run.walker + reward.amount)}
        />
      </button>
    );
  };

  return (
    <div
      data-testid="hp-reward"
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:max-w-5xl">
        <div className="hp-rise text-center">
          <h1
            className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]`}
          >
            Pick a reward
          </h1>
          <p className="text-sm text-[#e6edf0]/75">
            {beaten.name} is down. Next up: {next.name}.
          </p>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-1 sm:grid sm:grid-cols-3 sm:content-center sm:items-stretch">
          {offers.map((reward, index) => (
            <div key={index} className="hp-rise flex [animation-delay:120ms]">
              {renderOffer(reward, index)}
            </div>
          ))}
        </div>
        <button
          type="button"
          data-testid="hp-take-reward"
          disabled={!picked}
          onClick={() => picked && onTake(picked)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 px-6 text-xl font-bold disabled:opacity-40 sm:mx-auto sm:w-80`}
        >
          {picked ? "Take it" : "Tap a reward"}
        </button>
      </div>
    </div>
  );
}
