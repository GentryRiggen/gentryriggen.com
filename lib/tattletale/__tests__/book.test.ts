import {
  CHAPTERS,
  fooledAs,
  joinStars,
  PHOTO_PAGES,
  photoPage,
  starPage,
  pageFrom,
  starsFrom,
} from "../book";
import { join, newSave, parseSave } from "../save";
import type { Round, RoundEvent } from "../types";

/** A round that is only its log and how it ended: all that is read of it. */
const round = (
  events: readonly object[],
  rest: Partial<Pick<Round, "ending" | "wasFound">> = {}
) =>
  ({
    ending: "never",
    wasFound: false,
    ...rest,
    log: events.map((event, i) => ({ t: i, event: event as RoundEvent })),
  }) as unknown as Round;
const be = (kind: string | null) => ({ is: "fold", kind });
const pass = { is: "pass" };
const gasp = { is: "gasp" };

test("every place has its things, and no two share a page", () => {
  expect(CHAPTERS.map((c) => c.id)).toEqual(
    expect.arrayContaining(["house", "boat", "gran"])
  );
  for (const c of CHAPTERS) expect(c.kinds.length).toBeGreaterThan(9);
  expect(new Set(PHOTO_PAGES).size).toBe(PHOTO_PAGES.length);
});

test("a photo finds its stars: her living room's came first", () => {
  expect(photoPage("gran", "teapot")).toBe("teapot");
  for (const { id, kinds } of CHAPTERS)
    for (const k of kinds)
      expect(pageFrom(photoPage(id, k))).toBe(starPage(id, k));
});

test("stars are for what fooled her", () => {
  // She never came near.
  expect(fooledAs(round([be("lamp")]))).toBeNull();
  // Only hiding, as yourself.
  expect(fooledAs(round([{ is: "hid" }, pass]))).toBeNull();
  expect(fooledAs(round([be("lamp"), pass]))).toEqual({
    kind: "lamp",
    t: 1,
    stars: 4,
  });
  const used = { is: "used", isKid: true };
  expect(fooledAs(round([be("lamp"), used], { ending: "home" }))?.stars).toBe(
    5
  );
});

test("found as that, it didn't fool her after all", () => {
  expect(fooledAs(round([be("lamp"), pass, gasp]))).toBeNull();
  // But what you were before did.
  const now = round([be("vase"), pass, be("lamp"), gasp], {
    ending: "caught",
    wasFound: true,
  });
  expect(fooledAs(now)).toEqual({ kind: "vase", t: 1, stars: 3 });
});

test("what can't be read is left out, and a later place is kept", () => {
  expect(starsFrom("hm")).toEqual({});
  expect(starsFrom([5])).toEqual({});
  expect(
    starsFrom({
      "house/lamp": 4,
      "museum/bone": 2,
      "house/vase": 99,
      "house/duck": 0,
      "house/can": "5",
      "../x": 3,
      __proto__: 3,
    })
  ).toEqual({ "house/lamp": 4, "museum/bone": 2, "house/vase": 5 });
});

test("two devices lose nothing, and an older save has an empty album", () => {
  const a = { "house/lamp": 4, "house/duck": 3 };
  const b = { "house/lamp": 2, "boat/rope": 5 };
  const both = { "house/lamp": 4, "house/duck": 3, "boat/rope": 5 };
  expect(joinStars(a, b)).toEqual(both);
  const mine = { ...newSave(), stars: a };
  const theirs = { ...newSave(), stars: b };
  expect(join(mine, theirs).stars).toEqual(both);
  expect(parseSave(JSON.stringify(mine))!.stars).toEqual(a);
  const old = { ...newSave(), stars: undefined };
  expect(parseSave(JSON.stringify(old))!.stars).toEqual({});
});
