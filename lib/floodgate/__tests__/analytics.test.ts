import { GAME_EVENTS, isValidGameProps } from "@/lib/analytics/gameEvents";
import { DARE_IDS } from "../dareIds";
import {
  trackAwake,
  trackDare,
  trackFind,
  trackGoal,
  trackYear,
  trackOpen,
} from "../analytics";
import { FIND_IDS, MODES, VALLEY_IDS } from "../types";

const trackGame = jest.fn();
jest.mock("@/lib/analytics/trackGame", () => ({
  trackGame: (...args: unknown[]) => trackGame(...args),
}));

it("lists the game's own valleys, modes, finds and dares", () => {
  expect(GAME_EVENTS.fg_open.props.valley.values).toEqual(VALLEY_IDS);
  expect(GAME_EVENTS.fg_open.props.mode.values).toEqual(
    // The years are sent under the old name of the mode they came from.
    MODES.map((mode) => (mode === "years" ? "hold" : mode))
  );
  expect(GAME_EVENTS.fg_find.props.find.values).toEqual(FIND_IDS);
  expect(GAME_EVENTS.fg_dare.props.dare.values).toEqual(DARE_IDS);
});

it("sends only what the schema allows, and most of it once", () => {
  for (const valley of VALLEY_IDS) {
    for (const mode of MODES) trackOpen(valley, mode);
    trackGoal(valley, 1);
    trackGoal(valley, 1);
    trackAwake(valley);
  }
  for (const find of FIND_IDS) trackFind(find);
  for (const id of DARE_IDS) trackDare(id, 3);
  trackDare("creek-1", 3);
  for (const year of [1, 2, 2, 6]) trackYear(year);
  expect(trackGame).toHaveBeenCalledTimes(
    VALLEY_IDS.length * (MODES.length + 2) +
      FIND_IDS.length +
      DARE_IDS.length +
      3
  );
  expect(trackGame).toHaveBeenCalledWith("fg_hold", {
    valley: "creek",
    held: 6,
  });
  for (const [name, props] of trackGame.mock.calls)
    expect(isValidGameProps(name, props)).toBe(true);
});
