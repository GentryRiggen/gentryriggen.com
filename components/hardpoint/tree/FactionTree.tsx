"use client";

import { type ReactNode, useState } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId, UnitId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { type Career, hasWorkshop } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import { cardDef } from "@/lib/hardpoint/battle/cards";
import {
  COLOURS,
  type ColourItem,
  type ColourKind,
  WORKSHOP_COST,
  clearanceLevel,
  coloursOf,
  isArsenalId,
  isClearanceId,
} from "@/lib/hardpoint/tree/catalog";
import { TREE_LINES } from "@/lib/hardpoint/tree/leaderLines";
import {
  type TreeItemId,
  type Trees,
  buyBlock,
  costOf,
} from "@/lib/hardpoint/tree/tree";
import CardFace from "../battle/CardFace";
import MechArt from "../battle/MechArt";
import MechCard from "../battle/MechCard";
import Portrait, { PORTRAIT_FILL, PORTRAIT_TILE } from "../commander/Portrait";
import LockIcon from "../deck/LockIcon";
import FactionEmblem from "../faction/FactionEmblem";
import { factionCard, factionStyle } from "../faction/factionStyle";
import { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import RankBadge from "../ranked/RankBadge";
import { DISPLAY, SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import ArsenalBranch from "./ArsenalBranch";
import BuyDialog from "./BuyDialog";
import ClearanceBranch, { capsLine } from "./ClearanceBranch";
import { COLOUR_VARS, colourClass } from "./looks";
import Price from "./Price";
import ScrapIcon from "./ScrapIcon";
import VictoryBanner from "./VictoryBanner";

interface FactionTreeProps {
  faction: FactionId;
  career: Career;
  trees: Trees;
  onPickFaction: (faction: FactionId) => void;
  onBuy: (faction: FactionId, id: TreeItemId) => void;
  onEquip: (
    faction: FactionId,
    kind: ColourKind,
    id: ColourItem["id"] | null
  ) => void;
  onBack: () => void;
  /** The prestige Colours row (0.21.0), under the Colours. */
  prestigeRow?: ReactNode;
  /** What your cards wear, prestige included (0.21.0); the tree's by default. */
  look?: string;
}

/** The mech each faction shows its paint on. */
const SHOWCASE: Readonly<Record<FactionId, UnitId>> = {
  brass: "bulwark",
  rattlers: "lancer",
  quiet: "shade",
  overwatch: "spotter",
};

/** Each faction's garage: its colour washed over steel plate. */
const GARAGE: Readonly<Record<FactionId, string>> = {
  brass: "bg-black",
  rattlers: "bg-black",
  quiet: "bg-black",
  overwatch: "bg-black",
};

/** Diamond tread plate, faint, over the garage. */
const TREAD =
  "bg-[repeating-linear-gradient(45deg,transparent_0_10px,rgba(255,255,255,.025)_10px_11px),repeating-linear-gradient(-45deg,transparent_0_10px,rgba(255,255,255,.025)_10px_11px)]";

const BAY =
  "relative overflow-hidden rounded-[4px] border border-[#262b33] bg-[#08090c]/90 shadow-[0_10px_30px_rgba(0,0,0,.45)]";

interface ColourPreviewProps {
  item: ColourItem;
}

/** What a Colour looks like, before you wear it. */
function ColourPreview({ item }: ColourPreviewProps) {
  const unit = SHOWCASE[item.faction];
  if (item.kind === "banner") {
    return <VictoryBanner id={item.id} isPreview className="w-16 pt-1" />;
  }
  if (item.kind === "trim") {
    return (
      <span className={`block h-24 w-16 ${COLOUR_VARS[item.id] ?? ""}`}>
        <MechCard unit={unit} size="hand" owner={null} />
      </span>
    );
  }
  return (
    <span className={`block w-24 ${COLOUR_VARS[item.id] ?? ""}`}>
      <MechArt unit={unit} className="block w-full" />
    </span>
  );
}

/**
 * A faction's tree (0.17.0): the leader and your Scrap up top, your look
 * on the stand, then the branches. The Workshop first (it opens deck
 * editing), then Clearance (0.19.0), then the Arsenal's two unique cards
 * (0.22.0), then Colours to buy and wear. Prices are static: what you can
 * afford looks normal, what you can't is dimmed, and nothing pulses.
 */
export default function FactionTree({
  faction,
  career,
  trees,
  onPickFaction,
  onBuy,
  onEquip,
  onBack,
  prestigeRow,
  look,
}: FactionTreeProps) {
  const [pending, setPending] = useState<TreeItemId | null>(null);
  const tree = trees[faction];
  const def = FACTIONS[faction];
  const tone = factionStyle(faction);
  const leader = leaderOf(faction);
  const ladder = career.ladders[faction];
  const hasShop = hasWorkshop(career, faction);
  const colours = coloursOf(faction);
  const ownedCount = colours.filter((c) => tree.owned.includes(c.id)).length;
  const workshopBlock = buyBlock(career, trees, faction, "workshop");
  const pendingName =
    pending === null
      ? ""
      : pending === "workshop"
        ? "the Workshop"
        : isClearanceId(pending)
          ? `Clearance ${clearanceLevel(pending)}`
          : isArsenalId(pending)
            ? cardDef(pending).name
            : COLOURS[pending].name;
  const pendingDetail =
    pending === null
      ? undefined
      : isClearanceId(pending)
        ? `Your ${def.short} decks may then carry up to ${capsLine(clearanceLevel(pending))}.`
        : isArsenalId(pending)
          ? `It joins the ${def.short} pool for good: up to 2 in any ${def.short} deck.`
          : undefined;

  return (
    <main
      data-testid="hp-tree"
      data-faction={faction}
      className={`flex h-full w-full justify-center overflow-y-auto ${GARAGE[faction]} ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 ${TREAD}`}
      />
      <div className="relative flex h-fit w-full max-w-md flex-col gap-4 pb-4 sm:max-w-xl md:max-w-3xl md:gap-5 lg:max-w-4xl">
        <ScreenHeader title="Faction tree" onBack={onBack}>
          <span
            data-testid="hp-tree-scrap"
            data-scrap={tree.scrap}
            aria-label={`${tree.scrap} ${def.short} Scrap`}
            className={`${DISPLAY} flex min-h-11 shrink-0 items-center gap-1.5 rounded-[4px] border border-[#c99a3e]/60 bg-[#08090c]/90 px-2.5 text-xl font-black text-[#ffd400] tabular-nums`}
          >
            <ScrapIcon className="size-6" />
            {tree.scrap}
          </span>
        </ScreenHeader>

        {career.unlocked.length > 1 && (
          <div
            role="tablist"
            aria-label="Faction"
            className="-mt-1 flex gap-2 overflow-x-auto"
          >
            {career.unlocked.map((f) => {
              const isOn = f === faction;
              const t = factionStyle(f);
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={isOn}
                  data-testid={`hp-tree-tab-${f}`}
                  onClick={() => onPickFaction(f)}
                  className={`${DISPLAY} flex min-h-11 shrink-0 touch-manipulation items-center gap-1.5 rounded-[4px] border px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2] ${
                    isOn
                      ? `${t.chip} ring-2 ${t.ring}`
                      : "border-[#262b33] bg-[#08090c]/80 text-[#eef2f7]/70"
                  }`}
                >
                  <FactionEmblem faction={f} className="size-4" />
                  {FACTIONS[f].short}
                  <span className="text-xs text-[#ffd400]/90 tabular-nums">
                    {trees[f].scrap}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* An iPad sets the leader and your look side by side. */}
        <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-5">
          {/* The leader, your rank, your Scrap. */}
          <section
            data-testid="hp-tree-header"
            className={`relative overflow-hidden rounded-[4px] border shadow-[0_14px_40px_rgba(0,0,0,.55)] ${tone.border}`}
          >
            <div className={`absolute inset-0 ${tone.header}`} />
            <span
              aria-hidden="true"
              className="absolute right-0 bottom-0 left-0 h-2 bg-[repeating-linear-gradient(135deg,#f59e0b_0_8px,#1a2028_8px_16px)] opacity-70"
            />
            <div className="relative flex items-stretch gap-3 p-3 pb-5">
              <span
                className={`relative h-32 w-24 shrink-0 overflow-hidden rounded-[4px] ring-2 md:h-40 md:w-32 ${tone.ring} ${PORTRAIT_TILE[leader.id]}`}
              >
                <Portrait id={leader.id} className={PORTRAIT_FILL} />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p
                  className={`${DISPLAY} flex items-center gap-1.5 text-sm font-bold ${tone.text}`}
                >
                  <FactionEmblem faction={faction} className="size-4" />
                  {def.name}
                </p>
                <figure className="relative rounded-[4px] border border-white/10 bg-[#000000]/70 px-2.5 py-1.5">
                  <blockquote
                    data-testid="hp-tree-line"
                    className={`${DISPLAY} text-sm leading-snug font-semibold text-[#eef2f7]`}
                  >
                    &ldquo;
                    {hasShop
                      ? TREE_LINES[faction].open
                      : TREE_LINES[faction].closed}
                    &rdquo;
                  </blockquote>
                  <figcaption className="mt-0.5 text-[11px] text-[#eef2f7]/55">
                    {leader.name}
                  </figcaption>
                </figure>
                <div className="mt-auto flex items-center gap-2">
                  <RankBadge rank={ladder.rank} className="size-10 shrink-0" />
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span
                      data-testid="hp-tree-rank"
                      className={`${DISPLAY} truncate text-lg font-black text-[#ffd400]`}
                    >
                      {rankName(ladder.rank)}
                    </span>
                    <span className="text-xs text-[#eef2f7]/60">
                      {ownedCount} of {colours.length} Colours
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Your look on the stand: what your cards wear in battle. */}
          <section
            aria-label="Your look"
            className={`${BAY} flex items-end justify-center gap-4 px-3 pt-4 pb-3`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-full bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,236,190,.16),transparent_65%)]"
            />
            <span
              data-testid="hp-tree-showcase"
              data-paint={tree.equipped.paint ?? "standard"}
              data-trim={tree.equipped.trim ?? "standard"}
              className={`relative block h-40 w-28 md:h-48 md:w-36 ${look ?? colourClass(tree.equipped)}`}
            >
              <MechCard unit={SHOWCASE[faction]} size="large" owner={null} />
            </span>
            {tree.equipped.banner && (
              <VictoryBanner
                id={tree.equipped.banner}
                isPreview
                className="relative w-20 self-start"
              />
            )}
            <p className="relative max-w-[9rem] self-center text-xs leading-snug text-[#eef2f7]/60">
              Your {def.short} cards wear this in battle. Theirs never do.
            </p>
          </section>
        </div>

        {/* Workshop */}
        <section className="flex flex-col gap-2">
          <h2 className={SECTION_TITLE}>Workshop</h2>
          <div
            data-testid="hp-tree-workshop"
            data-owned={hasShop}
            className={`${BAY} flex items-center gap-3 p-3`}
          >
            <span
              className={`flex size-12 shrink-0 items-center justify-center rounded-[4px] border ${tone.chip}`}
            >
              <WrenchIcon />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span
                className={`${DISPLAY} text-lg leading-tight font-bold text-[#eef2f7]`}
              >
                Workshop
              </span>
              <span className="text-sm leading-snug text-[#eef2f7]/70">
                Build and edit your own {def.short} decks in your three deck
                slots.
              </span>
            </span>
            {hasShop ? (
              <span
                className={`${DISPLAY} shrink-0 text-sm font-bold text-[#1dffb0]`}
              >
                ✓ Built
              </span>
            ) : (
              <Price
                cost={WORKSHOP_COST}
                isBlocked={workshopBlock !== null}
                label={`Buy the Workshop for ${WORKSHOP_COST} Scrap`}
                onBuy={() => setPending("workshop")}
                testId="hp-tree-buy-workshop"
              />
            )}
          </div>
        </section>

        {/* Clearance */}
        <section className="flex flex-col gap-2">
          <h2 className={`${SECTION_TITLE} flex items-baseline gap-2`}>
            Clearance
            <span className="text-xs font-semibold tracking-normal normal-case text-[#eef2f7]/50">
              Your deck rank: more heavy cards
            </span>
          </h2>
          <ClearanceBranch
            faction={faction}
            career={career}
            trees={trees}
            onBuy={setPending}
          />
        </section>

        {/* Arsenal */}
        <section className="flex flex-col gap-2">
          <h2 className={`${SECTION_TITLE} flex items-baseline gap-2`}>
            Arsenal
            <span className="text-xs font-semibold tracking-normal normal-case text-[#eef2f7]/50">
              Cards only {def.short} can carry
            </span>
          </h2>
          <ArsenalBranch
            faction={faction}
            career={career}
            trees={trees}
            onBuy={setPending}
          />
        </section>

        {/* Colours */}
        <section className="flex flex-col gap-2">
          <h2 className={`${SECTION_TITLE} flex items-baseline gap-2`}>
            Colours
            <span className="text-xs font-semibold tracking-normal normal-case text-[#eef2f7]/50">
              Looks only, never power
            </span>
          </h2>
          {!hasShop && (
            <p className="flex items-center gap-1.5 text-sm text-[#eef2f7]/60">
              <LockIcon className="size-4" />
              The Workshop comes first.
            </p>
          )}
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
            {colours.map((item) => {
              const isOwned = tree.owned.includes(item.id);
              const isWorn = tree.equipped[item.kind] === item.id;
              const block = buyBlock(career, trees, faction, item.id);
              return (
                <li
                  key={item.id}
                  data-testid={`hp-colour-${item.id}`}
                  data-owned={isOwned}
                  data-worn={isWorn}
                  className={`${BAY} flex flex-col gap-2 p-2.5 ${
                    isWorn ? `ring-2 ${tone.ring}` : ""
                  } ${!hasShop ? "opacity-55" : ""}`}
                >
                  <span
                    className={`relative flex h-28 items-center justify-center overflow-hidden rounded-[4px] ${factionCard(faction).window}`}
                  >
                    <ColourPreview item={item} />
                    <span
                      className={`${DISPLAY} absolute top-1 left-1.5 text-[10px] font-bold text-[#eef2f7]/55`}
                    >
                      {item.kind}
                    </span>
                  </span>
                  <span className="flex min-h-[3.25rem] flex-col">
                    <span
                      className={`${DISPLAY} text-base leading-tight font-bold text-[#eef2f7]`}
                    >
                      {item.name}
                    </span>
                    <span className="text-xs leading-snug text-[#eef2f7]/65">
                      {item.blurb}
                    </span>
                  </span>
                  {isOwned ? (
                    <button
                      type="button"
                      data-testid={`hp-wear-${item.id}`}
                      aria-pressed={isWorn}
                      onClick={() =>
                        onEquip(faction, item.kind, isWorn ? null : item.id)
                      }
                      className={`${DISPLAY} mt-auto min-h-11 touch-manipulation rounded-[4px] border text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#dfe6f2] ${
                        isWorn
                          ? "border-[#1dffb0]/70 bg-[#0f2418] text-[#1dffb0] active:bg-[#163322]"
                          : "border-[#dfe6f2]/60 text-[#dfe6f2] active:bg-[#dfe6f2]/10"
                      }`}
                    >
                      {isWorn ? "✓ Wearing" : "Wear"}
                    </button>
                  ) : (
                    <span className="mt-auto flex">
                      <span className="flex-1">
                        <Price
                          cost={costOf(item.id)}
                          isBlocked={block !== null}
                          label={`Buy ${item.name} for ${item.cost} Scrap`}
                          onBuy={() => setPending(item.id)}
                          testId={`hp-buy-${item.id}`}
                        />
                      </span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        {prestigeRow}
      </div>

      {pending !== null && (
        <BuyDialog
          name={pendingName}
          detail={pendingDetail}
          cost={costOf(pending)}
          scrap={tree.scrap}
          factionShort={def.short}
          preview={
            isArsenalId(pending) ? (
              <span className="mx-auto block aspect-[3/4] w-32">
                <CardFace unit={pending} size="large" owner={null} />
              </span>
            ) : undefined
          }
          onBuy={() => {
            onBuy(faction, pending);
            setPending(null);
          }}
          onCancel={() => setPending(null)}
        />
      )}
    </main>
  );
}

/** A spanner over a bolt: the Workshop. */
function WrenchIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7">
      <path
        d="M14.5 3.5a5 5 0 0 0-4.8 6.4L3.6 16a2 2 0 1 0 2.8 2.8l6.1-6.1a5 5 0 0 0 6.4-4.8l-2.6 2.6-2.8-.4-.4-2.8z"
        fill="currentColor"
      />
    </svg>
  );
}
