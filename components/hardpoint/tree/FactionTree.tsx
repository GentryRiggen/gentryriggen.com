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
import MechCard from "../battle/MechCard";
import LockIcon from "../deck/LockIcon";
import { NEON_VAR } from "../faction/factionStyle";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED } from "../menu/look";
import PictureCard from "../menu/PictureCard";
import { SECTION_TITLE } from "../menu/DeckPicker";
import ScreenHeader from "../menu/ScreenHeader";
import RankBadge from "../ranked/RankBadge";
import { wornPaint } from "../seasons/prestigeLooks";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "../styles";
import ArsenalBranch from "./ArsenalBranch";
import BuyDialog from "./BuyDialog";
import ClearanceBranch, { capsLine } from "./ClearanceBranch";
import { COLOUR_VARS, colourClass } from "./looks";
import ItemTile, { WearButton } from "./ItemTile";
import PaintArt from "./PaintArt";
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

interface ColourPreviewProps {
  item: ColourItem;
}

/** What a Colour looks like, before you wear it. */
function ColourPreview({ item }: ColourPreviewProps) {
  const unit = SHOWCASE[item.faction];
  if (item.kind === "banner") {
    return <VictoryBanner id={item.id} isPreview className="w-16" />;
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

/** A branch of the tree: its name, one line on it, then what it sells. */
function Branch({
  title,
  line,
  children,
}: {
  title: string;
  line?: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4 border-t border-[#262b33] pt-6">
      <div className="flex flex-col gap-1">
        <h2 className={SECTION_TITLE}>{title}</h2>
        {line && <p className={`text-sm ${MUTED}`}>{line}</p>}
      </div>
      {children}
    </section>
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
      className={`${NEON_VAR[faction]} flex h-full w-full justify-center overflow-y-auto ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-6 pb-6 sm:max-w-xl md:max-w-3xl lg:max-w-4xl">
        <ScreenHeader title="Faction tree" onBack={onBack}>
          <span
            data-testid="hp-tree-scrap"
            data-scrap={tree.scrap}
            aria-label={`${tree.scrap} ${def.short} Scrap`}
            className={`${HEADING} flex min-h-11 shrink-0 items-center gap-2 text-4xl text-[var(--hp-neon,#ffd400)] tabular-nums`}
          >
            <ScrapIcon className="size-6" />
            {tree.scrap}
          </span>
        </ScreenHeader>

        {career.unlocked.length > 1 && (
          <div
            role="tablist"
            aria-label="Faction"
            className="-mt-3 flex overflow-x-auto border-b border-[#262b33]"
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
                  className={`${NEON_VAR[f]} flex min-h-14 flex-1 shrink-0 touch-manipulation flex-col items-center justify-center gap-0.5 border-b-2 px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-inset ${
                    isOn
                      ? "border-[var(--hp-neon)]"
                      : "border-transparent opacity-60"
                  }`}
                >
                  <FactionName faction={f} />
                  <span className={`text-xs tabular-nums ${MUTED}`}>
                    {trees[f].scrap}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* An iPad sets the leader and your look side by side. */}
        <div className="flex flex-col gap-3 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          {/* The leader, your rank. */}
          <section
            data-testid="hp-tree-header"
            className="overflow-hidden rounded-[4px] border border-[#262b33]"
          >
            <PictureCard
              who={leader.id}
              shows="face"
              className="flex min-h-60 flex-col md:min-h-72"
            >
              <div className="flex max-w-[60%] flex-1 flex-col gap-1.5 p-4 md:p-5">
                <FactionName faction={faction} isFull />
                <blockquote
                  data-testid="hp-tree-line"
                  className={`${HEADING} text-2xl [text-shadow:0_0_10px_#000] md:text-3xl`}
                >
                  &ldquo;
                  {hasShop
                    ? TREE_LINES[faction].open
                    : TREE_LINES[faction].closed}
                  &rdquo;
                </blockquote>
                <p className={`text-sm ${MUTED}`}>{leader.name}</p>
                <div className="mt-auto flex items-center gap-3 pt-3">
                  <RankBadge rank={ladder.rank} className="size-12 shrink-0" />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span
                      data-testid="hp-tree-rank"
                      className={`${HEADING} truncate text-2xl`}
                    >
                      {rankName(ladder.rank)}
                    </span>
                    <span className="text-xs text-[#c3cad4]">
                      {ownedCount} of {colours.length} Colours
                    </span>
                  </span>
                </div>
              </div>
            </PictureCard>
          </section>

          {/* Your look on the stand: what your cards wear in battle. Its
              edge is the trim. */}
          <section
            aria-label="Your look"
            className={`relative min-h-56 overflow-hidden rounded-[4px] border-2 border-[var(--hp-trim,#262b33)] bg-black ${look ?? colourClass(tree.equipped)}`}
          >
            <span
              data-testid="hp-tree-showcase"
              data-paint={tree.equipped.paint ?? "standard"}
              data-trim={tree.equipped.trim ?? "standard"}
              className="absolute inset-0 block"
            >
              <PaintArt
                unit={SHOWCASE[faction]}
                paint={wornPaint(tree.equipped, look)}
                className="h-full w-full"
              />
            </span>
            {tree.equipped.banner && (
              <VictoryBanner
                id={tree.equipped.banner}
                isPreview
                className="absolute top-4 right-5 w-14"
              />
            )}
            <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,#000_40%,transparent)] px-4 pt-10 pb-3 text-xs leading-snug text-[#c3cad4]">
              Your {def.short} cards wear this in battle. Theirs never do.
            </p>
          </section>
        </div>

        {/* Workshop */}
        <section
          data-testid="hp-tree-workshop"
          data-owned={hasShop}
          className="flex items-center gap-4"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 className={SECTION_TITLE}>Workshop</h2>
            <span className={`text-sm leading-snug ${MUTED}`}>
              Build and edit your own {def.short} decks in your three deck
              slots.
            </span>
          </span>
          {hasShop ? (
            <span className="shrink-0 text-sm text-[var(--hp-neon,#ffd400)]">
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
        </section>

        <Branch title="Clearance" line="Your deck rank: more heavy cards">
          <ClearanceBranch
            faction={faction}
            career={career}
            trees={trees}
            onBuy={setPending}
          />
        </Branch>

        <Branch title="Arsenal" line={`Cards only ${def.short} can carry`}>
          <ArsenalBranch
            faction={faction}
            career={career}
            trees={trees}
            onBuy={setPending}
          />
        </Branch>

        <Branch title="Colours" line="Looks only, never power">
          {!hasShop && (
            <p className="flex items-center gap-1.5 text-sm">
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
                <ItemTile
                  key={item.id}
                  testId={`hp-colour-${item.id}`}
                  isOwned={isOwned}
                  isWorn={isWorn}
                  isDim={!hasShop}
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
                        cost={costOf(item.id)}
                        isBlocked={block !== null}
                        label={`Buy ${item.name} for ${item.cost} Scrap`}
                        onBuy={() => setPending(item.id)}
                        testId={`hp-buy-${item.id}`}
                      />
                    )
                  }
                >
                  <ColourPreview item={item} />
                </ItemTile>
              );
            })}
          </ul>
        </Branch>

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
              <span className="block aspect-[3/4] w-40">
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
