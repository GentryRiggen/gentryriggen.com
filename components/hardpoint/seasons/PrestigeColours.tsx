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
import MechCard from "../battle/MechCard";
import LockIcon from "../deck/LockIcon";
import { MUTED } from "../menu/look";
import { SECTION_TITLE } from "../menu/DeckPicker";
import BuyDialog from "../tree/BuyDialog";
import ItemTile, { WearButton } from "../tree/ItemTile";
import PaintArt from "../tree/PaintArt";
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

function Preview({ item }: { item: PrestigeItem }) {
  const unit = SHOWCASE[item.faction];
  if (item.kind === "trim") {
    return (
      <span
        className={`block h-[86%] w-auto aspect-[3/4] ${PRESTIGE_VARS[item.id]}`}
      >
        <MechCard unit={unit} size="hand" owner={null} />
      </span>
    );
  }
  return <PaintArt unit={unit} paint={item.id} className="h-full w-full" />;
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
  return (
    <section
      data-testid="hp-prestige"
      data-marks={held}
      className="flex flex-col gap-2 border-t border-[#262b33] pt-6"
    >
      <h2 className={SECTION_TITLE}>Prestige Colours</h2>
      <p className={`text-sm ${MUTED}`}>For marked commanders. Looks only</p>
      {held === 0 && (
        <p className="flex items-center gap-1.5 text-sm">
          <LockIcon className="size-4" />
          End a season at Warlord with {FACTIONS[faction].short} to earn its
          first mark.
        </p>
      )}
      <ul className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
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
            <ItemTile
              key={item.id}
              testId={`hp-prestige-${item.id}`}
              isOwned={isOwned}
              isWorn={isWorn}
              isDim={isMarkShort}
              kind={item.kind}
              name={item.name}
              blurb={item.blurb}
              badge={
                <PrestigeMark
                  marks={item.mark}
                  size="small"
                  className="absolute top-2 right-2"
                />
              }
              action={
                isOwned ? (
                  <WearButton
                    isWorn={isWorn}
                    testId={`hp-prestige-wear-${item.id}`}
                    onClick={() =>
                      onWear(faction, item.kind, isWorn ? null : item.id)
                    }
                  />
                ) : isMarkShort ? (
                  <span className="flex min-h-11 items-center gap-1.5 text-sm text-[#eef2f7]">
                    <LockIcon className="size-4" />
                    Needs mark {roman(item.mark)}
                  </span>
                ) : (
                  <Price
                    cost={item.cost}
                    isBlocked={block !== null}
                    label={`Buy ${item.name} for ${item.cost} Scrap`}
                    onBuy={() => setPending(item.id)}
                    testId={`hp-prestige-buy-${item.id}`}
                  />
                )
              }
            >
              <Preview item={item} />
            </ItemTile>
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
