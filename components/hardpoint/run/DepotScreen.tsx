"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { cardDef } from "@/lib/hardpoint/battle/cards";
import {
  RUN,
  depotBlock,
  sortedDeck,
  upgradeTracks,
  upgraded,
} from "@/lib/hardpoint/run/run";
import type { DepotChoice, RunState, Track } from "@/lib/hardpoint/run/types";
import { cardName } from "../battle/cardName";
import CardFace from "../battle/CardFace";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import HullBar from "./HullBar";
import MapNodeIcon from "./MapNodeIcon";
import {
  TILE,
  TILE_IDLE,
  TILE_OFF,
  TILE_PICKED,
  TRACK_WORDS,
  TileTitle,
  UpgradePair,
} from "./rewardTiles";

interface DepotScreenProps {
  run: RunState;
  onTake: (choice: DepotChoice) => void;
}

type Mode = "menu" | "upgrade" | "remove";

/**
 * A depot on the map (0.11.0): one job, your pick. Repair the Walker,
 * upgrade any card one step (pick the card, then the track), or remove a
 * card from the deck (never below the smallest deck). Reuses the reward
 * tiles.
 */
export default function DepotScreen({ run, onTake }: DepotScreenProps) {
  const [mode, setMode] = useState<Mode>("menu");
  const [cardId, setCardId] = useState<number | null>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [isRepair, setIsRepair] = useState(false);
  const tracksRef = useRef<HTMLDivElement>(null);
  const deck = sortedDeck(run.deck);
  const card = run.deck.find((c) => c.id === cardId) ?? null;
  const repairTo = Math.min(run.walkerMax, run.walker + RUN.depotRepair);

  // The track tiles sit under the whole deck: bring them into view once a
  // card is picked, so the next step is on screen.
  useEffect(() => {
    if (mode === "upgrade" && cardId !== null) {
      tracksRef.current?.scrollIntoView?.({ block: "nearest" });
    }
  }, [mode, cardId]);

  const choice: DepotChoice | null =
    mode === "menu"
      ? isRepair
        ? { kind: "repair" }
        : null
      : mode === "remove" && card
        ? { kind: "remove", cardId: card.id }
        : mode === "upgrade" && card && track
          ? { kind: "upgrade", cardId: card.id, track }
          : null;

  const open = (next: Mode) => {
    setMode(next);
    setCardId(null);
    setTrack(null);
    setIsRepair(false);
  };

  const takeLabel = !choice
    ? mode === "menu"
      ? "Tap a job"
      : mode === "upgrade" && card
        ? "Pick an upgrade"
        : "Tap a card"
    : choice.kind === "repair"
      ? `Repair +${repairTo - run.walker}`
      : choice.kind === "remove" && card
        ? `Remove ${cardDef(card.unit).name}`
        : card && track
          ? `Upgrade to ${cardName(upgraded(card, track))}`
          : "Take it";

  const menuTile = (
    kind: DepotChoice["kind"],
    kicker: string,
    title: string,
    onPick: () => void,
    isPicked: boolean,
    body?: ReactNode
  ) => {
    const block = depotBlock(run, kind);
    return (
      <button
        type="button"
        data-testid={`hp-depot-${kind}`}
        aria-pressed={isPicked}
        disabled={block !== null}
        onClick={onPick}
        className={`hp-rise ${TILE} ${
          block ? TILE_OFF : isPicked ? TILE_PICKED : TILE_IDLE
        } [animation-delay:120ms]`}
      >
        <TileTitle kicker={kicker} title={title} />
        {body}
        {block && (
          <span className="block text-xs text-[#fca5a5]/90">{block}</span>
        )}
      </button>
    );
  };

  return (
    <div
      data-testid="hp-depot"
      data-mode={mode}
      className={`flex h-full w-full justify-center ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col gap-3 sm:max-w-2xl">
        <div className="hp-rise flex flex-col items-center gap-1 text-center">
          <span className="grid size-14 place-items-center rounded-2xl border-2 border-[#7c4204] bg-[#0b0f14]/70">
            <MapNodeIcon kind="depot" className="size-10" />
          </span>
          <h1
            className={`${DISPLAY} text-3xl font-black tracking-wide text-[#ffc145] drop-shadow-[0_3px_0_#7c4204]`}
          >
            Depot
          </h1>
          <p className="text-sm text-[#e6edf0]/75">
            {mode === "menu"
              ? "The crew has time for one job. Pick it."
              : mode === "upgrade"
                ? "Pick a card, then how to upgrade it."
                : `Pick a card to leave behind. Your deck can't go below ${RUN.minDeck}.`}
          </p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 py-1">
          {mode === "menu" ? (
            <div className="flex flex-1 flex-col justify-center gap-3">
              {menuTile(
                "repair",
                "Repair",
                `Your Walker +${RUN.depotRepair} hull`,
                () => setIsRepair(!isRepair),
                isRepair,
                <HullBar
                  label="Your Walker"
                  hull={run.walker}
                  max={run.walkerMax}
                  after={repairTo}
                />
              )}
              {menuTile(
                "upgrade",
                "Upgrade",
                "Any card you like, one step",
                () => open("upgrade"),
                false
              )}
              {menuTile(
                "remove",
                "Remove",
                "Thin your deck by one card",
                () => open("remove"),
                false
              )}
            </div>
          ) : (
            <>
              <ul
                data-testid="hp-depot-cards"
                className="grid grid-cols-4 gap-2 p-1 sm:grid-cols-6"
              >
                {deck.map((c) => {
                  const canPick =
                    mode === "remove" || upgradeTracks(c).length > 0;
                  const isPicked = c.id === cardId;
                  return (
                    <li key={c.id} className="aspect-[3/4]">
                      <button
                        type="button"
                        data-testid={`hp-depot-card-${c.id}`}
                        aria-pressed={isPicked}
                        aria-label={cardName(c)}
                        disabled={!canPick}
                        onClick={() => {
                          setCardId(isPicked ? null : c.id);
                          const tracks = upgradeTracks(c);
                          setTrack(tracks.length === 1 ? tracks[0] : null);
                        }}
                        className={`size-full touch-manipulation rounded-xl transition-transform focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                          isPicked
                            ? "-translate-y-1 shadow-[0_0_0_3px_#ffc145,0_10px_24px_rgba(0,0,0,.6)]"
                            : canPick
                              ? "active:scale-95"
                              : "opacity-35"
                        }`}
                      >
                        <CardFace {...c} size="large" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {mode === "upgrade" && card && (
                <div ref={tracksRef} className="flex flex-col gap-2">
                  {upgradeTracks(card).map((t) => (
                    <button
                      key={t}
                      type="button"
                      data-testid={`hp-depot-track-${t}`}
                      aria-pressed={track === t}
                      onClick={() => setTrack(t)}
                      className={`${TILE} ${track === t ? TILE_PICKED : TILE_IDLE}`}
                    >
                      <TileTitle
                        kicker={TRACK_WORDS[t].kicker}
                        title={TRACK_WORDS[t].what(cardDef(card.unit).name)}
                      />
                      <UpgradePair card={card} track={t} />
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2">
          {mode !== "menu" && (
            <button
              type="button"
              data-testid="hp-depot-back"
              onClick={() => open("menu")}
              className={`${GHOST_BUTTON} min-h-14 shrink-0 px-4 text-base`}
            >
              ‹ Back
            </button>
          )}
          <button
            type="button"
            data-testid="hp-depot-take"
            disabled={!choice}
            onClick={() => choice && onTake(choice)}
            className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 flex-1 truncate px-4 text-lg font-bold disabled:opacity-40`}
          >
            {takeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
