import type { ReactNode } from "react";
import { UNITS, cardDef } from "@/lib/hardpoint/battle/cards";
import {
  GUIDE_NUMBERS as N,
  cloakedCosts,
  cloakedOptions,
  factionGuides,
  legsLine,
  neutralCards,
  orderGuides,
  unitGuides,
} from "@/lib/hardpoint/guide";
import { FACTIONS, FACTION_IDS } from "@/lib/hardpoint/battle/factions";
import {
  commanderById,
  leaderOf,
  surnameOf,
} from "@/lib/hardpoint/commander/commanders";
import {
  LIEUTENANTS,
  RANK,
  RANKS,
  rankName,
} from "@/lib/hardpoint/ranked/ranks";
import { SEASON_RULES } from "@/lib/hardpoint/seasons/seasons";
import {
  ARSENAL_COSTS,
  ARSENAL_RANKS,
  WORKSHOP_COST,
} from "@/lib/hardpoint/tree/catalog";
import CardBack from "../battle/CardBack";
import FactionBadge from "../faction/FactionBadge";
import FactionEmblem from "../faction/FactionEmblem";
import { factionCard, factionStyle } from "../faction/factionStyle";
import MechArt from "../battle/MechArt";
import OrderArt from "../battle/OrderArt";
import { ReachGlyph } from "../battle/PatternGlyph";
import PowerPips from "../battle/PowerPips";
import WalkerBar from "../battle/WalkerBar";
import { DISPLAY } from "../styles";
import GuideBoard from "./GuideBoard";

export interface GuidePanel {
  id: string;
  title: string;
  /** A small, still picture made of the battle's own pieces. */
  art: ReactNode;
  points: readonly ReactNode[];
  /** A one-line tip under the points. */
  tip?: string;
}

const REACH_CHIP = {
  lane: { text: "Own lane", className: "bg-[#0b2130] text-[#7dd3fc]" },
  any: { text: "Any lane", className: "bg-[#ea580c] text-white" },
  never: { text: "Never fires", className: "bg-[#334155] text-[#cbd5e1]" },
} as const;

const noop = () => {};

/** Who you fight on a faction's ladder: its lieutenant, then its leader. */
const LADDER_FOES = [
  {
    label: `${rankName(RANK.recruit)} to ${rankName(RANK.captain - 1)}`,
    foes: FACTION_IDS.map((f) => commanderById(LIEUTENANTS[f])),
  },
  {
    label: `${rankName(RANK.captain)} and up`,
    foes: FACTION_IDS.map((f) => leaderOf(f)),
  },
];

function GoalArt() {
  return (
    <div className="mx-auto flex w-full max-w-[340px] flex-col gap-2">
      {LADDER_FOES.map((row, r) => (
        <div key={row.label} className="flex flex-col gap-1">
          <p
            className={`${DISPLAY} text-[11px] font-bold tracking-wide text-[#e6edf0]/60 uppercase`}
          >
            {row.label}
          </p>
          <div className="grid grid-cols-4 gap-1.5">
            {row.foes.map((c) => (
              <div
                key={c.id}
                className={`rounded-lg border-2 px-1 py-1 text-center ${
                  r === 0
                    ? "border-[#7f1d1d]/70 bg-[#1a0f12]/60"
                    : "border-[#ffc145]/70 bg-[#2a2310]"
                }`}
              >
                <p
                  className={`${DISPLAY} flex items-center justify-center gap-1 text-[11px] leading-tight font-bold text-[#fca5a5]`}
                >
                  {/* The emblem alone: a full badge won't fit four across. */}
                  <FactionEmblem
                    faction={c.faction}
                    className="size-3 shrink-0"
                  />
                  <span className="min-w-0 truncate">{surnameOf(c)}</span>
                  <span className="sr-only">, {FACTIONS[c.faction].short}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex h-16">
        <WalkerBar
          label="Your Walker"
          hull={14}
          max={20}
          isEnemy={false}
          isTarget={false}
          preview={null}
          fx={[]}
          onTap={noop}
          placeRef={noop}
          testId="hp-guide-walker-goal"
        />
      </div>
    </div>
  );
}

/** Names of cards, joined: "Bulwark, Mortar, Barrage". */
function names(cards: readonly Parameters<typeof cardDef>[0][]): string {
  return cards.map((c) => cardDef(c).name).join(", ");
}

function FactionsArt() {
  return (
    <ul className="flex flex-col gap-1.5" data-testid="hp-guide-factions">
      {factionGuides().map((f) => {
        const tone = factionStyle(f.id);
        return (
          <li
            key={f.id}
            data-testid={`hp-guide-faction-${f.id}`}
            className={`flex flex-col gap-1 rounded-xl border bg-[#0b0f14]/40 p-2 ${tone.border}`}
          >
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <FactionBadge faction={f.id} isFull />
              <span className="text-sm text-[#e6edf0]/70">{f.identity}</span>
            </p>
            <p className="text-sm leading-snug text-[#e6edf0]/90">
              <span className={`${DISPLAY} font-bold ${tone.text}`}>
                {f.traitName}:
              </span>{" "}
              {f.traitRule}
            </p>
            <p className="text-sm leading-snug text-[#e6edf0]/70">
              {names(f.cards)}
            </p>
          </li>
        );
      })}
      <li
        data-testid="hp-guide-faction-neutral"
        className="flex flex-col gap-1 rounded-xl border border-[#334155] bg-[#0b0f14]/40 p-2"
      >
        <p>
          <FactionBadge faction="neutral" />
        </p>
        <p className="text-sm leading-snug text-[#e6edf0]/70">
          {names(neutralCards())}: in every faction&apos;s decks.
        </p>
      </li>
    </ul>
  );
}

function UnitsArt() {
  return (
    <ul className="flex flex-col gap-2" data-testid="hp-guide-units">
      {unitGuides().map((u) => {
        const chip = REACH_CHIP[u.reach];
        return (
          <li
            key={u.id}
            data-testid={`hp-guide-unit-${u.id}`}
            className="flex items-center gap-2.5 rounded-xl border border-[#334155] bg-[#0b0f14]/40 p-2"
          >
            <div className="flex w-11 shrink-0 flex-col items-center gap-1">
              <span
                className={`rounded-md border p-0.5 ${factionCard(UNITS[u.id].faction).frame} ${factionCard(UNITS[u.id].faction).window}`}
              >
                <MechArt unit={u.id} className="block w-9" />
              </span>
              <span className="rounded-md">
                <ReachGlyph
                  atk={u.atk}
                  pattern={UNITS[u.id].pattern}
                  lane={1}
                  className="block w-9"
                />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className={`${DISPLAY} text-lg leading-tight font-bold text-[#e6edf0]`}
                >
                  {u.name}
                </span>
                <span className="text-sm text-[#e6edf0]/70">
                  ⚡{u.cost} · {u.atk > 0 ? `${u.atk} attack · ` : ""}
                  {u.hull} hull
                </span>
                <span
                  className={`${DISPLAY} rounded px-1.5 text-[11px] leading-snug font-bold tracking-wide uppercase ${chip.className}`}
                >
                  {chip.text}
                </span>
              </p>
              <p className="text-[15px] leading-snug text-[#e6edf0]/90">
                {u.line}
              </p>
              {u.notes.map((note) => (
                <p
                  key={note}
                  className="text-sm leading-snug text-[#7dd3fc]/90"
                >
                  {note}
                </p>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function OrdersArt() {
  return (
    <ul className="flex flex-col gap-2" data-testid="hp-guide-orders">
      {orderGuides().map((o) => (
        <li
          key={o.id}
          data-testid={`hp-guide-order-${o.id}`}
          className="flex items-center gap-2.5 rounded-xl border border-[#334155] bg-[#0b0f14]/40 p-2"
        >
          <span
            className={`shrink-0 rounded-md border p-0.5 ${factionCard(cardDef(o.id).faction).frame} ${factionCard(cardDef(o.id).faction).window}`}
          >
            <OrderArt order={o.id} className="block w-10" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`${DISPLAY} text-lg leading-tight font-bold text-[#e6edf0]`}
              >
                {o.name}
              </span>
              <span className="text-sm text-[#e6edf0]/70">⚡{o.cost}</span>
            </p>
            <p className="text-[15px] leading-snug text-[#e6edf0]/90">
              {o.line}
            </p>
            <p className="text-sm leading-snug text-[#7dd3fc]/90">{o.aim}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function CloakedArt() {
  return (
    <div className="mx-auto grid w-full max-w-[340px] grid-cols-3 gap-2">
      {cloakedCosts().map((cost, i) => (
        <div key={cost} className="flex flex-col items-center gap-1.5">
          <div className="h-24 w-full">
            <CardBack
              cost={cost}
              faction={FACTION_IDS[i % FACTION_IDS.length]}
            />
          </div>
          <p className="text-center text-sm leading-tight text-[#e6edf0]/90">
            {cloakedOptions(cost)}
          </p>
        </div>
      ))}
    </div>
  );
}

/** The guide, panel by panel. Every rule and number comes from the game data. */
export function guidePanels(): GuidePanel[] {
  return [
    {
      id: "goal",
      title: "Topple their Walker",
      art: <GoalArt />,
      points: [
        `Win a battle by destroying the enemy Command Walker. Both start with ${N.walkerHull} hull.`,
        `Ranked: each faction climbs its own ladder. A win earns a star, a loss costs one. Fill a rank's stars (${RANKS[RANK.recruit].stars} low down, ${RANKS[RANK.major].stars} near the top) and win again to be promoted.`,
        "Below Captain you fight a faction's lieutenant; from Captain up, its leader. The higher your rank, the sharper they play, and the first ones bring smaller Walkers: their hull bar shows it.",
        "Reach Sergeant, Captain and General to unlock the other factions.",
        "Floor ranks keep you safe: once you reach one, you never drop below it until the season ends.",
        `Every ${SEASON_RULES.lengthDays / 7} weeks the season ends and each ladder drops ${SEASON_RULES.drop} ranks, floors too.`,
        "Practice: fight any commander or faction leader, any time. It doesn't change your rank.",
      ],
    },
    {
      id: "decks",
      title: "Factions & decks",
      art: <FactionsArt />,
      points: [
        `A deck is ${N.deckSize} cards, at most ${N.maxCopies} of each, from one faction plus Neutral cards.`,
        "Each faction has one trait that only its side plays with.",
        "Each Walker wears its trait badge. Tap it to read the rule and that faction's cards.",
        `You start with your faction's starter deck. Buy its Workshop in the faction's tree (${WORKSHOP_COST} Scrap) to build your own decks for it, under Decks on the title screen.`,
        `Each faction has two Arsenal cards, its own unique ones. Buy them in its tree: the first at ${rankName(ARSENAL_RANKS[0])} for ${ARSENAL_COSTS[0]} Scrap, the second at ${rankName(ARSENAL_RANKS[1])} for ${ARSENAL_COSTS[1]}.`,
      ],
    },
    {
      id: "turn",
      title: "Your turn",
      art: (
        <div className="flex flex-col items-center gap-2">
          <GuideBoard
            rows={[
              {
                kind: "cards",
                side: "enemy",
                cells: [
                  {
                    cost: UNITS.brawler.cost,
                    glow: "target",
                    preview: {
                      main: `-${UNITS.scout.atk} ?`,
                      back: "may hit back",
                      isRisky: true,
                    },
                  },
                  null,
                  null,
                ],
              },
              { kind: "line" },
              {
                kind: "cards",
                side: "player",
                cells: [
                  { unit: "scout", glow: "selected" },
                  { unit: "brawler", isWaking: true },
                  null,
                ],
              },
            ]}
            arrows={[{ from: [2, 0], to: [0, 0], tone: "player" }]}
          />
          <PowerPips
            power={N.startPower}
            maxPower={N.startPower}
            testId="hp-guide-power"
          />
        </div>
      ),
      points: [
        `⚡ Power is ${N.startPower} on your first turn, then 1 more each turn, up to ${N.maxPower}. It refills every turn.`,
        "Tap a card, then an empty slot of yours, to deploy it.",
        "A new mech fires next turn: it shows a clock.",
        "Tap a ready mech, then an enemy it can reach. The preview shows the damage.",
        legsLine(),
        "Done? Tap END TURN.",
      ],
    },
    {
      id: "reach",
      title: "Who can hit what",
      art: <UnitsArt />,
      points: [
        "A card's little grid is the enemy's side. Solid: it can hit there. Outlined: only when that lane's front is empty. Blue: only a revealed mech there.",
      ],
    },
    {
      id: "orders",
      title: "Orders",
      art: <OrdersArt />,
      points: [
        "Orders are one-shot cards with no mech: dark, with an ORDER tag.",
        "Tap one, then a lit target. It happens at once, then the card is spent.",
        "Each needs something to aim at. Played orders show face-up to both sides, theirs too.",
      ],
    },
    {
      id: "guard",
      title: "Guards & return fire",
      art: (
        <GuideBoard
          rows={[
            {
              kind: "cards",
              side: "enemy",
              cells: [{ unit: "lancer", glow: "dim" }, null, { unit: "scout" }],
            },
            {
              kind: "cards",
              side: "enemy",
              cells: [
                {
                  unit: "brawler",
                  glow: "target",
                  preview: {
                    main: `-${UNITS.scout.atk}`,
                    back: `takes ${UNITS.brawler.atk} back`,
                    isRisky: true,
                  },
                },
                null,
                null,
              ],
            },
            { kind: "line" },
            {
              kind: "cards",
              side: "player",
              cells: [
                { unit: "scout", glow: "selected" },
                null,
                { unit: "brawler" },
              ],
            },
          ]}
          arrows={[
            { from: [3, 0], to: [1, 0], tone: "player" },
            { from: [3, 2], to: [0, 2], tone: "player", label: "open" },
          ]}
        />
      ),
      points: [
        "A front mech guards the one behind it. Most mechs must knock out the front one first.",
        "An empty front leaves the back open. A Lancer fires past a guard.",
        "If the mech you hit survives and can reach yours, it hits back at once.",
        `The preview warns you: a red “takes ${UNITS.brawler.atk} back” means your mech won't survive.`,
      ],
    },
    {
      id: "walker",
      title: "Hitting the Walker",
      art: (
        <GuideBoard
          rows={[
            {
              kind: "walker",
              side: "enemy",
              label: "Enemy Walker",
              hull: 12,
              max: 14,
              isTarget: true,
              preview: {
                main: `-${UNITS.lancer.atk}`,
                back: null,
                isRisky: false,
              },
            },
            {
              kind: "cards",
              side: "enemy",
              cells: [null, null, { unit: "brawler", glow: "dim" }],
            },
            { kind: "line" },
            {
              kind: "cards",
              side: "player",
              cells: [
                { unit: "scout" },
                { unit: "lancer", glow: "selected" },
                null,
              ],
            },
            {
              kind: "walker",
              side: "player",
              label: "Your Walker",
              hull: 16,
              max: 20,
              gun: "available",
            },
          ]}
          arrows={[
            { from: [3, 1], to: [0, 1], tone: "player" },
            { from: [4, 2], to: [1, 2], tone: "gun", label: "Walker gun" },
          ]}
        />
      ),
      points: [
        "A mech can fire at the enemy Walker only when its own lane has no enemy mechs. Artillery too.",
        "So keep a mech in every lane, or theirs get a clear shot at yours.",
        `Each Walker has a ${N.gunDamage}-damage gun (the Gun chip; Overwatch's Watchtower makes it ${N.watchtowerGun}). Once a turn it hits any revealed enemy mech, in any lane. Tap your Walker to aim it.`,
        "Their gun can hit any of your mechs that has fired or been hit.",
      ],
    },
    {
      id: "cloaked",
      title: "Cloaked cards",
      art: <CloakedArt />,
      points: [
        "Enemy cards are face-down. You see only the cost.",
        "A card shows itself when it fires, steps or is hit. Yours say CLOAKED until the enemy has seen them.",
        `A ${UNITS.stalker.name} or a ${UNITS.shade.name} shows no card at all: its slot looks empty, even after it fires. A ${UNITS.scout.name} deployed in its lane, a ${UNITS.spotter.name}, a Flare or a hit shows it. Aim past one, or at the Walker through its lane, and you bump into it: it shows, and that mech's shot is spent for the turn.`,
        `The enemy goes second, so it starts with ${N.secondHand} cards and ${N.secondPower} power. You start with ${N.openingHand} cards and ${N.startPower} power.`,
      ],
      tip: "Tip: cheap Scouts are great for poking hidden cards.",
    },
  ];
}
