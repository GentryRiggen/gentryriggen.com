"use client";

import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import Icon, { type IconName } from "./Icon";
import { FOCUS } from "./styles";
import { WRECK_CARDS, wreckOrStory } from "./WreckPicker";

/** What Play will play: her usual story, the kraken, a ship crash, or
 *  another ship's disaster. */
export type Happening = "story" | "kraken" | "crash" | "other";

interface WhatHappensProps {
  chosen: Happening;
  /** Her usual story: starred when it is her own real one. */
  story: { word: string; icon: IconName; isReal: boolean };
  onStory: () => void;
  onKraken?: () => void;
  /** Ship crash: its page of ships; `by` is who bumps into her. */
  crash?: { onOpen: () => void; by: string | null; isNew: boolean };
  whatIf: { label: string; onOpen: () => void };
  /** Every other disaster, and the one chosen now. */
  more?: {
    ship: ShipId;
    wreck: WreckId;
    likeStory: boolean;
    isOpen: boolean;
    onOpen: () => void;
  };
}

/** One card: a picture over a word, lit and ticked when chosen. */
const card = (isChosen: boolean) =>
  `relative flex min-h-20 min-w-0 flex-1 basis-0 touch-manipulation flex-col items-center justify-center gap-1 rounded-2xl border-2 px-1 py-1.5 text-center text-xs font-bold leading-tight text-white active:scale-95 motion-reduce:active:scale-100 sm:min-h-24 sm:text-base lg:min-h-20 lg:text-sm short:min-h-14 short:gap-0.5 short:rounded-xl short:py-1 short:text-xs ${
    isChosen
      ? "border-sky-300 bg-sky-800 ring-2 ring-sky-300"
      : "border-slate-600 bg-slate-800 hover:bg-slate-700"
  } ${FOCUS} focus-visible:ring-4 focus-visible:ring-amber-300`;

const PICTURE = "size-8 shrink-0 sm:size-10 lg:size-8 short:size-6";

function Tick() {
  return (
    <span
      aria-hidden="true"
      data-testid="shipwreck-happening-tick"
      className="absolute right-1 top-1 grid size-5 place-items-center rounded-full bg-sky-300 text-slate-950"
    >
      <Icon name="check" className="size-4" />
    </span>
  );
}

/**
 * "What happens to her?": the one place every way to sink her lives. A card
 * with nothing more to ask is chosen by a tap, and Play plays it; one that
 * needs an answer (who bumps into her? where?) opens the page that asks.
 */
export default function WhatHappens({
  chosen,
  story,
  onStory,
  onKraken,
  crash,
  whatIf,
  more,
}: WhatHappensProps) {
  const other = chosen === "other" && more ? WRECK_CARDS[more.wreck] : null;
  return (
    <div
      role="group"
      aria-labelledby="shipwreck-happens-heading"
      data-testid="shipwreck-happens"
      className="w-full max-w-3xl"
    >
      <h3
        id="shipwreck-happens-heading"
        className="mb-1.5 text-base font-bold text-slate-50 sm:text-lg short:sr-only"
      >
        What happens to her?
      </h3>
      <div className="flex gap-1.5 sm:gap-2.5">
        <button
          type="button"
          aria-pressed={chosen === "story"}
          data-testid="shipwreck-story-card"
          onClick={onStory}
          className={card(chosen === "story")}
        >
          <Icon name={story.icon} className={PICTURE} />
          <span>{story.word}</span>
          {story.isReal && (
            <span
              role="img"
              aria-label="What really happened"
              className="absolute left-1.5 top-0.5 text-base leading-none text-amber-300"
            >
              ★
            </span>
          )}
          {chosen === "story" && <Tick />}
        </button>
        {onKraken && (
          <button
            type="button"
            aria-pressed={chosen === "kraken"}
            data-testid="shipwreck-kraken-title"
            onClick={onKraken}
            className={card(chosen === "kraken")}
          >
            <Icon name="kraken" className={PICTURE} />
            Kraken
            {chosen === "kraken" && <Tick />}
          </button>
        )}
        {crash && (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={
              crash.by
                ? `Ship crash: the ${crash.by} bumps into her. Pick another ship`
                : "Ship crash: pick a ship to bump into her"
            }
            aria-pressed={chosen === "crash"}
            data-chosen={chosen === "crash"}
            data-testid="shipwreck-crash-open"
            onClick={crash.onOpen}
            className={card(chosen === "crash")}
          >
            <Icon name="collision" className={PICTURE} />
            <span>Ship crash</span>
            {crash.isNew && (
              <span
                data-testid="shipwreck-crash-new"
                className="absolute -right-1 -top-2 rounded-full bg-amber-300 px-1.5 text-xs font-bold leading-4 text-slate-950"
              >
                New!
              </span>
            )}
            {chosen === "crash" && <Tick />}
          </button>
        )}
        <button
          type="button"
          aria-label={whatIf.label}
          data-testid="shipwreck-what-if"
          onClick={whatIf.onOpen}
          className={card(false)}
        >
          <Icon name="pencil" className={PICTURE} />
          What if?
        </button>
        {more && (
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={more.isOpen}
            aria-pressed={other !== null}
            aria-label={moreSays(more, other !== null)}
            data-testid="shipwreck-wreck-button"
            data-wreck={more.wreck}
            data-like-story={
              more.wreck === more.ship ? undefined : String(more.likeStory)
            }
            onClick={more.onOpen}
            className={card(other !== null)}
          >
            <Icon name={other?.icon ?? "plus"} className={PICTURE} />
            <span className="max-w-full">{other?.word ?? "More…"}</span>
            {other && <Tick />}
          </button>
        )}
      </div>
    </div>
  );
}

function moreSays(
  { ship, wreck, likeStory }: NonNullable<WhatHappensProps["more"]>,
  isChosen: boolean
): string {
  if (!isChosen) return "More things that can happen to her";
  const fate = likeStory
    ? `just like the ${getShip(wreck).name}`
    : "a surprise";
  return `${WRECK_CARDS[wreck].word}: ${ship === wreck ? `her real ${wreckOrStory(wreck)}` : fate}, ${WRECK_CARDS[wreck].says}. Tap to choose another`;
}
