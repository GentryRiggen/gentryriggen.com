import {
  actsBefore,
  decodeActions,
  encodeAction,
  MAX_ACTIONS_CHARS,
  withAction,
} from "../codec";

describe("the action codec", () => {
  it.each([
    "X",
    "D0",
    "D0z9",
    "A6w",
    "E E",
    "e",
    "V3",
    "O01d",
    "<script>",
    "E\n",
  ])("refuses %j", (text) => {
    expect(decodeActions(text)).toBeNull();
  });

  it("refuses what isn't a string, and anything too long", () => {
    expect(decodeActions(null)).toBeNull();
    expect(decodeActions(["E"])).toBeNull();
    expect(decodeActions("E".repeat(MAX_ACTIONS_CHARS + 1))).toBeNull();
    expect(decodeActions("E".repeat(MAX_ACTIONS_CHARS))).toHaveLength(
      MAX_ACTIONS_CHARS
    );
    expect(decodeActions("")).toEqual([]);
  });

  it("won't write a uid or slot it can't read back", () => {
    expect(encodeAction({ type: "deploy", card: 36 * 36, slot: 0 })).toBeNull();
    expect(encodeAction({ type: "deploy", card: -1, slot: 0 })).toBeNull();
    expect(encodeAction({ type: "gun", slot: 6 as never })).toBeNull();
    expect(encodeAction({ type: "overdrive", lane: 3 as never })).toBeNull();
  });

  it("stops keeping moves past the cap, or after one it can't write", () => {
    const full = "E".repeat(MAX_ACTIONS_CHARS);
    expect(withAction(full, { type: "end" })).toBeUndefined();
    expect(withAction("E", { type: "gun", slot: 9 as never })).toBeUndefined();
    expect(withAction(undefined, { type: "end" })).toBeUndefined();
    expect(withAction("", { type: "end" })).toBe("E");
  });

  it("cuts back to the start of your turn in a round", () => {
    const acts = "D0a0EA0wEG1EM01E";
    expect(actsBefore(acts, 1)).toBe("");
    expect(actsBefore(acts, 2)).toBe("D0a0EA0wE");
    expect(actsBefore(acts, 3)).toBe(acts);
    expect(actsBefore(acts, 4)).toBeUndefined();
    expect(actsBefore(undefined, 2)).toBeUndefined();
  });
});
