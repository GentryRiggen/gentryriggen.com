"use client";

import { wrecksByGroup } from "@/lib/shipwreck/shipGroups";
import { getShip } from "@/lib/shipwreck/ships";
import { shortNameOf } from "@/lib/shipwreck/ships/names";
import type { ShipId, WreckId } from "@/lib/shipwreck/ships/types";
import { STORY_SURVIVED } from "@/lib/shipwreck/story";
import Icon, { type IconName } from "./Icon";
import { FOCUS } from "./styles";

/**
 * Any ship in any wreck (1.14): picture cards, one per ship's story, in
 * groups (ice, crash, storm...), so a child who cannot read yet can choose what happens by its
 * picture (an iceberg, a navy ship's bump, a torpedo, a snow storm, three
 * torpedoes, a mine, rocks, a giant wave, a fire) on the sky of its time
 * of day.
 * The chosen ship's own wreck wears a star: the real one.
 */
interface WreckPickerProps {
  /** The chosen ship (her own wreck gets the star). */
  ship: ShipId;
  /** The chosen wreck (her own, or her default story, when none was
   *  picked). */
  wreck: WreckId;
  onWreck: (wreck: WreckId) => void;
  /**
   * Ram mode is on (1.34.1): HMS Hawke is not chosen (a ship crash plays in
   * the Hawke crash's waters too).
   */
  ram?: boolean;
}

/**
 * "wreck", or "story" for a story whose ship stayed afloat (the Olympic's
 * Hawke crash): she was never wrecked.
 */
export function wreckOrStory(id: WreckId): "wreck" | "story" {
  return STORY_SURVIVED.includes(id) ? "story" : "wreck";
}

/**
 * How another ship goes down in a story (1.29): two big picture buttons,
 * "Just like the Titanic" (her picture: how the Titanic went) or
 * "Surprise!" (a question mark: the game's physics decides). Shown only
 * for another ship's wreck; her own always goes as it really did.
 */
export function SinkChoice({
  wreck,
  likeStory,
  onLikeStory,
  giant = false,
}: {
  wreck: WreckId;
  likeStory: boolean;
  onLikeStory: (likeStory: boolean) => void;
  /** A giant ship (`isGiant`, the Icon): most wrecks only scratch her. */
  giant?: boolean;
}) {
  const from = getShip(wreck).name;
  const fate = WRECK_FATE[wreck];
  const options = [
    {
      on: true,
      icon: fate.icon,
      word: `Like the ${from}`,
      help: `She ${fate.words}, just like the ${from}.`,
      says: `Just like the ${from}: she ${fate.words}, at the same pace`,
      testid: "shipwreck-sink-like",
    },
    {
      on: false,
      icon: "help" as IconName,
      word: "Surprise!",
      help: giant
        ? "She is so big that most crashes only scratch her!"
        : "She might float, sink or break!",
      says: giant
        ? "Surprise: the game's physics decides. She is so big that most crashes only scratch her"
        : "Surprise: the game's physics decides. She might float, sink or break",
      testid: "shipwreck-sink-surprise",
    },
  ];
  return (
    <div className="pointer-events-auto flex flex-col gap-1.5">
      <div
        role="radiogroup"
        aria-label={
          STORY_SURVIVED.includes(wreck)
            ? "What happens to her?"
            : "How does she sink?"
        }
        data-testid="shipwreck-sink-choice"
        className="grid grid-cols-2 gap-2"
      >
        {options.map((o) => {
          const chosen = o.on === likeStory;
          return (
            <button
              key={o.testid}
              type="button"
              role="radio"
              aria-checked={chosen}
              aria-label={o.says}
              data-testid={o.testid}
              onClick={() => onLikeStory(o.on)}
              className={`relative flex min-h-16 touch-manipulation items-center justify-center gap-2 rounded-2xl border px-2 py-2 text-white shadow-lg shadow-black/40 active:scale-95 ${
                chosen
                  ? "border-amber-200 bg-amber-500/35 ring-4 ring-amber-400/80"
                  : "border-white/15 bg-slate-800/70 opacity-75 hover:opacity-100"
              } ${FOCUS}`}
            >
              <Icon
                name={o.icon}
                className="size-9 shrink-0 drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
              />
              <span className="text-left text-sm font-semibold leading-tight">
                {o.word}
              </span>
            </button>
          );
        })}
      </div>
      <p
        data-testid="shipwreck-sink-help"
        className="text-center text-xs text-slate-200"
      >
        {options.find((o) => o.on === likeStory)?.help}
      </p>
    </div>
  );
}

interface WreckCard {
  icon: IconName;
  /** How many of the icon (the Carpathia's three torpedoes). */
  count?: number;
  /** One short word under the picture, for whoever can read it. */
  word: string;
  /** Spoken: what happens, where and when. */
  says: string;
  /** Its sky (Tailwind gradient): night, afternoon, storm, morning. */
  sky: string;
  /** A little moon or sun in the corner. */
  light: "moon" | "sun" | "snow";
}

export const WRECK_CARDS: Record<WreckId, WreckCard> = {
  titanic: {
    icon: "iceberg",
    word: "Iceberg",
    says: "an iceberg in the North Atlantic, at night",
    sky: "from-indigo-950 via-slate-900 to-sky-950",
    light: "moon",
  },
  olympic: {
    icon: "collision",
    word: "HMS Hawke",
    says: "the navy ship HMS Hawke near Cowes, in the afternoon",
    sky: "from-sky-400 via-sky-600 to-blue-900",
    light: "sun",
  },
  lusitania: {
    icon: "torpedo",
    word: "Torpedo",
    says: "a torpedo off the coast of Ireland, in the afternoon",
    sky: "from-sky-400 via-sky-600 to-blue-900",
    light: "sun",
  },
  empress: {
    icon: "collision",
    word: "Storstad",
    says: "the coal ship Storstad in fog on the St. Lawrence, at night",
    sky: "from-indigo-950 via-slate-900 to-sky-950",
    light: "moon",
  },
  fitzgerald: {
    icon: "storm",
    word: "Snow storm",
    says: "a snow storm on Lake Superior",
    sky: "from-slate-400 via-slate-600 to-slate-800",
    light: "snow",
  },
  carpathia: {
    icon: "torpedo",
    count: 3,
    word: "3 torpedoes",
    says: "three torpedoes far out at sea, in the morning",
    sky: "from-sky-300 via-sky-500 to-blue-800",
    light: "sun",
  },
  britannic: {
    icon: "mine",
    word: "Mine",
    says: "a mine near the island of Kea, in the morning",
    sky: "from-amber-200 via-sky-400 to-blue-800",
    light: "sun",
  },
  concordia: {
    icon: "rocks",
    word: "Rocks",
    says: "rocks by the island of Giglio, at night",
    sky: "from-violet-950 via-indigo-900 to-slate-900",
    light: "moon",
  },
  poseidon: {
    icon: "wave",
    word: "Giant wave",
    says: "a giant wave far out at sea, at night",
    sky: "from-slate-950 via-blue-950 to-cyan-950",
    light: "moon",
  },
  // The fire before dawn, then five days and nights adrift and towed home
  // (spec R4): a dawn sky over the night.
  triumph: {
    icon: "fire",
    word: "Poop Cruise",
    says: "a fire in her engine room, then days adrift in the Gulf of Mexico with no power",
    sky: "from-amber-200 via-sky-500 to-indigo-950",
    light: "sun",
  },
  // 12:28 PM on a clear November day at New Orleans: a sunny midday sky.
  heritage: {
    icon: "collision",
    word: "Tanker",
    says: "a tanker whose steering broke, at a wharf in New Orleans, in the afternoon",
    sky: "from-sky-300 via-sky-500 to-blue-800",
    light: "sun",
  },
  // The fire began in the afternoon; her story plays at night (R13), when
  // she rolled over: the night's sky, lit orange by the fire.
  normandie: {
    icon: "fire",
    word: "Fire",
    says: "a fire at her pier in New York, into the night",
    sky: "from-slate-950 via-orange-950 to-orange-700",
    light: "moon",
  },
  // 7:55 AM on a Sunday in Hawaii: a clear morning sky over the harbour.
  arizona: {
    icon: "plane",
    word: "Air raid",
    says: "planes and bombs at Pearl Harbor, in the morning",
    sky: "from-amber-200 via-sky-400 to-sky-700",
    light: "sun",
  },
  // A month in the pack ice of the Weddell Sea in the polar spring (spec
  // R5, R9): a pale sky over white ice.
  endurance: {
    icon: "crushed",
    word: "Pack ice",
    says: "pack ice that squeezed her for weeks near Antarctica",
    sky: "from-sky-200 via-slate-200 to-sky-600",
    light: "sun",
  },
  // A foggy night at sea off Nantucket, to the next morning.
  doria: {
    icon: "collision",
    word: "Stockholm",
    says: "the Swedish liner Stockholm in fog at sea off Nantucket, from night to morning",
    sky: "from-indigo-950 via-slate-900 to-sky-950",
    light: "moon",
  },
  // A Sunday in Hong Kong harbour into the night, when she rolled over:
  // the night's sky, lit orange by the fire.
  elizabeth: {
    icon: "fire",
    word: "Fire",
    says: "fires in Hong Kong harbour, from day into the night",
    sky: "from-slate-950 via-orange-950 to-orange-700",
    light: "moon",
  },
  // A December afternoon gale on the North Atlantic (her R9): the storm's
  // grey sky.
  mary: {
    icon: "wave",
    word: "Winter gale",
    says: "a giant wave in a winter gale on the North Atlantic, in the afternoon",
    sky: "from-slate-400 via-slate-600 to-slate-800",
    light: "sun",
  },
  // A sunny August afternoon in Stockholm harbour, 1628 (her R9).
  vasa: {
    icon: "wind",
    word: "Gusts",
    says: "gusts of wind in Stockholm harbour, on a sunny afternoon in 1628",
    sky: "from-amber-200 via-sky-400 to-sky-700",
    light: "sun",
  },
  // A clear late morning in the Coral Sea, 1942, into the evening (her
  // clock): a bright tropical sky, dusk low down.
  lexington: {
    icon: "plane",
    word: "Planes",
    says: "planes with torpedoes and bombs in the Coral Sea, on a sunny day in 1942",
    sky: "from-sky-300 via-sky-500 to-orange-400",
    light: "sun",
  },
  // Thirteen grey winter days off the Azores, 2022 (her R3): her fire's
  // glow under a grey Atlantic sky.
  felicity: {
    icon: "fire",
    word: "Car fire",
    says: "a fire in her cargo of cars off the Azores, for thirteen days in 2022",
    sky: "from-slate-500 via-slate-700 to-orange-800",
    light: "sun",
  },
  // A bright spring morning on a quarry lake, 2023: blue sky over clear
  // blue-green water.
  tokio: {
    icon: "wave",
    word: "Toy spill",
    says: "a giant wave in a grey winter storm in 1997, and a sea full of toys",
    sky: "from-slate-300 via-sky-600 to-slate-700",
    light: "sun",
  },
  winterhaven: {
    icon: "leaky",
    word: "Leaks",
    says: "very big leaks on a quiet lake, on a sunny morning in 2023",
    sky: "from-sky-300 via-sky-400 to-teal-600",
    light: "sun",
  },
  // A golden June evening at the inlet, 1718.
  revenge: {
    icon: "sandbar",
    word: "Sandbar",
    says: "a sandbar by a beach in North Carolina, on a golden evening in 1718",
    sky: "from-amber-200 via-orange-400 to-teal-700",
    light: "sun",
  },
  // A warm September evening on a brown river, 1856.
  arabia: {
    icon: "snag",
    word: "Hidden tree",
    says: "a sunken tree in the Missouri River, on a warm evening in 1856",
    sky: "from-sky-300 via-amber-200 to-amber-800",
    light: "sun",
  },
  icecream: {
    icon: "icecream",
    word: "Hot, hot sun",
    says: "the hottest day ever, and a ship that melts",
    sky: "from-sky-400 via-pink-200 to-teal-500",
    light: "sun",
  },
};

/**
 * How each story's own ship really went down (1.29): the "Just like"
 * button's picture and words, for another ship sent into that story.
 */
export const WRECK_FATE: Record<WreckId, { icon: IconName; words: string }> = {
  titanic: { icon: "break", words: "breaks in two" },
  olympic: { icon: "afloat", words: "stays afloat" },
  lusitania: { icon: "sinks", words: "sinks fast" },
  empress: { icon: "sinks", words: "sinks fast" },
  fitzgerald: { icon: "break", words: "breaks in two" },
  carpathia: { icon: "sinks", words: "sinks" },
  britannic: { icon: "sinks", words: "sinks" },
  concordia: { icon: "wreck", words: "rolls over on the rocks" },
  poseidon: { icon: "capsize", words: "turns upside down and sinks" },
  triumph: { icon: "afloat", words: "drifts, then is towed home" },
  heritage: { icon: "wreck", words: "lies down on her side at the wharf" },
  normandie: { icon: "wreck", words: "rolls over at the pier" },
  arizona: { icon: "sinks", words: "settles on the harbour bottom" },
  endurance: { icon: "sinks", words: "sinks bow first when the ice lets go" },
  doria: {
    icon: "sinks",
    words: "leans over all night, then rolls over and sinks",
  },
  elizabeth: { icon: "wreck", words: "rolls onto her side in the harbour" },
  mary: { icon: "afloat", words: "rolls far over, then rights herself" },
  vasa: { icon: "sinks", words: "leans over in the gusts and sinks" },
  lexington: {
    icon: "sinks",
    words: "burns all afternoon, then sinks that evening",
  },
  felicity: {
    icon: "sinks",
    words: "burns for days, then leans over and sinks under tow",
  },
  tokio: {
    icon: "afloat",
    words: "rolls far over one way, then the other, and sails on",
  },
  winterhaven: { icon: "sinks", words: "fills up and sinks in minutes" },
  revenge: {
    icon: "sandbar",
    words: "crunches into the sandbar and settles in the shallows",
  },
  arabia: {
    icon: "snag",
    words: "hits a hidden tree and sinks in minutes",
  },
  icecream: {
    icon: "icecream",
    words: "melts in the hot sun and turns into soup",
  },
};

/** Spoken: "the Titanic's iceberg". */
export function wreckWords(wreck: WreckId): string {
  return WRECK_CARDS[wreck].says;
}

export default function WreckPicker({
  ship,
  wreck,
  onWreck,
  ram = false,
}: WreckPickerProps) {
  const shipName = getShip(ship).name;

  return (
    <div
      role="radiogroup"
      aria-label={`Choose what happens to the ${shipName}`}
      data-testid="shipwreck-wrecks"
      className="pointer-events-auto flex flex-col gap-3"
    >
      {GROUPS.map(({ group, wrecks }) => (
        <div key={group.id} role="group" aria-label={group.word}>
          <h3 className="flex items-center gap-1.5 pb-1.5 text-lg font-bold text-slate-50">
            <Icon name={group.icon} className="size-6" />
            {group.word}
          </h3>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7 short:grid-cols-6">
            {wrecks.map((id) => {
              const card = WRECK_CARDS[id];
              const on = id === wreck && !(ram && id === "olympic");
              const own = id === ship;
              const from = getShip(id).name;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={
                    own
                      ? `What happens: her real ${wreckOrStory(id)}, ${card.says}`
                      : `What happens: the ${from}'s ${wreckOrStory(id)}, ${card.says}`
                  }
                  data-testid={`shipwreck-wreck-${id}`}
                  onClick={() => onWreck(id)}
                  className={`relative flex min-h-24 w-full touch-manipulation flex-col items-center justify-center gap-0.5 overflow-hidden rounded-2xl border bg-gradient-to-b ${card.sky} shadow-lg shadow-black/40 active:scale-95 ${
                    on
                      ? "border-sky-200 ring-4 ring-sky-400/80"
                      : "border-white/15 hover:brightness-110"
                  } ${FOCUS}`}
                >
                  <Light kind={card.light} />
                  <span className="flex items-center text-white drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                    {Array.from({ length: card.count ?? 1 }, (_, k) => (
                      <Icon
                        key={k}
                        name={card.icon}
                        className={
                          (card.count ?? 1) > 1
                            ? "-mx-1 size-6 sm:size-7"
                            : "size-8 sm:size-10 short:size-8"
                        }
                      />
                    ))}
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-slate-950/50 px-2 text-xs font-bold leading-5 text-white">
                    {card.word}
                  </span>
                  <span className="rounded-full bg-slate-950/50 px-2 text-xs leading-5 text-slate-100">
                    {shortNameOf(getShip(id))}
                  </span>
                  {own && (
                    <span
                      role="img"
                      aria-label={`Her real ${wreckOrStory(id)}`}
                      data-testid={`shipwreck-wreck-real-${id}`}
                      className="absolute left-1 top-1 text-base leading-none text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]"
                    >
                      ★
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/** The disasters never change while the game runs. */
const GROUPS = wrecksByGroup();

/** The card's moon, sun or falling snow, small in its top-right corner. */
function Light({ kind }: { kind: WreckCard["light"] }) {
  if (kind === "snow")
    return (
      <span aria-hidden="true" className="absolute right-1.5 top-1 flex gap-1">
        <span className="size-1 rounded-full bg-white/90" />
        <span className="mt-1.5 size-1 rounded-full bg-white/80" />
        <span className="size-1 rounded-full bg-white/90" />
      </span>
    );
  return (
    <span
      aria-hidden="true"
      className={`absolute right-1.5 top-1.5 size-3 rounded-full ${
        kind === "sun"
          ? "bg-amber-200 shadow-[0_0_8px_rgba(253,230,138,0.9)]"
          : "bg-slate-100 shadow-[0_0_6px_rgba(241,245,249,0.7)]"
      }`}
    />
  );
}
