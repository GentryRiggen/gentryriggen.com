"use client";

import { useState } from "react";
import { cardDef, isOrder } from "@/lib/hardpoint/battle/cards";
import type { CardId } from "@/lib/hardpoint/battle/types";
import {
  commanderFor,
  nodeAt,
  rewardSource,
  upgraded,
} from "@/lib/hardpoint/run/run";
import type {
  Reward,
  RewardPick as Pick,
  RunState,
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
import {
  CARD,
  TILE,
  TILE_IDLE,
  TILE_PICKED,
  TRACK_WORDS,
  TileTitle,
  UpgradePair,
} from "./rewardTiles";

interface RewardPickProps {
  run: RunState;
  onTake: (pick: Pick) => void;
}

/** The heading and the line under it, by where the reward came from. */
function headingFor(run: RunState): { title: string; line: string } {
  const source = rewardSource(run);
  if (source === "cache") {
    return {
      title: "Supply cache",
      line: "No guards, no fight. Take one thing and keep moving.",
    };
  }
  if (source === "skirmish") {
    return { title: "Pick a reward", line: "The scrap drones are scrap." };
  }
  const row = run.stage - 1;
  const beaten = commanderFor(nodeAt(run, row)?.kind ?? "battle", row);
  return { title: "Pick a reward", line: `${beaten.name} is down.` };
}

/** After a win (or at a supply cache): pick one, then take it. */
export default function RewardPick({ run, onTake }: RewardPickProps) {
  const [picked, setPicked] = useState<Pick | null>(null);
  const offers = run.rewards ?? [];
  const heading = headingFor(run);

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
          <UpgradePair card={card} track={reward.track} />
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
            {heading.title}
          </h1>
          <p className="text-sm text-[#e6edf0]/75">{heading.line}</p>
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
