import {
  type Bundle,
  bundleText,
  isSameGame,
  isUntouched,
  progressOf,
} from "@/lib/account/cloudGame";
import { MAX_DATA } from "@/lib/account/cloudSave";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { adoptKey } from "@/lib/account/keys";
import { emptySave, hatch, settle } from "../actions";
import { FLAMELINGS_CLOUD, mergeFlamelings } from "../cloudSave";
import { FLAMELINGS_AUTH_KEY } from "../online/client";
import { SAVE_KEY, loadSaveResult, writeSave } from "../save";
import { useFlamelings } from "../store";
import { LOCK_KEY } from "../tabLock";
import { MAX_FRIENDS, SAVE_SCHEMA, type SaveData } from "../types";

const NOW = new Date(2026, 10, 16, 12).getTime();
const HOUR = 3_600_000;
const look = { colour: "sky", shape: "drop", eyes: "wide" } as const;

const oneEgg = (name = "Sparky"): SaveData =>
  hatch(emptySave(NOW), { id: "a", name, look, now: NOW });

const bundleOf = (save: SaveData, auth?: string): Bundle => ({
  [SAVE_KEY]: JSON.stringify(save),
  ...(auth === undefined ? {} : { [FLAMELINGS_AUTH_KEY]: auth }),
});

const withLevel = (save: SaveData, level: number): SaveData => ({
  ...save,
  pets: save.pets.map((pet) => ({ ...pet, level })),
});

describe("FLAMELINGS_CLOUD", () => {
  it("bundles the shelf and the friend cards' anonymous account, nothing else", () => {
    expect(FLAMELINGS_CLOUD.slug).toBe("flamelings");
    expect(FLAMELINGS_CLOUD.keys).toEqual(["flamelings:v1", "flamelings:auth"]);
    expect(FLAMELINGS_CLOUD.keys).not.toContain(LOCK_KEY);
  });

  it("takes an old save and the same save as this build writes it for one game", () => {
    // Before care was counted (1.2): no care, form or collection, schema 1.
    const pet = withLevel(oneEgg(), 4).pets[0] as unknown as Record<
      string,
      unknown
    >;
    const oldPet: Record<string, unknown> = { ...pet };
    delete oldPet.care;
    delete oldPet.careCredit;
    delete oldPet.form;
    const old = JSON.stringify({
      v: 1,
      schema: 1,
      pets: [oldPet],
      memorial: [],
      updatedAt: NOW,
    });
    const storage = new Map<string, string>([[SAVE_KEY, old]]);
    const store = {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => void storage.set(k, v),
    };
    const loaded = loadSaveResult(NOW, store);
    writeSave(loaded.save, store);
    const migrated = storage.get(SAVE_KEY) ?? "";
    expect(migrated).not.toBe(old);
    expect(
      isSameGame(
        FLAMELINGS_CLOUD,
        { [SAVE_KEY]: old },
        { [SAVE_KEY]: migrated }
      )
    ).toBe(true);
  });

  it("is the same game after time alone has passed", () => {
    const save = oneEgg();
    const later = settle(save, NOW + HOUR).save;
    expect(later.pets[0].fuel).toBeLessThan(save.pets[0].fuel);
    expect(isSameGame(FLAMELINGS_CLOUD, bundleOf(save), bundleOf(later))).toBe(
      true
    );
  });

  it("is a different game after the pet grew", () => {
    const save = oneEgg();
    expect(
      isSameGame(FLAMELINGS_CLOUD, bundleOf(save), bundleOf(withLevel(save, 2)))
    ).toBe(false);
  });

  it("never counts the anonymous account as a change", () => {
    const save = oneEgg();
    expect(
      isSameGame(
        FLAMELINGS_CLOUD,
        bundleOf(save, '{"refreshToken":"one"}'),
        bundleOf(save, '{"refreshToken":"two"}')
      )
    ).toBe(true);
    const normalized = JSON.stringify(
      FLAMELINGS_CLOUD.normalize?.(bundleOf(save, '{"refreshToken":"one"}'))
    );
    expect(normalized).not.toContain("refreshToken");
  });

  it("is untouched with no save or an empty shelf, not with a pet or a memory", () => {
    expect(isUntouched(FLAMELINGS_CLOUD, {})).toBe(true);
    expect(isUntouched(FLAMELINGS_CLOUD, bundleOf(emptySave(NOW)))).toBe(true);
    expect(isUntouched(FLAMELINGS_CLOUD, { [FLAMELINGS_AUTH_KEY]: "{}" })).toBe(
      true
    );
    expect(isUntouched(FLAMELINGS_CLOUD, bundleOf(oneEgg()))).toBe(false);
    const gone = settle(
      {
        ...oneEgg(),
        pets: [{ ...oneEgg().pets[0], state: "ember", emberAt: NOW }],
      },
      NOW + 6 * 24 * HOUR
    ).save;
    expect(gone.pets).toHaveLength(0);
    expect(gone.memorial).toHaveLength(1);
    expect(isUntouched(FLAMELINGS_CLOUD, bundleOf(gone))).toBe(false);
    expect(isUntouched(FLAMELINGS_CLOUD, { [SAVE_KEY]: "{broken" })).toBe(
      false
    );
  });

  it("puts the shelf with more grown pets further on", () => {
    const one = oneEgg();
    const two = hatch(one, { id: "b", name: "Blaze", look, now: NOW });
    const p = (s: SaveData) => progressOf(FLAMELINGS_CLOUD, bundleOf(s));
    expect(p(emptySave(NOW))).toBe(0);
    expect(p(one)).toBeLessThan(p(withLevel(one, 3)));
    expect(p(withLevel(one, 3))).toBeLessThan(p(withLevel(two, 3)));
  });

  it("knows a save from a newer build", () => {
    const newer = { ...oneEgg(), schema: SAVE_SCHEMA + 1 };
    expect(FLAMELINGS_CLOUD.isNewer?.(bundleOf(newer))).toBe(true);
    expect(FLAMELINGS_CLOUD.isNewer?.(bundleOf(oneEgg()))).toBe(false);
  });

  it("fits a full shelf with a long Memory Grove well under the cap", () => {
    let save = emptySave(NOW);
    for (let i = 0; i < 8; i += 1)
      save = hatch(save, {
        id: `pet-${i}`,
        name: "Twelve chars",
        look,
        now: NOW,
      });
    const card = {
      look: { ...look, hat: "crown", face: "specs", neck: "scarf" },
      level: 30,
      stage: "blaze",
      form: "none",
      nameId: 1,
    };
    // Every pet with a full friends list, and 200 pets in the Memory Grove.
    const big = {
      ...save,
      pets: save.pets.map((pet) => ({
        ...pet,
        online: {
          code: "ABCD2345",
          nameId: 1,
          friends: Array.from({ length: MAX_FRIENDS }, (_, n) => ({
            code: `ABCD${String(n).padStart(4, "2")}`,
            card,
          })),
          played: {},
        },
      })),
      memorial: Array.from({ length: 200 }, (_, n) => ({
        id: `gone-${n}`,
        name: "Twelve chars",
        look,
        worn: { hat: null, face: null, neck: null },
        level: 40,
        form: null,
        daysLived: 300,
        bornAt: NOW,
        outAt: NOW,
      })),
    };
    const text = bundleText(FLAMELINGS_CLOUD, {
      [SAVE_KEY]: JSON.stringify(big),
      [FLAMELINGS_AUTH_KEY]: "x".repeat(2000),
    });
    expect(text.length).toBeLessThan(MAX_DATA / 4);
  });
});

describe("a game taken from the account", () => {
  beforeEach(() => window.localStorage.clear());
  const fresh = (name: string): SaveData =>
    hatch(emptySave(Date.now()), { id: "a", name, look, now: Date.now() });

  it("is written before the shelf is read, by the tab that plays", () => {
    const mine = fresh("Mine");
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(mine));
    const theirs = fresh("Theirs");
    adoptOnDevice(FLAMELINGS_CLOUD, bundleOf(theirs, "their-auth"), Date.now());
    // The old page saves its stale shelf as it goes.
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(mine));
    window.localStorage.setItem(FLAMELINGS_AUTH_KEY, "my-auth");

    useFlamelings.getState().init();

    expect(useFlamelings.getState().locked).toBe(false);
    expect(useFlamelings.getState().save.pets[0].name).toBe("Theirs");
    expect(window.localStorage.getItem(FLAMELINGS_AUTH_KEY)).toBe("their-auth");
    expect(window.localStorage.getItem(adoptKey("flamelings"))).toBeNull();
  });

  it("is left for the playing tab when another tab holds the lock", () => {
    window.localStorage.setItem(
      LOCK_KEY,
      JSON.stringify({ id: "other-tab", at: Date.now() })
    );
    adoptOnDevice(FLAMELINGS_CLOUD, bundleOf(fresh("Theirs")), Date.now());

    useFlamelings.getState().init();

    expect(useFlamelings.getState().locked).toBe(true);
    expect(window.localStorage.getItem(adoptKey("flamelings"))).not.toBeNull();
  });
});

describe("two shelves joined", () => {
  const twoPets = (): SaveData =>
    hatch(oneEgg(), { id: "b", name: "Bea", look, now: NOW });
  const petsIn = (bundle: Bundle | null) =>
    (JSON.parse(bundle![SAVE_KEY]) as SaveData).pets.map((p) => [
      p.id,
      p.level,
    ]);

  it("keeps every pet from both, the one further on when both have it", () => {
    const here = withLevel(twoPets(), 3);
    const there = hatch(withLevel(oneEgg(), 5), {
      id: "c",
      name: "Cog",
      look,
      now: NOW,
    });
    const merged = mergeFlamelings(
      bundleOf(here, "mine"),
      bundleOf(there, "theirs")
    );
    expect(petsIn(merged).sort()).toEqual([
      ["a", 5],
      ["b", 3],
      ["c", 1],
    ]);
    // This device's friend-card account stays.
    expect(merged![FLAMELINGS_AUTH_KEY]).toBe("mine");
    expect(FLAMELINGS_CLOUD.merge).toBe(mergeFlamelings);
  });

  it("gives up when the pets don't fit one shelf", () => {
    let many = emptySave(NOW);
    for (let i = 0; i < 8; i += 1)
      many = hatch(many, { id: `m${i}`, name: "M", look, now: NOW });
    expect(mergeFlamelings(bundleOf(many), bundleOf(oneEgg()))).toBeNull();
  });
});
