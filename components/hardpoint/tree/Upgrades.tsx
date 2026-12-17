"use client";

import { type ReactNode, useState } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId, UnitId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import type { Career } from "@/lib/hardpoint/ranked/career";
import {
  COLOURS,
  type ColourItem,
  type ColourKind,
  coloursOf,
  isArsenalId,
} from "@/lib/hardpoint/tree/catalog";
import { upgradeLine } from "@/lib/hardpoint/tree/leaderLines";
import { SCRAP_RULES } from "@/lib/hardpoint/tree/scrap";
import { type OwnedId, type Trees, costOf } from "@/lib/hardpoint/tree/tree";
import MechCard from "../battle/MechCard";
import Portrait, { PORTRAIT_FILL } from "../commander/Portrait";
import { NEON_VAR } from "../faction/factionStyle";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
import { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import BuyDialog from "./BuyDialog";
import BuySpecial from "./BuySpecial";
import ItemTile, { LOOKS_GRID, WearButton } from "./ItemTile";
import { COLOUR_VARS } from "./looks";
import PaintArt from "./PaintArt";
import Price from "./Price";
import ScrapIcon from "./ScrapIcon";
import SpecialCards from "./SpecialCards";
import TreeLine from "./TreeLine";
import VictoryBanner from "./VictoryBanner";

interface UpgradesProps {
  faction: FactionId;
  career: Career;
  scrap: number;
  trees: Trees;
  onPickFaction: (faction: FactionId) => void;
  onBuy: (faction: FactionId, id: OwnedId) => void;
  onEquip: (
    faction: FactionId,
    kind: ColourKind,
    id: ColourItem["id"] | null
  ) => void;
  /** Opens your decks; left out until they open. */
  onDecks?: () => void;
  onBack: () => void;
  /** The prestige row (0.21.0), under the looks. */
  prestigeRow?: ReactNode;
}

/** The mech each faction shows its paint on. */
const SHOWCASE: Readonly<Record<FactionId, UnitId>> = {
  brass: "bulwark",
  rattlers: "lancer",
  quiet: "shade",
  overwatch: "spotter",
};

interface LookPreviewProps {
  item: ColourItem;
}

/** A look, before you wear it. */
function LookPreview({ item }: LookPreviewProps) {
  const unit = SHOWCASE[item.faction];
  if (item.kind === "banner") {
    return <VictoryBanner id={item.id} isPreview className="w-12 sm:w-16" />;
  }
  if (item.kind === "trim") {
    return (
      <span
        className={`block aspect-[3/4] h-[86%] w-auto ${COLOUR_VARS[item.id] ?? ""}`}
      >
        <MechCard unit={unit} size="hand" owner={null} />
      </span>
    );
  }
  return <PaintArt unit={unit} paint={item.id} className="h-full w-full" />;
}

/**
 * Upgrades (0.60.0; the faction tree from 0.17.0): what Scrap is for, on
 * one short page. Your Scrap and how you earn it, the faction's two special
 * cards, then its looks. What you can buy is a button, what you can't says
 * how far off it is, and nothing pulses.
 */
export default function Upgrades({
  faction,
  career,
  scrap,
  trees,
  onPickFaction,
  onBuy,
  onEquip,
  onDecks,
  onBack,
  prestigeRow,
}: UpgradesProps) {
  const [pending, setPending] = useState<OwnedId | null>(null);
  const tree = trees[faction];
  const leader = leaderOf(faction);
  const confirm = () => {
    if (pending) onBuy(faction, pending);
    setPending(null);
  };
  const cancel = () => setPending(null);

  return (
    <main
      data-testid="hp-tree"
      data-faction={faction}
      className={`${NEON_VAR[faction]} flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-5 pb-6 sm:max-w-xl md:max-w-3xl md:gap-7 lg:max-w-4xl">
        <div className="flex flex-col gap-1">
          <ScreenHeader title="Upgrades" onBack={onBack}>
            <span
              data-testid="hp-tree-scrap"
              data-scrap={scrap}
              className={`${HEADING} flex min-h-11 shrink-0 items-center gap-2 text-4xl text-[var(--hp-neon,#e4ff1a)] tabular-nums`}
            >
              <ScrapIcon className="size-6" />
              {scrap}
              <span className="text-lg font-semibold text-[#eef2f7]">
                Scrap
              </span>
            </span>
          </ScreenHeader>
          <p
            data-testid="hp-tree-earn"
            className={`text-sm leading-snug md:text-base ${MUTED}`}
          >
            Ranked battles pay Scrap: {SCRAP_RULES.win} for a win,{" "}
            {SCRAP_RULES.loss} for a loss.
          </p>
        </div>

        {career.unlocked.length > 1 && (
          <div
            role="tablist"
            aria-label="Faction"
            className="-mt-2 flex overflow-x-auto border-b border-[#262b33]"
          >
            {career.unlocked.map((f) => {
              const isOn = f === faction;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={isOn}
                  data-testid={`hp-tree-tab-${f}`}
                  onClick={() => onPickFaction(f)}
                  className={`${NEON_VAR[f]} flex min-h-12 flex-1 shrink-0 touch-manipulation items-center justify-center border-b-2 px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset ${
                    isOn
                      ? "border-[var(--hp-neon)]"
                      : "border-transparent opacity-60"
                  }`}
                >
                  <FactionName faction={f} />
                </button>
              );
            })}
          </div>
        )}

        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h2 className={SECTION_TITLE}>Special cards</h2>
            <p className={`text-sm ${MUTED}`}>
              Only {FACTIONS[faction].short} decks can carry them. Buy one once
              and it&apos;s yours for good.
            </p>
          </div>
          <SpecialCards
            faction={faction}
            scrap={scrap}
            trees={trees}
            onBuy={setPending}
            onDecks={onDecks}
          />
        </section>

        <section className="flex flex-col gap-4 border-t border-[#262b33] pt-5">
          <div className="flex flex-col gap-1">
            <h2 className={SECTION_TITLE}>Looks</h2>
            <p className={`text-sm ${MUTED}`}>
              Looks only. They don&apos;t change a battle.
            </p>
          </div>
          <ul className={LOOKS_GRID}>
            {coloursOf(faction).map((item) => {
              const isOwned = tree.owned.includes(item.id);
              const isWorn = tree.equipped[item.kind] === item.id;
              return (
                <ItemTile
                  key={item.id}
                  testId={`hp-colour-${item.id}`}
                  isOwned={isOwned}
                  isWorn={isWorn}
                  isDim={false}
                  kind={item.kind}
                  name={item.name}
                  blurb={item.blurb}
                  action={
                    isOwned ? (
                      <WearButton
                        isWorn={isWorn}
                        testId={`hp-wear-${item.id}`}
                        onClick={() =>
                          onEquip(faction, item.kind, isWorn ? null : item.id)
                        }
                      />
                    ) : (
                      <Price
                        name={item.name}
                        cost={item.cost}
                        isAffordable={scrap >= item.cost}
                        onBuy={() => setPending(item.id)}
                        testId={`hp-buy-${item.id}`}
                      />
                    )
                  }
                >
                  <LookPreview item={item} />
                </ItemTile>
              );
            })}
          </ul>
          {prestigeRow}
        </section>

        {/* The leader, in a band. */}
        <section
          data-testid="hp-tree-leader"
          className="flex items-center gap-3 border-t border-[#262b33] pt-4"
        >
          <span className="relative h-16 w-[3.2rem] shrink-0 overflow-hidden rounded-[4px] border border-[#262b33]">
            <Portrait id={leader.id} className={PORTRAIT_FILL} />
          </span>
          <span className="flex min-w-0 flex-col gap-1">
            <TreeLine
              key={faction}
              who={leader.id}
              line={upgradeLine(faction, tree.owned.length > 0)}
            />
            <span className={`text-xs ${MUTED}`}>{leader.name}</span>
          </span>
        </section>
      </div>

      {pending !== null &&
        (isArsenalId(pending) ? (
          <BuySpecial
            card={pending}
            scrap={scrap}
            onBuy={confirm}
            onCancel={cancel}
          />
        ) : (
          <BuyDialog
            name={COLOURS[pending].name}
            detail="You wear it at once. Looks only."
            cost={costOf(pending)}
            scrap={scrap}
            onBuy={confirm}
            onCancel={cancel}
          />
        ))}
    </main>
  );
}
