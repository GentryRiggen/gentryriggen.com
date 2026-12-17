import { PRESET_DECKS } from "../../deck/presets";
import { apply, newBattle } from "../../battle/engine";
import { aiBot } from "../../battle/testing/bots";
import {
  NONE_FELLED,
  QUIET,
  countFelled,
  nextLine,
  triggersFor,
  turnKey,
} from "../chatter";
import { type Heard, nextUp, withHeard } from "../heard";

/** Every line Brix says in `count` battles, one list each. */
function battles(count: number): { lines: string[]; moments: string[] }[] {
  let heard: Heard = {};
  return Array.from({ length: count }, (_, game) => {
    const deck = (n: number) => PRESET_DECKS[n % PRESET_DECKS.length].cards;
    let battle = newBattle(game * 7919 + 13, {
      decks: { player: deck(game), enemy: deck(game * 3 + 1) },
    });
    let chat = QUIET;
    let felled = NONE_FELLED;
    const lines: string[] = [];
    const moments: string[] = [];
    for (let action = 1; !battle.winner && battle.round < 60; action += 1) {
      const { state, events } = apply(battle, aiBot(battle));
      battle = state;
      const turn = turnKey(battle);
      const triggers = triggersFor(events, battle, chat.said, felled);
      felled = countFelled(felled, events, turn);
      const next = nextLine(chat, triggers, action, turn);
      chat = next.state;
      if (!next.trigger) continue;
      moments.push(next.trigger);
      lines.push(nextUp(heard, "brix", next.trigger));
      heard = withHeard(heard, "brix", next.trigger);
    }
    return { lines, moments };
  });
}

it("hardly ever says the same thing twice in a battle", () => {
  const all = battles(40);
  if (process.env.SHOW_MOMENTS) {
    const counts: Record<string, number> = {};
    for (const m of all.flatMap((b) => b.moments))
      counts[m] = (counts[m] ?? 0) + 1 / all.length;
    console.log(all.flatMap((b) => b.lines).length / all.length, counts);
  }
  const repeating = all.filter((b) => new Set(b.lines).size < b.lines.length);
  if (process.env.SHOW_MOMENTS) console.log(repeating.length);
  expect(repeating.length).toBeLessThanOrEqual(4);
  // Three battles with the same commander in a row: nearly all of it is new.
  const three = all.slice(0, 3).flatMap((b) => b.lines);
  expect(new Set(three).size / three.length).toBeGreaterThan(0.85);
});
