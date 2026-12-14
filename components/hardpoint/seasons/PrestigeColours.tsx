"use client";

import { useState } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId, UnitId } from "@/lib/hardpoint/battle/types";
import type { Career } from "@/lib/hardpoint/ranked/career";
import {
  PRESTIGE,
  type Prestige,
  type PrestigeId,
  type PrestigeItem,
  type PrestigeKind,
  prestigeBlock,
  prestigeOf,
} from "@/lib/hardpoint/seasons/prestige";
import { type Marks, roman } from "@/lib/hardpoint/seasons/seasons";
import type { Trees } from "@/lib/hardpoint/tree/tree";
import MechArt from "../battle/MechArt";
import MechCard from "../battle/MechCard";
import LockIcon from "../deck/LockIcon";
import { factionCard, factionStyle } from "../faction/factionStyle";
import { SECTION_TITLE } from "../menu/DeckPicker";
import { DISPLAY } from "../styles";
import BuyDialog from "../tree/BuyDialog";
import Price from "../tree/Price";
import PrestigeMark from "./PrestigeMark";
import { PRESTIGE_VARS } from "./prestigeLooks";

interface PrestigeColoursProps {
  faction: FactionId;
  career: Career;
  trees: Trees;
  marks: Marks;
  prestige: Prestige;
  onBuy: (faction: FactionId, id: PrestigeId) => void;
  onWear: (
    faction: FactionId,
    kind: PrestigeKind,
    id: PrestigeId | null
  ) => void;
}

/** The mech each faction shows a prestige Colour on (as in the tree). */
const SHOWCASE: Readonly<Record<FactionId, UnitId>> = {
  brass: "bulwark",
  rattlers: "lancer",
  quiet: "shade",
  overwatch: "spotter",
};

const BAY =
  "relative overflow-hidden rounded-2xl border-2 bg-[#10161d]/90 shadow-[0_10px_30px_rgba(0,0,0,.45)]";

function Preview({ item }: { item: PrestigeItem }) {
  const unit = SHOWCASE[item.faction];
  if (item.kind === "trim") {
    return (
      <span className={`block h-24 w-16 ${PRESTIGE_VARS[item.id]}`}>
        <MechCard unit={unit} size="hand" owner={null} />
      </span>
    );
  }
  return (
    <span className={`block w-24 ${PRESTIGE_VARS[item.id]}`}>
      <MechArt unit={unit} className="block w-full" />
    </span>
  );
}

/**
 * The tree's prestige row (0.21.0): Colours only a marked faction may buy,
 * with the Scrap left once its tree is done. Each needs a mark (I, then
 * II), shown on the item; worn over the tree's Colour of the same kind.
 * Static: nothing pulses.
 */
export default function PrestigeColours({
  faction,
  career,
  trees,
  marks,
  prestige,
  onBuy,
  onWear,
}: PrestigeColoursProps) {
  const [pending, setPending] = useState<PrestigeId | null>(null);
  const items = prestigeOf(faction);
  const locker = prestige[faction];
  const held = marks[faction];
  const tone = factionStyle(faction);
  return (
    <section
      data-testid="hp-prestige"
      data-marks={held}
      className="flex flex-col gap-2"
    >
      <h2 className={`${SECTION_TITLE} flex items-baseline gap-2`}>
        Prestige Colours
        <span className="text-xs font-semibold tracking-normal normal-case text-[#e6edf0]/50">
          For marked commanders. Looks only
        </span>
      </h2>
      {held === 0 && (
        <p className="flex items-center gap-1.5 text-sm text-[#e6edf0]/60">
          <LockIcon className="size-4" />
          End a season at Warlord with {FACTIONS[faction].short} to earn its
          first mark.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
        {items.map((item) => {
          const isOwned = locker.owned.includes(item.id);
          const isWorn = locker.worn[item.kind] === item.id;
          const block = prestigeBlock(
            career,
            trees,
            marks,
            prestige,
            faction,
            item.id
          );
          const isMarkShort = held < item.mark;
          return (
            <li
              key={item.id}
              data-testid={`hp-prestige-${item.id}`}
              data-owned={isOwned}
              data-worn={isWorn}
              className={`${BAY} flex flex-col gap-2 p-2.5 ${
                isWorn ? `ring-2 ${tone.ring}` : ""
              } ${isMarkShort ? "border-[#334155] opacity-60" : "border-[#c9a24a]/60"}`}
            >
              <span
                className={`relative flex h-28 items-center justify-center overflow-hidden rounded-xl ${factionCard(faction).window}`}
              >
                <Preview item={item} />
                <span
                  className={`${DISPLAY} absolute top-1 left-1.5 text-[10px] font-bold tracking-[0.15em] uppercase text-[#e6edf0]/55`}
                >
                  {item.kind}
                </span>
                <PrestigeMark
                  marks={item.mark}
                  size="small"
                  className="absolute top-1 right-1"
                />
              </span>
              <span className="flex min-h-[3.25rem] flex-col">
                <span
                  className={`${DISPLAY} text-base leading-tight font-bold text-[#f6de92]`}
                >
                  {item.name}
                </span>
                <span className="text-xs leading-snug text-[#e6edf0]/65">
                  {item.blurb}
                </span>
              </span>
              {isOwned ? (
                <button
                  type="button"
                  data-testid={`hp-prestige-wear-${item.id}`}
                  aria-pressed={isWorn}
                  onClick={() =>
                    onWear(faction, item.kind, isWorn ? null : item.id)
                  }
                  className={`${DISPLAY} mt-auto min-h-11 touch-manipulation rounded-xl border-2 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                    isWorn
                      ? "border-[#86efac]/70 bg-[#0f2418] text-[#86efac] active:bg-[#163322]"
                      : "border-[#7dd3fc]/60 text-[#7dd3fc] active:bg-[#7dd3fc]/10"
                  }`}
                >
                  {isWorn ? "✓ Wearing" : "Wear"}
                </button>
              ) : isMarkShort ? (
                <span
                  className={`${DISPLAY} mt-auto flex min-h-11 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#475569] text-sm font-bold text-[#94a3b8]`}
                >
                  <LockIcon className="size-4" />
                  Needs mark {roman(item.mark)}
                </span>
              ) : (
                <span className="mt-auto flex">
                  <span className="flex-1">
                    <Price
                      cost={item.cost}
                      isBlocked={block !== null}
                      label={`Buy ${item.name} for ${item.cost} Scrap`}
                      onBuy={() => setPending(item.id)}
                      testId={`hp-prestige-buy-${item.id}`}
                    />
                  </span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {pending !== null && (
        <BuyDialog
          name={PRESTIGE[pending].name}
          cost={PRESTIGE[pending].cost}
          scrap={trees[faction].scrap}
          factionShort={FACTIONS[faction].short}
          onBuy={() => {
            onBuy(faction, pending);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </section>
  );
}
