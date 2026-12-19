import { RANK, rankedAt } from "../../ranked/ranks";
import type { SaveData } from "../../save";
import type { BattleFacts } from "../../service/facts";
import { veteranSave } from "../../testing/saves";
import {
  type Contract,
  DAILY_SLOTS,
  TEMPLATES,
  type TemplateId,
  termsOf,
} from "../catalog";
import {
  type DealContext,
  applyFacts,
  canSwap,
  catchUpContracts,
  catchUpState,
  contractPoster,
  contractTitle,
  dealContract,
  swapContract,
} from "../contracts";
import {
  DAY_MS,
  NO_CONTRACTS,
  dayOf,
  heldContracts,
  nextDayAt,
  parseContracts,
  weekEndsAt,
  weekOf,
} from "../state";

/** Thursday 17 December 2026, 15:00 UTC. */
const THU = Date.UTC(2026, 11, 17, 15);
/** Monday 21 December 2026, 00:00 UTC: a new week. */
const MON = Date.UTC(2026, 11, 21);

const ALL: DealContext = {
  unlocked: ["brass", "rattlers", "quiet", "overwatch"],
  hasDuels: true,
  poster: "rattlers",
};

/** A Rattlers Private: contracts open, duels not yet. */
function privateSave(): SaveData {
  const save = veteranSave();
  return {
    ...save,
    career: {
      ...save.career,
      unlocked: ["rattlers"],
      hasEarlyDecks: false,
      ladders: { ...save.career.ladders, rattlers: rankedAt(RANK.private) },
    },
  };
}

const facts = (patch: Partial<BattleFacts> = {}): BattleFacts => ({
  isWin: true,
  mode: "ranked",
  faction: "rattlers",
  foe: "brass",
  kills: 3,
  walker: 12,
  orders: 2,
  mechs: 5,
  hull: 10,
  hullMax: 16,
  chain: 0,
  ...patch,
});

function contract(
  template: TemplateId,
  patch: Partial<Contract> = {}
): Contract {
  const terms = termsOf(template, "daily")!;
  return {
    id: `t-${template}`,
    kind: "daily",
    template,
    faction: null,
    poster: "brass",
    target: terms.target,
    scrap: terms.scrap,
    progress: 0,
    ...patch,
  };
}

describe("contract days and weeks (0.77.0)", () => {
  it("counts UTC days, and weeks from Monday", () => {
    expect(dayOf(THU)).toBe(Math.floor(THU / DAY_MS));
    expect(weekOf(MON)).toBe(weekOf(THU) + 1);
    expect(weekOf(MON - 1)).toBe(weekOf(THU));
    expect(weekEndsAt(THU)).toBe(MON);
    expect(nextDayAt(THU)).toBe(Date.UTC(2026, 11, 18));
  });
});

describe("dealing contracts", () => {
  it("is the same for the same day, slot and swap", () => {
    const a = dealContract("daily", 100, 1, 0, [], ALL);
    expect(dealContract("daily", 100, 1, 0, [], ALL)).toEqual(a);
    const dealt = new Set(
      Array.from({ length: 40 }, (_, d) =>
        dealContract("daily", d, 0, 0, [], ALL)
      ).map((c) => c?.template)
    );
    // Different days deal different work.
    expect(dealt.size).toBeGreaterThan(4);
  });

  it("never deals a template already held", () => {
    const held = TEMPLATES.map((t) => t.id).filter((id) => id !== "orders");
    expect(dealContract("daily", 5, 0, 0, held, ALL)?.template).toBe("orders");
    expect(dealContract("daily", 5, 0, 0, [...held, "orders"], ALL)).toBeNull();
  });

  it("deals only what the save can do", () => {
    const narrow: DealContext = {
      unlocked: ["quiet"],
      hasDuels: false,
      poster: "quiet",
    };
    for (let d = 0; d < 300; d += 1) {
      const c = dealContract("daily", d, d % 3, 0, [], narrow)!;
      expect(c.template).not.toBe("duel");
      if (c.template === "winAs") expect(c.faction).toBe("quiet");
      if (c.template === "winVs") expect(c.faction).not.toBeNull();
      if (c.template !== "winAs" && c.template !== "winVs") {
        expect(c.faction).toBeNull();
      }
    }
  });

  it("deals weeklies only from templates with weekly terms", () => {
    for (let w = 0; w < 100; w += 1) {
      const c = dealContract("weekly", w, 0, 0, [], ALL)!;
      expect(["win", "winAs", "kills", "walker", "clean"]).toContain(
        c.template
      );
      expect(c.target).toBe(termsOf(c.template, "weekly")!.target);
      expect(c.id).toBe(`w${w}`);
    }
  });
});

describe("catching up", () => {
  it("deals nothing until contracts are unlocked", () => {
    const save = veteranSave();
    const recruit = {
      ...save,
      career: {
        ...save.career,
        ladders: { ...save.career.ladders, rattlers: rankedAt(RANK.recruit) },
      },
    };
    expect(catchUpContracts(recruit, THU)).toBe(recruit);
  });

  it("deals three dailies and a weekly on first sight, all different", () => {
    const save = catchUpContracts(privateSave(), THU);
    const { contracts } = save;
    expect(contracts.daily).toHaveLength(DAILY_SLOTS);
    expect(contracts.weekly).not.toBeNull();
    const templates = heldContracts(contracts).map((c) => c.template);
    expect(new Set(templates).size).toBe(templates.length);
    expect(contracts.lastDay).toBe(dayOf(THU));
    expect(contracts.lastWeek).toBe(weekOf(THU));
    // A Private has no duels yet, and plays only the Rattlers.
    expect(templates).not.toContain("duel");
    for (const c of heldContracts(contracts)) {
      if (c.template === "winAs") expect(c.faction).toBe("rattlers");
      expect(c.poster).toBe("rattlers");
    }
    // The same moment again changes nothing.
    expect(catchUpContracts(save, THU + 1000)).toBe(save);
  });

  it("adds one daily a day while fewer than three are held", () => {
    const dealt = catchUpState(NO_CONTRACTS, ALL, THU);
    const two = { ...dealt, daily: dealt.daily.slice(1) };
    const next = catchUpState(two, ALL, THU + DAY_MS);
    expect(next.daily).toHaveLength(3);
    expect(next.daily.slice(0, 2)).toEqual(two.daily);
    // Three days off with one held: back to three, no more.
    const one = { ...dealt, daily: dealt.daily.slice(2) };
    expect(catchUpState(one, ALL, THU + 3 * DAY_MS).daily).toHaveLength(3);
    const away = catchUpState(one, ALL, THU + DAY_MS);
    expect(away.daily).toHaveLength(2);
    // Full: a new day adds nothing but moves the day on.
    const full = catchUpState(dealt, ALL, THU + DAY_MS);
    expect(full.daily).toEqual(dealt.daily);
    expect(full.lastDay).toBe(dealt.lastDay + 1);
  });

  it("replaces the weekly each Monday, finished or not", () => {
    const dealt = catchUpState(NO_CONTRACTS, ALL, THU);
    const half = {
      ...dealt,
      weekly: { ...dealt.weekly!, progress: 1 },
    };
    const monday = catchUpState(half, ALL, MON);
    expect(monday.weekly?.id).toBe(`w${weekOf(MON)}`);
    expect(monday.weekly?.progress).toBe(0);
    const finished = { ...dealt, weekly: null };
    expect(catchUpState(finished, ALL, MON - 1).weekly).toBeNull();
    expect(catchUpState(finished, ALL, MON).weekly).not.toBeNull();
  });

  it("changes nothing when the clock is set back", () => {
    const dealt = catchUpState(NO_CONTRACTS, ALL, MON);
    const two = { ...dealt, daily: dealt.daily.slice(1) };
    expect(catchUpState(two, ALL, THU)).toBe(two);
  });
});

describe("swapping", () => {
  it("swaps a daily once a UTC day, for a template not held", () => {
    const save = catchUpContracts(privateSave(), THU);
    const [first] = save.contracts.daily;
    expect(canSwap(save.contracts, THU)).toBe(true);
    const swapped = swapContract(save, first.id, THU);
    const held = heldContracts(save.contracts).map((c) => c.template);
    const fresh = swapped.contracts.daily[0];
    expect(held).not.toContain(fresh.template);
    expect(fresh.id).not.toBe(first.id);
    expect(swapped.contracts.daily.slice(1)).toEqual(
      save.contracts.daily.slice(1)
    );
    expect(swapped.contracts.swapDay).toBe(dayOf(THU));
    // Again today: no.
    expect(canSwap(swapped.contracts, THU)).toBe(false);
    expect(swapContract(swapped, fresh.id, THU)).toBe(swapped);
    // Tomorrow: yes.
    expect(canSwap(swapped.contracts, THU + DAY_MS)).toBe(true);
  });

  it("never swaps the weekly or a contract not held", () => {
    const save = catchUpContracts(privateSave(), THU);
    expect(swapContract(save, save.contracts.weekly!.id, THU)).toBe(save);
    expect(swapContract(save, "nope", THU)).toBe(save);
  });
});

describe("a battle's facts on contracts", () => {
  const state = (...daily: Contract[]) => ({ ...NO_CONTRACTS, daily });

  it("moves each template by what it counts", () => {
    const step = (c: Contract, f: BattleFacts) => {
      const { ticks } = applyFacts(state({ ...c, target: 99 }), f);
      return ticks[0]?.progress ?? 0;
    };
    const win = facts();
    const loss = facts({ isWin: false });
    expect(step(contract("win"), win)).toBe(1);
    expect(step(contract("win"), loss)).toBe(0);
    const as = contract("winAs", { faction: "rattlers" });
    expect(step(as, win)).toBe(1);
    expect(step({ ...as, faction: "quiet" }, win)).toBe(0);
    const vs = contract("winVs", { faction: "brass" });
    expect(step(vs, win)).toBe(1);
    expect(step(vs, loss)).toBe(0);
    expect(step({ ...vs, faction: "quiet" }, win)).toBe(0);
    expect(step(contract("fight"), loss)).toBe(1);
    expect(step(contract("kills"), loss)).toBe(3);
    expect(step(contract("walker"), loss)).toBe(12);
    expect(step(contract("orders"), loss)).toBe(2);
    expect(step(contract("mechs"), loss)).toBe(5);
    expect(step(contract("clean"), win)).toBe(1);
    expect(step(contract("clean"), facts({ hull: 8 }))).toBe(1);
    expect(step(contract("clean"), facts({ hull: 7 }))).toBe(0);
    expect(step(contract("clean"), facts({ isWin: false }))).toBe(0);
    expect(step(contract("chain"), facts({ chain: 2 }))).toBe(0);
    expect(step(contract("chain"), facts({ chain: 3 }))).toBe(1);
    expect(step(contract("duel"), win)).toBe(0);
    expect(step(contract("duel"), facts({ mode: "duel" }))).toBe(1);
    expect(step(contract("duel"), facts({ mode: "duel", isWin: false }))).toBe(
      0
    );
  });

  it("pays a finished contract at once and removes it", () => {
    const kills = contract("kills", { progress: 8 });
    const win = contract("win");
    const weekly: Contract = {
      ...contract("walker"),
      id: "w1",
      kind: "weekly",
      target: 150,
      scrap: 80,
      progress: 140,
    };
    const before = { ...state(kills, win), weekly, done: 4 };
    const { contracts, ticks, scrap } = applyFacts(before, facts());
    expect(scrap).toBe(20 + 80);
    expect(contracts.daily).toEqual([{ ...win, progress: 1 }]);
    expect(contracts.weekly).toBeNull();
    expect(contracts.done).toBe(6);
    expect(ticks).toEqual([
      {
        id: "w1",
        title: "Deal 150 damage to enemy Walkers",
        before: 140,
        progress: 150,
        target: 150,
        done: true,
        scrap: 80,
      },
      {
        id: kills.id,
        title: "Destroy 10 enemy mechs",
        before: 8,
        progress: 10,
        target: 10,
        done: true,
        scrap: 20,
      },
      {
        id: win.id,
        title: "Win 2 battles",
        before: 0,
        progress: 1,
        target: 2,
        done: false,
        scrap: 20,
      },
    ]);
  });

  it("returns the same state when nothing moved", () => {
    const before = state(contract("duel"));
    expect(applyFacts(before, facts()).contracts).toBe(before);
  });
});

describe("contract words and posters", () => {
  it("reads plainly", () => {
    const title = (t: TemplateId, patch: Partial<Contract> = {}) =>
      contractTitle(contract(t, patch));
    expect(title("win")).toBe("Win 2 battles");
    expect(title("winAs", { faction: "quiet" })).toBe(
      "Win 2 battles as The Quiet"
    );
    expect(title("winVs", { faction: "brass" })).toBe("Beat Brass Legion once");
    expect(title("winVs", { faction: "brass", target: 3 })).toBe(
      "Beat Brass Legion 3 times"
    );
    expect(title("fight")).toBe("Finish 3 battles");
    expect(title("kills")).toBe("Destroy 10 enemy mechs");
    expect(title("walker")).toBe("Deal 30 damage to enemy Walkers");
    expect(title("orders")).toBe("Play 8 orders");
    expect(title("mechs")).toBe("Put down 15 mechs");
    expect(title("clean")).toBe("Win with your Walker at half hull or more");
    expect(title("clean", { target: 3 })).toBe(
      "Win 3 battles with your Walker at half hull or more"
    );
    expect(title("chain")).toBe("Make a chain of 3 or more");
    expect(title("duel")).toBe("Win a duel");
    for (const t of TEMPLATES) {
      expect(title(t.id, { faction: "brass" })).not.toMatch(/[!{}]/);
    }
  });

  it("is posted by the faction's leader, else the one you fought for", () => {
    const save = privateSave();
    const as = contract("winAs", { faction: "quiet", poster: "brass" });
    expect(contractPoster(as, save).faction).toBe("quiet");
    expect(contractPoster(contract("kills"), save).faction).toBe("brass");
    const unposted = contract("kills", { poster: null });
    expect(contractPoster(unposted, save).faction).toBe("rattlers");
  });
});

describe("stored contracts", () => {
  it("come back as they were", () => {
    const save = catchUpContracts(privateSave(), THU);
    const stored = JSON.parse(JSON.stringify(save.contracts));
    expect(parseContracts(stored)).toEqual(save.contracts);
  });

  it("are salvaged field by field", () => {
    const good = contract("kills", { progress: 4 });
    const parsed = parseContracts({
      daily: [
        good,
        { ...good, id: "again" },
        { ...contract("win"), target: 1, scrap: 9999, progress: 50 },
        { ...contract("winAs"), faction: null },
        { ...contract("orders"), template: "nope" },
        "junk",
        contract("mechs"),
        contract("fight"),
      ],
      weekly: { ...contract("orders"), kind: "weekly" },
      lastDay: "yesterday",
      lastWeek: 2900,
      swapDay: -7,
      done: 3,
    });
    expect(parsed.daily.map((c) => c.template)).toEqual([
      "kills",
      "win",
      "mechs",
    ]);
    // Pay and targets are the catalog's, progress stays short of done.
    expect(parsed.daily[1]).toMatchObject({
      target: 2,
      scrap: 20,
      progress: 0,
    });
    expect(parsed.daily[0].progress).toBe(4);
    // Orders has no weekly terms.
    expect(parsed.weekly).toBeNull();
    expect(parsed).toMatchObject({
      lastDay: -1,
      lastWeek: 2900,
      swapDay: -1,
      done: 3,
    });
    expect(parseContracts(null)).toEqual(NO_CONTRACTS);
  });
});
