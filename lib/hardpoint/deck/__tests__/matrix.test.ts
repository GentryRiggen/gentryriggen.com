/**
 * The faction matrix (sims lane, jest.sims.js): every faction's starter
 * plays every other, AI against AI, from both seats, and each starter
 * plays every commander of the ladder at their own sharpness. Since 0.19.0
 * it plays two Clearances: C1 (the starters, up to six heavy cards) and
 * C2 (the commanders' decks, up to seven, what ranked opponents carry
 * from Private up and what a player with Clearance 2 can build).
 *
 * - C1 is held to the same 38–62% as C2 since 0.22.0, when the fix was
 *   card numbers: the Bulwark became a 0/6 wall, the Mortar hits for 3
 *   and the Picket for 2 (lib/hardpoint/battle/cards.ts). Until 0.22.4
 *   Brass's starter was its C2 deck too, and Brass fell behind at C2; now
 *   its starter gives up a Brawler like the others (../presets.ts).
 *
 * - The Arsenal (0.22.0): the four leaders' decks, each with both its
 *   faction's unique cards (one tier 3), what you meet from Captain up.
 *   The first sims had the Quiet at 70% (the Wraith was 4/3) and Overwatch
 *   at 64% against the Rattlers (the Hunter-Killer 3/2, the Orbital Lance
 *   at revealed mechs only). Held to 35–65% until 0.22.4, 38–62% since.
 *
 * - The counters go round, Brass > Rattlers > Quiet > Overwatch > Brass,
 *   each winning about 55–60% and never past 62%, with the even pairings
 *   (Brass and the Quiet, the Rattlers and Overwatch) at 45–55%. 0.14.0
 *   held every pairing to 38–62%; 0.22.4 tuned the cycle in (4000 games a
 *   pairing, about ±1.6 points: each counter 55–59% at C1, C2 and with
 *   the Arsenal) and this test holds its direction at all three: each
 *   counter wins more than half its games. Still off: the Rattlers win
 *   41–44% against Overwatch at C1 and C2, an even pairing.
 *
 * - Overdrive (0.30.0) at the design's 3 and 3 damage had Hammerfall
 *   winning Brass 62–69% against the Rattlers and 62–67% against
 *   Overwatch, its counter. Now 2 and 1, the AI's Brass waits for a good
 *   one, the Artillery has 5 hull, the Cathedral 8 and the Wrecker hits
 *   for 3. At 2000 games a pairing (about ±2.2 points) the counters are
 *   50–61%. Closest: Overwatch over Brass at C1, 50.1%, a coin flip.
 * - Full hands (0.47.0): hands of four and 20-card decks changed what every
 *   deck is worth, and all twelve lists were searched for again, aiming at
 *   56% for a counter and 50% for an even pairing. At 2400 games each
 *   (about ±2 points): counters 52–61%, even pairings 40–55%. Furthest
 *   off: the Quiet win 60% against Brass at C2. The test allows a counter
 *   2 points of noise.
 * - The commanders are ordered by how hard they are, Brix easiest and
 *   Kessra hardest (the ranked ladder matches them to ranks in that order).
 */

import { newBattle } from "../../battle/engine";
import {
  type Bot,
  aiBot,
  commanderBot,
  playGame,
} from "../../battle/testing/bots";
import type { CardId, FactionId } from "../../battle/types";
import { COMMANDERS } from "../../commander/commanders";
import { COMMANDER_DECKS, LEADER_DECKS, PRESET_DECKS } from "../presets";

/** Games per faction pairing, split evenly between the two seats. */
const GAMES = Number(process.env.HP_MATRIX_GAMES ?? 400);
/** Games per starter against each commander. */
const FOE_GAMES = Number(process.env.HP_FOE_GAMES ?? 200);

interface Entrant {
  name: string;
  faction: FactionId;
  cards: readonly CardId[];
  bot: Bot;
  walkerHull?: number;
}

const STARTERS: Entrant[] = PRESET_DECKS.map((p) => ({
  name: p.name,
  faction: p.faction,
  cards: p.cards,
  bot: aiBot,
}));
/** Each faction at C2: the commanders' decks. */
const AT_C2: Entrant[] = PRESET_DECKS.map((p) => ({
  name: `${p.name.split(" ")[0]} C2`,
  faction: p.faction,
  cards: COMMANDER_DECKS[p.faction],
  bot: aiBot,
}));
/** Each faction with its unique cards: the leaders' decks. */
const ARSENAL_DECKS: Entrant[] = PRESET_DECKS.map((p) => ({
  name: `${p.name.split(" ")[0]} Ars`,
  faction: p.faction,
  cards: LEADER_DECKS[p.faction],
  bot: aiBot,
}));
const FOES: Entrant[] = COMMANDERS.map((c) => ({
  name: c.name.split(" ").pop() ?? c.name,
  faction: c.faction,
  cards: c.deck,
  bot: commanderBot(c),
  walkerHull: c.walkerHull,
}));

/** How often `a` beats `b`, over `games` games with seats swapped halfway. */
function winRate(a: Entrant, b: Entrant, games: number): number {
  let wins = 0;
  for (let seed = 1; seed <= games; seed += 1) {
    const aFirst = seed % 2 === 1;
    const [player, enemy] = aFirst ? [a, b] : [b, a];
    const state = newBattle(seed, {
      decks: { player: player.cards, enemy: enemy.cards },
      factions: { player: player.faction, enemy: enemy.faction },
      walkerHull: { player: player.walkerHull, enemy: enemy.walkerHull },
    });
    const { winner } = playGame(state, {
      player: player.bot,
      enemy: enemy.bot,
    });
    if (winner === (aFirst ? "player" : "enemy")) wins += 1;
  }
  return wins / games;
}

const pct = (rate: number) => `${(rate * 100).toFixed(0)}%`.padStart(5);

/** `a|b` → how often a's deck beats b's, every pairing of `entrants`. */
function pairings(entrants: readonly Entrant[]): Map<string, number> {
  const out = new Map<string, number>();
  entrants.forEach((a, i) => {
    for (const b of entrants.slice(i + 1)) {
      const rate = winRate(a, b, GAMES);
      out.set(`${a.faction}|${b.faction}`, rate);
      out.set(`${b.faction}|${a.faction}`, 1 - rate);
    }
  });
  return out;
}

function averageOf(rates: Map<string, number>, s: Entrant): number {
  const others = STARTERS.filter((o) => o.faction !== s.faction);
  return (
    others.reduce(
      (sum, o) => sum + (rates.get(`${s.faction}|${o.faction}`) ?? 0),
      0
    ) / others.length
  );
}

describe("Hardpoint faction matrix", () => {
  /** `a|b` → how often a's starter beats b's (C1). */
  let rates = new Map<string, number>();
  /** The same at C2. */
  let ratesC2 = new Map<string, number>();
  /** The same with the Arsenal's cards. */
  let ratesArsenal = new Map<string, number>();
  const vsFoe = new Map<string, number>();

  beforeAll(() => {
    rates = pairings(STARTERS);
    ratesC2 = pairings(AT_C2);
    ratesArsenal = pairings(ARSENAL_DECKS);
    STARTERS.forEach((a) => {
      for (const foe of FOES) {
        vsFoe.set(`${a.faction}|${foe.name}`, winRate(a, foe, FOE_GAMES));
      }
    });
    const cols = [...STARTERS, ...FOES];
    const header = `${"".padEnd(12)}${cols.map((e) => e.name.slice(0, 7).padStart(8)).join("")}`;
    const rows = STARTERS.map(
      (a) =>
        `${a.name.padEnd(12)}${cols
          .map((b) => {
            const rate = FOES.includes(b)
              ? vsFoe.get(`${a.faction}|${b.name}`)
              : rates.get(`${a.faction}|${b.faction}`);
            return (
              a === b || rate === undefined ? "  -  " : pct(rate)
            ).padStart(8);
          })
          .join("")}`
    );
    const rowsC2 = AT_C2.map(
      (a) =>
        `${a.name.padEnd(12)}${AT_C2.map((b) => {
          const rate = ratesC2.get(`${a.faction}|${b.faction}`);
          return (a === b || rate === undefined ? "  -  " : pct(rate)).padStart(
            8
          );
        }).join("")}`
    );
    const rowsArsenal = ARSENAL_DECKS.map(
      (a) =>
        `${a.name.padEnd(12)}${ARSENAL_DECKS.map((b) => {
          const rate = ratesArsenal.get(`${a.faction}|${b.faction}`);
          return (a === b || rate === undefined ? "  -  " : pct(rate)).padStart(
            8
          );
        }).join("")}`
    );
    console.log(
      `With the Arsenal (the leaders' decks):\n${rowsArsenal.join("\n")}`
    );
    console.log(
      `Starter (row) win rate at C1, AI vs AI, ${GAMES} games a pairing (${FOE_GAMES} against a commander):\n${header}\n${rows.join("\n")}\n\nAt C2 (up to seven heavy cards):\n${rowsC2.join("\n")}`
    );
  });

  it("at C1 no pairing is lopsided: every starter wins 38–62%", () => {
    for (const [pair, rate] of rates) {
      expect([pair, rate >= 0.38 && rate <= 0.62]).toEqual([pair, true]);
    }
  });

  // The line that matters on a ladder: no faction pairing is a lost cause.
  // The cycle's direction is held below; its 55–60% is the sims' aim, too
  // close to the noise of 400 games to assert.
  it("at C2 no pairing is lopsided: every deck wins 38–62% against every other", () => {
    for (const [pair, rate] of ratesC2) {
      expect([pair, rate >= 0.38 && rate <= 0.62]).toEqual([pair, true]);
    }
  });

  it("with the Arsenal no pairing is lopsided: every deck wins 38–62%", () => {
    for (const [pair, rate] of ratesArsenal) {
      expect([pair, rate >= 0.38 && rate <= 0.62]).toEqual([pair, true]);
    }
  });

  // Brass > Rattlers > Quiet > Overwatch > Brass (design section 2).
  const COUNTERS: readonly [FactionId, FactionId][] = [
    ["brass", "rattlers"],
    ["rattlers", "quiet"],
    ["quiet", "overwatch"],
    ["overwatch", "brass"],
  ];

  it("the counters go round at every Clearance: none falls behind", () => {
    const levels = { C1: rates, C2: ratesC2, Arsenal: ratesArsenal };
    for (const [level, table] of Object.entries(levels)) {
      for (const [a, b] of COUNTERS) {
        const rate = table.get(`${a}|${b}`) ?? 0;
        expect([level, a, b, rate > 0.48]).toEqual([level, a, b, true]);
      }
    }
  });

  it("at C2 no faction is far ahead overall", () => {
    for (const s of AT_C2) {
      const average = averageOf(ratesC2, s);
      expect([s.name, average >= 0.42 && average <= 0.58]).toEqual([
        s.name,
        true,
      ]);
    }
  });

  // Since 0.86.0 the ladder has two commanders a band (a faction's pair
  // below Captain, its pair from Captain up) and in ranked their sharpness
  // comes from your rank (SHARPNESS), so the list is no longer one strict
  // easiest-to-hardest line: Teller's deck plays harder than Rook's. What
  // still holds: Brix's pair is the easiest, the look-ahead commanders are
  // harder than every plain one, and Varga and Kessra are the hardest.
  it("the commanders are ordered: Brix's pair easiest, the look-ahead ones hardest", () => {
    const averages = FOES.map(
      (foe) =>
        STARTERS.reduce(
          (sum, s) => sum + (vsFoe.get(`${s.faction}|${foe.name}`) ?? 0),
          0
        ) / STARTERS.length
    );
    console.log(
      `Starters' average win rate vs each commander: ${FOES.map((f, i) => `${f.name} ${pct(averages[i]).trim()}`).join(", ")}`
    );
    expect(Math.max(...averages)).toBeLessThanOrEqual(
      Math.max(averages[0], averages[1]) + 0.03
    );
    // Varga and Kessra both look ahead: a starter played greedily beats
    // either about one time in twenty, too few to tell them apart.
    expect(averages[averages.length - 1]).toBeLessThanOrEqual(
      Math.min(...averages) + 0.03
    );
    const isSharp = COMMANDERS.map((c) => c.isSharp);
    const plain = averages.filter((_, i) => !isSharp[i]);
    const sharp = averages.filter((_, i) => isSharp[i]);
    expect(Math.max(...sharp)).toBeLessThanOrEqual(Math.min(...plain) + 0.03);
  });
});
