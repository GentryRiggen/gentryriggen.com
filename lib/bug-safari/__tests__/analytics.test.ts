import { GAME_EVENTS, isValidGameProps } from "@/lib/analytics/gameEvents";
import { TRICK_IDS } from "../tricks";
import { trackDone, trackFound, trackOpen } from "../analytics";
import { BABY_IDS } from "../babies";
import { BUG_IDS, PLACE_IDS } from "../bugs";

const trackGame = jest.fn();
jest.mock("@/lib/analytics/trackGame", () => ({
  trackGame: (...args: unknown[]) => trackGame(...args),
}));
beforeEach(() => trackGame.mockClear());

it("lists the game's own bugs, places and babies", () => {
  expect(GAME_EVENTS.bs_found.props.bug.values).toEqual(BUG_IDS);
  expect(GAME_EVENTS.bs_found.props.kinds.max).toBe(BUG_IDS.length);
  // Every place and every trick, and nothing that isn't in the game.
  expect([...GAME_EVENTS.bs_open.props.where.values].sort()).toEqual(
    [
      ...PLACE_IDS,
      ...TRICK_IDS,
      "tricks",
      "dress",
      "race",
      "garden",
      "book",
      "rescue",
      "raise",
    ].sort()
  );
  expect(GAME_EVENTS.bs_done.props.what.values).toEqual([
    "rescue",
    ...BABY_IDS,
  ]);
});

it("sends only what the schema allows", () => {
  for (const id of PLACE_IDS) trackOpen(id);
  // In and out again is still one visit to it.
  trackOpen("meadow");
  BUG_IDS.forEach((id, i) => trackFound(id, i + 1));
  for (const id of BABY_IDS) trackDone(id);
  trackDone("rescue");
  expect(trackGame).toHaveBeenCalledTimes(
    PLACE_IDS.length + BUG_IDS.length + BABY_IDS.length + 1
  );
  for (const [name, props] of trackGame.mock.calls)
    expect(isValidGameProps(name, props)).toBe(true);
});
