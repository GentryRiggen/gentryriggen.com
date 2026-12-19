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
import { ARSENAL_COSTS } from "@/lib/hardpoint/tree/catalog";
import { SCRAP_RULES } from "@/lib/hardpoint/tree/scrap";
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

const REACH_WORDS = {
  lane: "Own lane",
  any: "Any lane",
  never: "Never fires",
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
    <div className="mx-auto flex w-full max-w-[340px] flex-col gap-3">
      {LADDER_FOES.map((row) => (
        <div key={row.label} className="flex flex-col gap-1">
          <p className="text-xs text-[#a9b4c2]">{row.label}</p>
          <div className="grid grid-cols-4 gap-1.5">
            {row.foes.map((c) => (
              <p
                key={c.id}
                className={`${DISPLAY} flex min-w-0 flex-col items-center gap-1.5 rounded-[6px] border border-white/15 px-1 py-2 text-lg leading-none font-semibold text-white`}
              >
                {/* The emblem alone: a full badge won't fit four across. */}
                <FactionEmblem faction={c.faction} className="size-5" />
                <span className="max-w-full truncate pb-0.5">
                  {surnameOf(c)}
                </span>
                <span className="sr-only">, {FACTIONS[c.faction].short}</span>
              </p>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-1 flex">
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
            className="flex flex-col gap-1 border-b border-white/15 pt-1 pb-3"
          >
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <FactionBadge faction={f.id} isFull />
              <span className="text-sm text-[#a9b4c2]">{f.identity}</span>
            </p>
            <p className="text-sm leading-snug text-[#eef2f7]">
              <span className={`font-semibold ${tone.text}`}>
                {f.traitName}:
              </span>{" "}
              {f.traitRule}
            </p>
            <p className="text-sm leading-snug text-[#a9b4c2]">
              {names(f.cards)}
            </p>
          </li>
        );
      })}
      <li
        data-testid="hp-guide-faction-neutral"
        className="flex flex-col gap-1 border-b border-white/15 pt-1 pb-3"
      >
        <p>
          <FactionBadge faction="neutral" />
        </p>
        <p className="text-sm leading-snug text-[#a9b4c2]">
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
        return (
          <li
            key={u.id}
            data-testid={`hp-guide-unit-${u.id}`}
            className="flex items-start gap-3 border-b border-white/15 pb-2.5"
          >
            <div className="relative h-[72px] w-[72px] shrink-0">
              <MechArt
                unit={u.id}
                className={`block h-full w-full rounded-[6px] border ${factionCard(UNITS[u.id].faction).frame}`}
              />
              <ReachGlyph
                atk={u.atk}
                pattern={UNITS[u.id].pattern}
                lane={1}
                className="absolute bottom-1.5 left-1.5 w-5"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span
                  className={`${DISPLAY} text-2xl leading-none font-bold text-white`}
                >
                  {u.name}
                </span>
                <span className="text-sm text-[#a9b4c2]">
                  {u.cost} power · {u.atk > 0 ? `${u.atk} attack · ` : ""}
                  {u.hull} hull
                </span>
                <span
                  className={`${DISPLAY} text-base leading-none font-semibold text-white`}
                >
                  {REACH_WORDS[u.reach]}
                </span>
              </p>
              <p className="text-[15px] leading-snug text-[#eef2f7]">
                {u.line}
              </p>
              {u.notes.map((note) => (
                <p key={note} className="text-sm leading-snug text-[#a9b4c2]">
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
          className="flex items-start gap-3 border-b border-white/15 pb-2.5"
        >
          <OrderArt
            order={o.id}
            className={`block size-[72px] shrink-0 rounded-[6px] border ${factionCard(cardDef(o.id).faction).frame}`}
          />
          <div className="min-w-0 flex-1">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span
                className={`${DISPLAY} text-2xl leading-none font-bold text-white`}
              >
                {o.name}
              </span>
              <span className="text-sm text-[#a9b4c2]">{o.cost} power</span>
            </p>
            <p className="text-[15px] leading-snug text-[#eef2f7]">{o.line}</p>
            <p className="text-sm leading-snug text-[#a9b4c2]">{o.aim}</p>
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
          <p className="text-center text-sm leading-tight text-[#eef2f7]">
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
        `You start with your faction's starter deck. From ${rankName(RANK.corporal)} you can build your own, under Decks on the title screen.`,
        `Ranked battles pay Scrap: ${SCRAP_RULES.win} for a win, ${SCRAP_RULES.loss} for a loss, and more for a promotion. It's one pile, whichever faction earned it.`,
        `Each faction has two special cards. Buy them under Upgrades, for ${ARSENAL_COSTS[0]} and ${ARSENAL_COSTS[1]} Scrap, then put them in a deck.`,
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
        `Power is ${N.startPower} on your first turn, then 1 more each turn, up to ${N.maxPower}. It refills every turn.`,
        `Every turn starts with a full hand: you draw until you hold ${N.openingHand}, and always at least one. When your deck runs out, your used cards are shuffled back in.`,
        "Tap a card, then an empty slot of yours, to deploy it.",
        "A white frame means ready: a card you can play, or a mech that can act. Dim means not now.",
        "A new mech says Next turn: it can't fire yet. One that has fired says Fired.",
        "Tap a ready mech, then an enemy it can reach. The preview shows the damage.",
        legsLine(),
        "Done? Tap End turn.",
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
        "Orders are one-shot cards with no mech: with an Order tag and no numbers.",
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
        "Once a battle, a Walker at half hull or less may use its faction's Overdrive, for no power. Under each Walker's name it counts down, theirs too: Overdrive in 3 dmg means 3 more hull damage wakes it, and the notch on the hull line marks the spot. Push them to it and they get theirs. Tap a Walker's trait to read what its Overdrive does. When yours is ready, an Overdrive button sits on top of End turn: tap it to read what it does, then tap Use (or, for Hammerfall, a lit lane) to fire it. Cancel backs out.",
      ],
    },
    {
      id: "cloaked",
      title: "Cloaked cards",
      art: <CloakedArt />,
      points: [
        "Enemy cards are face-down. You see only the cost.",
        "A card shows itself when it fires, steps or is hit. Yours say Cloaked until the enemy has seen them.",
        `A ${UNITS.stalker.name} or a ${UNITS.shade.name} shows no card at all: its slot looks empty, even after it fires. A ${UNITS.scout.name} deployed in its lane, a ${UNITS.spotter.name}, a Flare or a hit shows it. Aim past one, or at the Walker through its lane, and you bump into it: it shows, and that mech's shot is spent for the turn.`,
        `The enemy goes second, so it starts with ${N.secondHand} cards and ${N.secondPower} power. You start with ${N.openingHand} cards and ${N.startPower} power.`,
      ],
      tip: "Tip: cheap Scouts are great for poking hidden cards.",
    },
  ];
}
