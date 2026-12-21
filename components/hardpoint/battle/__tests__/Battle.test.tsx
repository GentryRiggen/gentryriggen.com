import { act, fireEvent, render, screen } from "@testing-library/react";
import { newBattle } from "@/lib/hardpoint/battle/engine";
import { battle, mech } from "@/lib/hardpoint/battle/testing/fixtures";
import { COMMANDERS } from "@/lib/hardpoint/commander/commanders";
import { tellFor } from "@/lib/hardpoint/commander/tells";
import type {
  BattleState,
  CardId,
  FactionId,
} from "@/lib/hardpoint/battle/types";
import Battle, { gunState } from "../Battle";

describe("Battle", () => {
  it("deploys a tapped card into a ringed empty slot, ready next turn", () => {
    const cheap: CardId[] = ["scout", "decoy", "brawler", "lancer"];
    render(
      <Battle
        initial={newBattle(7, {
          decks: { player: [...cheap, ...cheap] },
          // No Hot Start: a Scout waits a turn.
          factions: { player: null, enemy: null },
        })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    const ones = screen
      .getAllByRole("button", { name: /costs 1/ })
      .filter((b) => !/not enough/.test(b.getAttribute("aria-label") ?? ""));
    expect(ones.length).toBeGreaterThan(0);
    fireEvent.click(ones[0]);
    const slot = screen.getByTestId("hp-slot-player-0");
    expect(slot.className).toContain("hp-target");
    fireEvent.click(slot);
    const placed = screen.getByTestId("hp-slot-player-0");
    expect(placed).toHaveAccessibleName(/front left, (scout|holo decoy)/i);
    expect(screen.getByTestId("hp-power")).toHaveAccessibleName("Power 1 of 2");
    // A Scout shows it fires next turn; a Decoy never fires.
    const isScout = /scout/i.test(placed.getAttribute("aria-label") ?? "");
    expect(screen.queryByTestId("hp-waking-0") !== null).toBe(isScout);
    expect(placed.querySelector(".grayscale-\\[60\\%\\]")).toBeNull();
  });

  it("names the commander on their Walker", () => {
    render(
      <Battle
        initial={newBattle(7)}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.getByTestId("hp-walker-enemy")).toHaveAccessibleName(
      /Sergeant Brix: 16 of 16 hull/
    );
  });
});

describe("Battle: Overdrive (0.30.0)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const show = (
    faction: FactionId,
    mine: Parameters<typeof battle>[0],
    theirs: Parameters<typeof battle>[1],
    patch: (s: BattleState) => void = () => {}
  ) => {
    const s = battle(mine, theirs);
    s.sides.player.faction = faction;
    s.sides.enemy.faction = "brass";
    s.sides.player.walker = 8;
    patch(s);
    let last = s;
    render(
      <Battle
        initial={s}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        onState={(next) => {
          last = next;
        }}
      />
    );
    return () => last;
  };

  it("isn't there above half hull", () => {
    show("brass", {}, {}, (s) => {
      s.sides.player.walker = s.sides.player.walkerMax;
    });
    expect(screen.queryByTestId("hp-overdrive")).toBeNull();
    expect(screen.queryByTestId("hp-overdrive-enemy")).toBeNull();
  });

  it("is a labelled button by End turn when ready", () => {
    show("quiet", {}, {});
    const button = screen.getByTestId("hp-overdrive");
    expect(button).toHaveTextContent(/Overdrive.*Lights Out/i);
    expect(button).toHaveAttribute("data-state", "closed");
    expect(button).toHaveAttribute("aria-pressed", "false");
    // It sits with End turn, not on your portrait.
    expect(button.parentElement).toContainElement(
      screen.getByTestId("hp-end-turn")
    );
    expect(screen.getByTestId("hp-own-leader")).not.toContainElement(button);
  });

  it("Hammerfall: reads its rule, then comes down on the lane you tap", () => {
    const state = show("brass", {}, { 0: mech("brawler"), 1: mech("brawler") });
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "aim"
    );
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      /^Hammerfall: .*Tap a lane\.$/
    );
    expect(screen.getByTestId("hp-lane-target-enemy-0")).toBeInTheDocument();
    expect(screen.queryByTestId("hp-overdrive-moment")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-slot-enemy-0"));
    expect(screen.getByTestId("hp-overdrive-moment")).toHaveTextContent(
      /Hammerfall.*Your Walker/
    );
    expect(state().sides.player.overdriveUsed).toBe(true);
    expect(screen.queryByTestId("hp-overdrive")).toBeNull();
    const hull = () =>
      screen.getByTestId("hp-slot-enemy-0").getAttribute("aria-label");
    // The board waits for the blow; a tap skips to it.
    expect(hull()).toMatch(/cloaked/);
    fireEvent.click(screen.getByTestId("hp-overdrive-moment"));
    expect(screen.queryByTestId("hp-overdrive-moment")).toBeNull();
    expect(hull()).not.toMatch(/cloaked/);
  });

  it("one tap reads it; Use <name> on the next tap uses it", () => {
    const state = show("quiet", { 0: mech("brawler", { revealed: true }) }, {});
    const button = () => screen.getByTestId("hp-overdrive");
    fireEvent.click(button());
    expect(state().sides.player.overdriveUsed).toBeFalsy();
    expect(button()).toHaveAttribute("data-state", "confirm");
    expect(button()).toHaveTextContent("Use Lights Out");
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      /^Lights Out: .*Tap Use to confirm\.$/
    );
    act(() => jest.advanceTimersByTime(500));
    fireEvent.click(button());
    act(() => jest.advanceTimersByTime(3000));
    expect(state().sides.player.overdriveUsed).toBe(true);
    expect(screen.queryByTestId("hp-overdrive-moment")).toBeNull();
    expect(state().sides.player.board[0]?.dark).toBe(true);
    expect(screen.getByTestId("hp-slot-player-0")).toHaveTextContent(/Unseen/);
  });

  it("a quick double tap never uses it", () => {
    const state = show("quiet", { 0: mech("brawler", { revealed: true }) }, {});
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(state().sides.player.overdriveUsed).toBeFalsy();
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "confirm"
    );
  });

  it("Cancel in End turn's place puts it away, and End turn comes back", () => {
    const state = show("quiet", { 0: mech("brawler", { revealed: true }) }, {});
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(screen.queryByTestId("hp-end-turn")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-overdrive-cancel"));
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "closed"
    );
    expect(screen.queryByTestId("hp-overdrive-cancel")).toBeNull();
    expect(screen.getByTestId("hp-end-turn")).toBeEnabled();
    expect(state().sides.player.overdriveUsed).toBeFalsy();
    expect(state().active).toBe("player");
    // A tap elsewhere puts it away too.
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    fireEvent.click(screen.getByTestId("hp-battle"));
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
  });

  it("opened on their turn, it is put away when yours starts", () => {
    const state = show(
      "quiet",
      { 0: mech("brawler", { revealed: true }) },
      {},
      (s) => {
        s.active = "enemy";
      }
    );
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "read"
    );
    // Their moves, one timer at a time, until it's your turn.
    for (let i = 0; i < 60 && state().active === "enemy"; i += 1) {
      act(() => jest.advanceTimersByTime(1000));
    }
    expect(state().active).toBe("player");
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "closed"
    );
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(state().sides.player.overdriveUsed).toBeFalsy();
  });

  it("with nothing for it to do, it only reads", () => {
    const state = show("quiet", {}, {});
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "read"
    );
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      /Nothing for it to do right now\.$/
    );
    act(() => jest.advanceTimersByTime(500));
    fireEvent.click(screen.getByTestId("hp-overdrive"));
    expect(state().sides.player.overdriveUsed).toBeFalsy();
    expect(screen.getByTestId("hp-overdrive")).toHaveAttribute(
      "data-state",
      "closed"
    );
  });

  it("shows theirs is ready, and reads it when tapped", () => {
    show("quiet", {}, {}, (s) => {
      s.sides.enemy.walker = 4;
    });
    fireEvent.click(screen.getByTestId("hp-overdrive-enemy"));
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      /^Their Hammerfall: /
    );
  });
});

describe("Battle: a played order", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("shows on the line between the sides and reads out in the info line", () => {
    render(
      <Battle
        initial={newBattle(7, {
          decks: { player: Array<CardId>(15).fill("scan") },
        })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getAllByTestId("hp-hand-scan")[0]);
    fireEvent.click(screen.getByTestId("hp-slot-enemy-1"));
    const played = screen.getByTestId("hp-played");
    expect(played).toHaveAttribute("data-side", "player");
    expect(played).toHaveTextContent(/You.*Scan/);
    // On the line of light, not over End turn or the hand.
    expect(screen.getByTestId("hp-hand")).not.toContainElement(played);
    expect(played.parentElement?.className).toContain("h-2.5");
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      /^You play Scan: Shows every enemy mech in a lane/
    );
    act(() => jest.advanceTimersByTime(1400));
    expect(screen.queryByTestId("hp-played")).toBeNull();
    expect(screen.getByTestId("hp-info")).not.toHaveTextContent(/You play/);
  });
});

describe("Battle: reading the board", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("holds the enemy's turn while paused", () => {
    const states: string[] = [];
    const { rerender } = render(
      <Battle
        initial={battle({}, {}, "enemy")}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        onState={(s) => states.push(JSON.stringify(s))}
        isPaused
      />
    );
    act(() => jest.advanceTimersByTime(5000));
    expect(new Set(states).size).toBe(1);
    rerender(
      <Battle
        initial={battle({}, {}, "enemy")}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        onState={(s) => states.push(JSON.stringify(s))}
      />
    );
    act(() => jest.advanceTimersByTime(5000));
    expect(new Set(states).size).toBeGreaterThan(1);
  });

  it("shows the Walker gun's state, without nudging", () => {
    const state = battle({}, { 0: mech("brawler", { revealed: true }) });
    render(
      <Battle
        initial={state}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        onPause={() => {}}
      />
    );
    const gun = screen.getByTestId("hp-walker-player-gun");
    expect(gun).toHaveAttribute("data-gun", "available");
    expect(gun.className).not.toMatch(/hp-ready|hp-pulse/);
    expect(screen.getByTestId("hp-end-turn").className).not.toMatch(/hp-pulse/);
    fireEvent.click(gun);
    expect(screen.getByTestId("hp-walker-player-gun")).toHaveAttribute(
      "data-gun",
      "armed"
    );
    fireEvent.click(screen.getByTestId("hp-slot-enemy-0"));
    expect(screen.getByTestId("hp-walker-player-gun")).toHaveAttribute(
      "data-gun",
      "used"
    );
    expect(screen.getByTestId("hp-walker-player-gun")).toHaveTextContent(
      /gun\s*used/i
    );
  });

  it("explains a cloaked enemy card when tapped", () => {
    render(
      <Battle
        initial={battle({}, { 1: mech("lancer") })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("hp-slot-enemy-1"));
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      "Cloaked: a Brawler or a Lancer or a Chain Gun or a Breacher or a Fire Control or a Berserker or a Hotrod or an Ambusher or a Marksman."
    );
  });

  it("tags Artillery as reaching any lane", () => {
    render(
      <Battle
        initial={battle({ 0: mech("artillery") })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(
      screen
        .getByTestId("hp-slot-player-0")
        .querySelector("[data-testid=hp-reach-tag]")
    ).toHaveTextContent("Any lane");
  });

  it("tags a Stalker Hidden and a Drone Bay Any revealed", () => {
    render(
      <Battle
        initial={battle({ 0: mech("stalker"), 4: mech("dronebay") })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    const tag = (slot: number) =>
      screen
        .getByTestId(`hp-slot-player-${slot}`)
        .querySelector("[data-testid=hp-reach-tag]");
    expect(tag(0)).toHaveTextContent("Hidden");
    expect(tag(4)).toHaveTextContent("Any revealed");
  });

  it("shows an enemy's unseen Stalker as an empty slot", () => {
    render(
      <Battle
        initial={battle({}, { 2: mech("stalker"), 1: mech("spotter") })}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.getByTestId("hp-slot-enemy-2")).toHaveAccessibleName(
      "Enemy front right, empty"
    );
    fireEvent.click(screen.getByTestId("hp-slot-enemy-1"));
    // No faction (an old battle): any 2 that can be face-down.
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      "Cloaked: a Spotter or a Strider or a Bulwark or a Mortar or a Scavenger or a Loader or a Sleeper or a Knife."
    );
  });

  it("narrows a face-down card by the enemy's faction", () => {
    render(
      <Battle
        initial={battle({}, { 1: mech("spotter") }, "player", {
          enemy: "overwatch",
        })}
        enemyName="Colonel Harrow"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    fireEvent.click(screen.getByTestId("hp-slot-enemy-1"));
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      "Cloaked: a Spotter."
    );
  });
});

describe("Battle: factions", () => {
  it("each Walker wears its trait badge; tapping one opens the rule", () => {
    render(
      <Battle
        initial={battle({}, {}, "player", {
          player: "overwatch",
          enemy: "brass",
        })}
        enemyName="Major Rook"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.getByTestId("hp-trait-player")).toHaveTextContent(
      "Watchtower"
    );
    expect(screen.getByTestId("hp-trait-enemy")).toHaveTextContent("Dug In");
    expect(screen.queryByTestId("hp-trait-panel-enemy")).toBeNull();
    fireEvent.click(screen.getByTestId("hp-trait-enemy"));
    const panel = screen.getByTestId("hp-trait-panel-enemy");
    expect(panel).toHaveTextContent("Brass Legion");
    expect(panel).toHaveTextContent(/front-row mechs take 1 less/);
    expect(panel).toHaveTextContent(
      /Bulwark, .*Loader, Mortar, Breacher, .*Barrage/
    );
    for (const name of ["Bastion", "Entrench", "Counterfire"]) {
      expect(panel).toHaveTextContent(name);
    }
    expect(screen.getByTestId("hp-trait-enemy")).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByTestId("hp-info")).toHaveTextContent(
      "Their trait, Dug In"
    );
    // Tapping it again closes it; the board never waited on it.
    fireEvent.click(screen.getByTestId("hp-trait-enemy"));
    expect(screen.queryByTestId("hp-trait-panel-enemy")).toBeNull();
  });

  it("Watchtower's gun hits for 2, and your leader stands by your Walker", () => {
    render(
      <Battle
        initial={battle({}, {}, "player", {
          player: "overwatch",
          enemy: "brass",
        })}
        enemyName="Major Rook"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.getByTestId("hp-walker-player-gun")).toHaveTextContent(
      "2 dmg"
    );
    expect(screen.getByTestId("hp-walker-enemy-gun")).toHaveTextContent(
      "1 dmg"
    );
    expect(screen.getByTestId("hp-own-leader")).toHaveAttribute(
      "data-leader",
      "pell"
    );
  });

  it("an old battle with no factions shows no badges and no leader", () => {
    render(
      <Battle
        initial={battle()}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    expect(screen.queryByTestId("hp-trait-player")).toBeNull();
    expect(screen.queryByTestId("hp-trait-enemy")).toBeNull();
    expect(screen.queryByTestId("hp-own-leader")).toBeNull();
  });
});

describe("gunState", () => {
  it("shows each side's gun for that side's own turn", () => {
    const s = battle();
    s.sides.enemy.gunUsed = true;
    // The enemy fired on its turn: on the player's turn it reads "fired",
    // never "used" (it's ready again on the enemy's next turn).
    expect(gunState(s, "enemy")).toBe("fired");
    expect(gunState(s, "player")).toBe("available");
    s.active = "enemy";
    expect(gunState(s, "enemy")).toBe("used");
    s.sides.player.gunUsed = true;
    expect(gunState(s, "player")).toBe("fired");
  });
});

describe("Battle: Legs", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("shows MOVE slots apart from targets, steps, and keeps the mech picked up", () => {
    const state = battle(
      { 0: mech("strider"), 3: mech("scout") },
      { 0: mech("scout", { revealed: true }) }
    );
    render(
      <Battle
        initial={state}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    const from = screen.getByTestId("hp-slot-player-0");
    expect(from.querySelector("[data-testid=hp-legs-badge]")).not.toBeNull();
    fireEvent.click(from);
    // The enemy Scout is an attack target; slot 1 is a step, not a target.
    expect(screen.getByTestId("hp-slot-enemy-0").className).toContain(
      "hp-target"
    );
    const step = screen.getByTestId("hp-slot-player-1");
    expect(step).toHaveTextContent("Move");
    expect(step.className).not.toContain("hp-target");
    // Slot 3 is taken: no step there.
    expect(screen.getByTestId("hp-slot-player-3")).not.toHaveTextContent(
      "Move"
    );
    expect(screen.getByTestId("hp-info")).toHaveTextContent(/^Strider: /);
    fireEvent.click(step);
    const moved = screen.getByTestId("hp-slot-player-1");
    expect(moved).toHaveAccessibleName(/front middle, Strider/);
    expect(screen.getByTestId("hp-slot-player-0")).toHaveAccessibleName(
      /empty/
    );
    // Still picked up: lane 1 is clear, so it can fire at the Walker.
    expect(screen.getByTestId("hp-walker-enemy").className).toContain(
      "hp-target"
    );
    expect(screen.queryByText("Move")).toBeNull();
  });
});

describe("Battle: hidden information", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("never names an unseen enemy Stalker when it fires", () => {
    // Their Stalker sits behind a Decoy; our Scout can't answer past it.
    const state = battle(
      { 0: mech("scout") },
      { 0: mech("decoy"), 3: mech("stalker") },
      "enemy"
    );
    state.sides.enemy.hand = [];
    const { container } = render(
      <Battle
        initial={state}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
      />
    );
    const labels = new Set<string>();
    for (let t = 0; t < 4000; t += 50) {
      act(() => jest.advanceTimersByTime(50));
      container.querySelectorAll("svg text").forEach((el) => {
        labels.add(el.textContent ?? "");
      });
    }
    expect(labels.has("Unseen")).toBe(true);
    expect(labels.has("STALKER")).toBe(false);
  });

  it("shows a line and a banner together without a key clash", () => {
    // Both count their ids from 1: before 0.13.2 the two shared a key
    // and React warned (the dev overlay's "Issues").
    const errors = jest.spyOn(console, "error").mockImplementation(() => {});
    render(
      <Battle
        initial={battle()}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        commander={COMMANDERS[0]}
        forcedLine={{ trigger: "idle", n: 1 }}
      />
    );
    fireEvent.click(screen.getByTestId("hp-end-turn"));
    expect(screen.getByTestId("hp-speech")).toBeInTheDocument();
    expect(screen.getByText("Enemy turn")).toBeInTheDocument();
    const clashes = errors.mock.calls.filter((c) =>
      /same key/.test(String(c[0]))
    );
    errors.mockRestore();
    expect(clashes).toEqual([]);
  });

  it("drops a commander's line and its timers when the page hides", () => {
    const { rerender } = render(
      <Battle
        initial={battle()}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        commander={COMMANDERS[0]}
        forcedLine={{ trigger: "idle", n: 1 }}
      />
    );
    expect(screen.getByTestId("hp-speech")).toBeInTheDocument();
    expect(jest.getTimerCount()).toBeGreaterThan(0);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(screen.queryByTestId("hp-speech")).toBeNull();
    // Nothing left ticking against the hidden page (the bubble's timer too).
    expect(jest.getTimerCount()).toBe(0);
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    rerender(
      <Battle
        initial={battle()}
        enemyName="Sergeant Brix"
        doneLabel="Claim reward"
        onDone={() => {}}
        commander={COMMANDERS[0]}
        forcedLine={{ trigger: "idle", n: 1 }}
      />
    );
    // The same request doesn't speak again after coming back.
    expect(screen.queryByTestId("hp-speech")).toBeNull();
  });
});

describe("Battle: a tell (0.27.0)", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  /** Brix, about to put a Brawler down, in a seed where it shows. */
  function heavyTurn(hasTells: boolean) {
    const state = battle({}, {}, "enemy");
    state.sides.enemy.hand = [{ uid: 500, unit: "brawler" }];
    const brix = COMMANDERS[0];
    const move = { type: "deploy", card: 500, slot: 1 } as const;
    while (!tellFor(brix, state, move)) state.seed += 1;
    const states: BattleState[] = [];
    render(
      <Battle
        initial={state}
        enemyName={brix.name}
        commander={brix}
        doneLabel="Done"
        onDone={() => {}}
        onState={(s) => states.push(s)}
        hasTells={hasTells}
      />
    );
    const isDown = () =>
      states[states.length - 1].sides.enemy.board.some(Boolean);
    const isTelling = () =>
      !!screen.getByTestId("hp-commander-chip").querySelector(".hp-tell");
    return { isDown, isTelling };
  }

  it("moves their portrait and holds the card a beat", () => {
    const { isDown, isTelling } = heavyTurn(true);
    expect(isTelling()).toBe(false);
    act(() => jest.advanceTimersByTime(760));
    expect(isTelling()).toBe(true);
    expect(isDown()).toBe(false);
    act(() => jest.advanceTimersByTime(800));
    expect(isDown()).toBe(true);
  });

  it("never shows when it is off (a drill)", () => {
    const { isDown, isTelling } = heavyTurn(false);
    act(() => jest.advanceTimersByTime(760));
    expect(isTelling()).toBe(false);
    expect(isDown()).toBe(true);
  });
});
