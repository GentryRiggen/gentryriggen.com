"use client";

import { type ReactNode, useState } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId, UnitId } from "@/lib/hardpoint/battle/types";
import { leaderOf } from "@/lib/hardpoint/commander/commanders";
import { type Career, hasWorkshop } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  COLOURS,
  type ColourItem,
  type ColourKind,
  WORKSHOP_COST,
  clearanceLevel,
  coloursOf,
  isClearanceId,
} from "@/lib/hardpoint/tree/catalog";
import { TREE_LINES } from "@/lib/hardpoint/tree/leaderLines";
import {
  type TreeItemId,
  type Trees,
  buyBlock,
  costOf,
} from "@/lib/hardpoint/tree/tree";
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
  brass:
    "bg-[radial-gradient(ellipse_at_50%_0%,rgba(201,162,74,.22),transparent_60%),linear-gradient(to_bottom,#2a0f14,#0b0f14_70%)]",
  rattlers:
    "bg-[radial-gradient(ellipse_at_50%_0%,rgba(234,88,12,.24),transparent_60%),linear-gradient(to_bottom,#1c0d06,#0b0f14_70%)]",
  quiet:
    "bg-[radial-gradient(ellipse_at_50%_0%,rgba(45,212,191,.14),transparent_60%),linear-gradient(to_bottom,#0a1214,#0b0f14_70%)]",
  overwatch:
    "bg-[radial-gradient(ellipse_at_50%_0%,rgba(96,165,250,.22),transparent_60%),linear-gradient(to_bottom,#0f1a2b,#0b0f14_70%)]",
};

/** Diamond tread plate, faint, over the garage. */
const TREAD =
  "bg-[repeating-linear-gradient(45deg,transparent_0_10px,rgba(255,255,255,.025)_10px_11px),repeating-linear-gradient(-45deg,transparent_0_10px,rgba(255,255,255,.025)_10px_11px)]";

const BAY =
  "relative overflow-hidden rounded-2xl border-2 border-[#334155] bg-[#10161d]/90 shadow-[0_10px_30px_rgba(0,0,0,.45)]";

/** Unique cards each faction's Arsenal will hold (0.19). */
const ARSENAL_CARDS: Readonly<Record<FactionId, string>> = {
  brass: "Cathedral and Hold the Line",
  rattlers: "Wrecker and All-In",
  quiet: "Wraith and Blackout",
  overwatch: "Hunter-Killer and Orbital Lance",
};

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
 * editing), then Clearance (0.19.0), then Colours to buy and wear, then
 * the Arsenal, still to come. Prices are static: what you can afford looks normal,
 * what you can't is dimmed, and nothing pulses.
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
          : COLOURS[pending].name;
  const pendingDetail =
    pending !== null && isClearanceId(pending)
      ? `Your ${def.short} decks may then carry up to ${capsLine(clearanceLevel(pending))}.`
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
      <div className="relative flex h-fit w-full max-w-md flex-col gap-4 pb-4 sm:max-w-xl">
        <ScreenHeader title="Faction tree" onBack={onBack}>
          <span
            data-testid="hp-tree-scrap"
            data-scrap={tree.scrap}
            aria-label={`${tree.scrap} ${def.short} Scrap`}
            className={`${DISPLAY} flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-[#c99a3e]/60 bg-[#1a1408]/90 px-2.5 text-xl font-black text-[#f2cf7a] tabular-nums`}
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
                  className={`${DISPLAY} flex min-h-11 shrink-0 touch-manipulation items-center gap-1.5 rounded-xl border-2 px-3 text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                    isOn
                      ? `${t.chip} ring-2 ${t.ring}`
                      : "border-[#334155] bg-[#1a232d]/80 text-[#e6edf0]/70"
                  }`}
                >
                  <FactionEmblem faction={f} className="size-4" />
                  {FACTIONS[f].short}
                  <span className="text-xs text-[#f2cf7a]/90 tabular-nums">
                    {trees[f].scrap}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* The leader, your rank, your Scrap. */}
        <section
          data-testid="hp-tree-header"
          className={`relative overflow-hidden rounded-2xl border-2 shadow-[0_14px_40px_rgba(0,0,0,.55)] ${tone.border}`}
        >
          <div className={`absolute inset-0 ${tone.header}`} />
          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 left-0 h-2 bg-[repeating-linear-gradient(135deg,#f59e0b_0_8px,#1a2028_8px_16px)] opacity-70"
          />
          <div className="relative flex items-stretch gap-3 p-3 pb-5">
            <span
              className={`relative h-32 w-24 shrink-0 overflow-hidden rounded-xl ring-2 ${tone.ring} ${PORTRAIT_TILE[leader.id]}`}
            >
              <Portrait id={leader.id} className={PORTRAIT_FILL} />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <p
                className={`${DISPLAY} flex items-center gap-1.5 text-sm font-bold tracking-wide uppercase ${tone.text}`}
              >
                <FactionEmblem faction={faction} className="size-4" />
                {def.name}
              </p>
              <figure className="relative rounded-xl border border-white/10 bg-[#0b0f14]/70 px-2.5 py-1.5">
                <blockquote
                  data-testid="hp-tree-line"
                  className={`${DISPLAY} text-sm leading-snug font-semibold text-[#e6edf0]`}
                >
                  &ldquo;
                  {hasShop
                    ? TREE_LINES[faction].open
                    : TREE_LINES[faction].closed}
                  &rdquo;
                </blockquote>
                <figcaption className="mt-0.5 text-[11px] text-[#e6edf0]/55">
                  {leader.name}
                </figcaption>
              </figure>
              <div className="mt-auto flex items-center gap-2">
                <RankBadge rank={ladder.rank} className="size-10 shrink-0" />
                <span className="flex min-w-0 flex-col leading-tight">
                  <span
                    data-testid="hp-tree-rank"
                    className={`${DISPLAY} truncate text-lg font-black text-[#ffc145]`}
                  >
                    {rankName(ladder.rank)}
                  </span>
                  <span className="text-xs text-[#e6edf0]/60">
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
            className={`relative block h-40 w-28 ${look ?? colourClass(tree.equipped)}`}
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
          <p className="relative max-w-[9rem] self-center text-xs leading-snug text-[#e6edf0]/60">
            Your {def.short} cards wear this in battle. Theirs never do.
          </p>
        </section>

        {/* Workshop */}
        <section className="flex flex-col gap-2">
          <h2 className={SECTION_TITLE}>Workshop</h2>
          <div
            data-testid="hp-tree-workshop"
            data-owned={hasShop}
            className={`${BAY} flex items-center gap-3 p-3`}
          >
            <span
              className={`flex size-12 shrink-0 items-center justify-center rounded-xl border-2 ${tone.chip}`}
            >
              <WrenchIcon />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span
                className={`${DISPLAY} text-lg leading-tight font-bold text-[#e6edf0]`}
              >
                Workshop
              </span>
              <span className="text-sm leading-snug text-[#e6edf0]/70">
                Build and edit your own {def.short} decks in your three deck
                slots.
              </span>
            </span>
            {hasShop ? (
              <span
                className={`${DISPLAY} shrink-0 text-sm font-bold text-[#86efac]`}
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
            <span className="text-xs font-semibold tracking-normal normal-case text-[#e6edf0]/50">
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

        {/* Colours */}
        <section className="flex flex-col gap-2">
          <h2 className={`${SECTION_TITLE} flex items-baseline gap-2`}>
            Colours
            <span className="text-xs font-semibold tracking-normal normal-case text-[#e6edf0]/50">
              Looks only, never power
            </span>
          </h2>
          {!hasShop && (
            <p className="flex items-center gap-1.5 text-sm text-[#e6edf0]/60">
              <LockIcon className="size-4" />
              The Workshop comes first.
            </p>
          )}
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                    className={`relative flex h-28 items-center justify-center overflow-hidden rounded-xl ${factionCard(faction).window}`}
                  >
                    <ColourPreview item={item} />
                    <span
                      className={`${DISPLAY} absolute top-1 left-1.5 text-[10px] font-bold tracking-[0.15em] uppercase text-[#e6edf0]/55`}
                    >
                      {item.kind}
                    </span>
                  </span>
                  <span className="flex min-h-[3.25rem] flex-col">
                    <span
                      className={`${DISPLAY} text-base leading-tight font-bold text-[#e6edf0]`}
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
                      data-testid={`hp-wear-${item.id}`}
                      aria-pressed={isWorn}
                      onClick={() =>
                        onEquip(faction, item.kind, isWorn ? null : item.id)
                      }
                      className={`${DISPLAY} mt-auto min-h-11 touch-manipulation rounded-xl border-2 text-base font-bold transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc] ${
                        isWorn
                          ? "border-[#86efac]/70 bg-[#0f2418] text-[#86efac] active:bg-[#163322]"
                          : "border-[#7dd3fc]/60 text-[#7dd3fc] active:bg-[#7dd3fc]/10"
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

        {/* Still to come */}
        <section className="flex flex-col gap-2">
          <h2 className={SECTION_TITLE}>Still to come</h2>
          <ComingSoon
            testId="hp-tree-arsenal"
            title="Arsenal"
            body={`Two cards only ${def.short} can carry: ${ARSENAL_CARDS[faction]}.`}
          />
        </section>
      </div>

      {pending !== null && (
        <BuyDialog
          name={pendingName}
          detail={pendingDetail}
          cost={costOf(pending)}
          scrap={tree.scrap}
          factionShort={def.short}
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

interface ComingSoonProps {
  testId: string;
  title: string;
  body: string;
}

/** A branch still to come: greyed, with no price. */
function ComingSoon({ testId, title, body }: ComingSoonProps) {
  return (
    <div
      data-testid={testId}
      className="flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#334155] bg-[#0b0f14]/60 p-3 opacity-70"
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border-2 border-[#475569] text-[#94a3b8]">
        <LockIcon className="size-5" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span
          className={`${DISPLAY} text-lg leading-tight font-bold text-[#cbd5e1]`}
        >
          {title}
        </span>
        <span className="text-sm leading-snug text-[#e6edf0]/60">{body}</span>
      </span>
      <span
        className={`${DISPLAY} shrink-0 rounded-lg border border-[#475569] px-2 py-1 text-xs font-bold tracking-wide text-[#94a3b8] uppercase`}
      >
        Coming soon
      </span>
    </div>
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
