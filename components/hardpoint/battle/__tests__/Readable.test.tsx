import { act, fireEvent, render, screen } from "@testing-library/react";
import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import { battle, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import type { BattleState } from "@/lib/hardpoint/battle/types";
import Battle from "../Battle";
import { infoLine } from "../infoLine";
import { targetsFor, type Selection } from "../targeting";

/** 0.58.2: what you can play looks playable, and a tap reads the card. */

function show(initial: BattleState, ownName?: string) {
  const states: BattleState[] = [initial];
  render(
    <Battle
      initial={initial}
      enemyName="Sergeant Brix"
      ownName={ownName}
      doneLabel="Done"
      onDone={() => {}}
      onState={(s) => states.push(s)}
    />
  );
  return () => states[states.length - 1];
}

const read = (state: BattleState, selection: Selection) =>
  infoLine(state, selection, targetsFor(state, selection));

describe("two of the same card in hand", () => {
  it("both look playable, and the second one plays", () => {
    const s = battle();
    s.sides.player.hand = [
      { uid: 700, unit: "militia" },
      { uid: 701, unit: "militia" },
      { uid: 702, unit: "scan" },
      { uid: 703, unit: "scan" },
    ];
    s.sides.player.power = 2;
    s.sides.enemy.board[0] = mech("brawler");
    const last = show(s);
    for (const id of ["militia", "scan"]) {
      const copies = screen.getAllByTestId(`hp-hand-${id}`);
      expect(copies).toHaveLength(2);
      for (const copy of copies) {
        expect(copy.className).toContain("hp-ready");
        expect(copy).not.toHaveAccessibleName(/nowhere|not enough/);
      }
    }
    fireEvent.click(screen.getAllByTestId("hp-hand-militia")[1]);
    fireEvent.click(screen.getByTestId("hp-slot-player-0"));
    expect(last().sides.player.hand.map((c) => c.uid)).toEqual([700, 702, 703]);
  });
});

describe("the info line", () => {
  it("leads with why a card can't be played, then its rule", () => {
    const s = battle();
    s.sides.player.hand = [{ uid: 700, unit: "artillery" }];
    s.sides.player.power = 2;
    expect(read(s, { kind: "card", uid: 700 })).toBe(
      `Artillery: Needs 5 power. ${UNITS.artillery.rule}`
    );
  });

  it("gives a ready mech's rule, not only where to tap", () => {
    const s = battle({ 0: mech("lancer") }, { 0: mech("scout") });
    expect(read(s, { kind: "mech", slot: 0 })).toBe(
      `Lancer: ${UNITS.lancer.rule}`
    );
  });

  it("says a Strider that fired has fired, though it can still step", () => {
    const s = battle(
      { 0: mech("strider", { hasAttacked: true }) },
      { 0: mech("scout") }
    );
    expect(read(s, { kind: "mech", slot: 0 })).toMatch(
      /^Strider: Fired\. It can still step\./
    );
  });

  it("puts what is wrong with a mech before its rule", () => {
    const s = battle({ 0: mech("cathedral", { jammed: true }) });
    expect(read(s, { kind: "inspect", side: "player", slot: 0 })).toBe(
      `Cathedral: Jammed for a turn. ${UNITS.cathedral.rule}`
    );
  });

  it("fits every plain card in a phone's two lines", () => {
    for (const { name, rule } of [
      ...Object.values(UNITS),
      ...Object.values(ORDERS),
    ]) {
      expect(`${name}: ${rule}`.length).toBeLessThanOrEqual(112);
    }
  });
});

describe("the enemy's turn", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const theirTurn = () => {
    const s = battle(
      { 0: mech("lancer") },
      { 1: mech("brawler", { revealed: true, deployedThisTurn: true }) },
      "enemy"
    );
    s.sides.enemy.hand = [
      { uid: 800, unit: "militia" },
      { uid: 801, unit: "militia" },
    ];
    s.sides.enemy.power = 2;
    return s;
  };

  it("reads what you tap and keeps its pace", () => {
    const s = theirTurn();
    const last = show(s);
    fireEvent.click(screen.getByTestId("hp-slot-enemy-1"));
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      `Brawler: ${UNITS.brawler.rule}`
    );
    fireEvent.click(screen.getByTestId("hp-slot-player-0"));
    expect(screen.getByTestId("hp-info")).toHaveTextContent(/^Lancer: /);
    act(() => jest.advanceTimersByTime(400));
    expect(last()).toBe(s);
  });

  it("speeds up from the turn button, not from a double tap on End turn", () => {
    const s = theirTurn();
    s.active = "player";
    const last = show(s);
    fireEvent.click(screen.getByTestId("hp-end-turn"));
    const ended = last();
    expect(ended.active).toBe("enemy");
    fireEvent.click(screen.getByTestId("hp-speed-up"));
    expect(screen.getByTestId("hp-speed-up")).toBeEnabled();
    act(() => jest.advanceTimersByTime(650));
    fireEvent.click(screen.getByTestId("hp-speed-up"));
    expect(screen.getByTestId("hp-speed-up")).toBeDisabled();
    act(() => jest.advanceTimersByTime(80));
    expect(last()).not.toBe(ended);
  });
});

it("calls your Walker by its name", () => {
  show(battle(), "Big Dorothy");
  expect(screen.getByTestId("hp-walker-player")).toHaveAccessibleName(
    /^Big Dorothy: /
  );
});
