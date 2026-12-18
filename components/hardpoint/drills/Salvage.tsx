"use client";

import { useState } from "react";
import { cardDef } from "@/lib/hardpoint/battle/cards";
import type { CardId, FactionId } from "@/lib/hardpoint/battle/types";
import {
  type CommanderId,
  commanderById,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import { stageArt } from "../art/art";
import Picture from "../art/Picture";
import CardFace from "../battle/CardFace";
import { FOCUS, HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface SalvageProps {
  /** Who you fought. */
  commander: CommanderId;
  /** "Lesson 2: The Wall". */
  title: string;
  /** Your Walker's colours, for the neutral cards. */
  faction: FactionId;
  cards: readonly CardId[];
  /** What you pulled out of it last time, if you are back for another. */
  bolted: CardId | null;
  /** Did you win the fight it comes from? */
  isWin: boolean;
  onPick: (card: CardId) => void;
  /** Later: the wreckage waits. */
  onBack: () => void;
}

/**
 * The wreckage (0.49.0): after a lesson's first fight, won or lost, three
 * cards and you keep one. Each shows its own rule, as it does everywhere
 * else, and nothing says which one to take.
 */
export default function Salvage({
  commander,
  title,
  faction,
  cards,
  bolted,
  isWin,
  onPick,
  onBack,
}: SalvageProps) {
  const [picked, setPicked] = useState<CardId | null>(null);
  const foe = surnameOf(commanderById(commander));
  return (
    <main
      data-testid="hp-salvage"
      data-faction={faction}
      className={`relative isolate flex h-full w-full justify-center overflow-hidden ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <Picture
        src={stageArt(commander, true)}
        width={1040}
        height={1120}
        isPriority
        className="absolute top-[-10%] right-[-30%] -z-10 h-[58%] w-auto max-w-none rotate-[24deg] opacity-45 hp-big:right-[-4%] hp-big:h-[70%]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_top,#000_55%,transparent)]"
      />
      <TopExit label="Main menu" testId="hp-salvage-back" onClick={onBack} />
      <div className="flex h-full w-full max-w-md flex-col gap-4 pt-12 hp-big:max-w-3xl hp-big:justify-center hp-big:gap-8 [@media(max-height:480px)]:max-w-none [@media(max-height:480px)]:gap-2 [@media(max-height:480px)]:pt-10">
        <header className="flex shrink-0 flex-col gap-1.5">
          <p className={`text-sm hp-big:text-lg ${MUTED}`}>{title}</p>
          <h1
            className={`${HEADING} hp-land text-6xl hp-big:text-8xl [@media(max-height:480px)]:text-4xl`}
          >
            Salvage
          </h1>
          <p className="max-w-sm text-base leading-snug text-[#c3cad4] hp-big:max-w-lg hp-big:text-xl">
            {isWin
              ? `Three cards in ${foe}'s wreckage are still in one piece.`
              : bolted
                ? "You went back to the wreckage."
                : "You crawled out of there with three cards."}{" "}
            Two copies of one go in your deck.
          </p>
        </header>
        <div
          role="radiogroup"
          aria-label="Salvaged cards"
          className="-mx-1 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto p-1 hp-big:grid hp-big:flex-none hp-big:grid-cols-3 hp-big:gap-5 [@media(max-height:480px)]:grid [@media(max-height:480px)]:grid-cols-3"
        >
          {cards.map((id) => {
            const def = cardDef(id);
            const isPicked = id === picked;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isPicked}
                aria-label={`${def.name}. ${def.rule}`}
                data-testid={`hp-salvage-${id}`}
                onClick={() => setPicked(id)}
                className={`${FOCUS} flex w-full shrink-0 touch-manipulation items-center gap-4 rounded-[6px] border bg-[#0a1017]/75 backdrop-blur-sm p-2.5 text-left transition-[border-color,opacity] hp-big:h-full hp-big:flex-col hp-big:items-stretch hp-big:p-4 ${
                  isPicked
                    ? "border-[var(--hp-neon,#f2c14e)]"
                    : "border-white/15"
                } ${picked && !isPicked ? "opacity-60" : ""}`}
              >
                <span className="relative block aspect-[3/4] w-[5.75rem] shrink-0 hp-big:w-full [@media(max-height:480px)]:w-16">
                  <span className="contents hp-big:hidden">
                    <CardFace unit={id} size="hand" owner={null} />
                  </span>
                  <span className="absolute inset-0 hidden hp-big:block">
                    <CardFace unit={id} size="large" owner={null} />
                  </span>
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span
                    className={`${HEADING} text-2xl hp-big:text-3xl [@media(max-height:480px)]:text-lg`}
                  >
                    {def.name}
                  </span>
                  <span
                    className={`text-sm leading-snug hp-big:text-base [@media(max-height:480px)]:text-xs ${MUTED}`}
                  >
                    {def.rule}
                  </span>
                  {id === bolted && (
                    <span
                      data-testid="hp-salvage-bolted"
                      className="text-sm text-[var(--hp-neon,#f2c14e)] hp-big:text-base"
                    >
                      In your deck now
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          data-testid="hp-salvage-take"
          disabled={!picked}
          onClick={() => picked && onPick(picked)}
          className={`${AMBER_BUTTON} ${DISPLAY} min-h-14 w-full shrink-0 text-[1.75rem] font-semibold disabled:opacity-40 hp-big:mx-auto hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl [@media(max-height:480px)]:min-h-12`}
        >
          {picked
            ? picked === bolted
              ? `Keep the ${cardDef(picked).name}`
              : `Bolt on the ${cardDef(picked).name}`
            : "Pick one"}
        </button>
      </div>
    </main>
  );
}
