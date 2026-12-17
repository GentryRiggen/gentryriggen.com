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
import MechCard from "../battle/MechCard";
import LockIcon from "../deck/LockIcon";
import { HEADING, MUTED } from "../menu/look";
import BuyDialog from "../tree/BuyDialog";
import ItemTile, { LOOKS_GRID, WearButton } from "../tree/ItemTile";
import PaintArt from "../tree/PaintArt";
import Price from "../tree/Price";
import PrestigeMark from "./PrestigeMark";
import { PRESTIGE_VARS } from "./prestigeLooks";

interface PrestigeColoursProps {
  faction: FactionId;
  career: Career;
  scrap: number;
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
 * The prestige row (0.21.0), under the looks: ones only a marked faction
 * may buy. Each needs a mark (I, then II), shown on the item; worn over the
 * plain look of the same kind.
 * Static: nothing pulses.
 */
export default function PrestigeColours({
  faction,
  career,
  scrap,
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
      className="flex flex-col gap-2 pt-1"
    >
      <h3 className={`${HEADING} text-xl`}>Prestige looks</h3>
      {held === 0 && (
        <p className={`flex items-start gap-1.5 text-sm leading-snug ${MUTED}`}>
          <LockIcon className="mt-0.5 size-4" />
          They need a mark: end a season at Warlord with{" "}
          {FACTIONS[faction].short} to earn one.
        </p>
      )}
      <ul className={`${LOOKS_GRID} pt-1`}>
        {items.map((item) => {
          const isOwned = locker.owned.includes(item.id);
          const isWorn = locker.worn[item.kind] === item.id;
          const block = prestigeBlock(
            career,
            scrap,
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
                  <span className="flex min-h-11 items-center gap-1.5 text-xs leading-tight text-[#eef2f7] sm:text-sm">
                    <LockIcon className="size-4" />
                    Needs mark {roman(item.mark)}
                  </span>
                ) : (
                  <Price
                    name={item.name}
                    cost={item.cost}
                    isAffordable={block === null}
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
          detail="You wear it at once. Looks only."
          scrap={scrap}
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
