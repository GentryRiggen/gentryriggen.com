import { GAME_EVENTS, isValidGameProps } from "@/lib/analytics/gameEvents";
import {
  trackAwake,
  trackFind,
  trackGoal,
  trackHold,
  trackOpen,
} from "../analytics";
import { FIND_IDS, MODES, VALLEY_IDS } from "../types";

const trackGame = jest.fn();
jest.mock("@/lib/analytics/trackGame", () => ({
  trackGame: (...args: unknown[]) => trackGame(...args),
}));

it("lists the game's own valleys, modes and finds", () => {
  expect(GAME_EVENTS.fg_open.props.valley.values).toEqual(VALLEY_IDS);
  expect(GAME_EVENTS.fg_open.props.mode.values).toEqual(MODES);
  expect(GAME_EVENTS.fg_find.props.find.values).toEqual(FIND_IDS);
});

it("sends only what the schema allows, and most of it once", () => {
  for (const valley of VALLEY_IDS) {
    for (const mode of MODES) trackOpen(valley, mode);
    trackGoal(valley, 1);
    trackGoal(valley, 1);
    trackAwake(valley);
  }
  for (const find of FIND_IDS) trackFind(find);
  trackHold("creek", 99);
  trackHold("creek", 0);
  expect(trackGame).toHaveBeenCalledTimes(
    VALLEY_IDS.length * (MODES.length + 2) + FIND_IDS.length + 2
  );
  expect(trackGame).toHaveBeenCalledWith("fg_hold", {
    valley: "creek",
    held: 30,
  });
  for (const [name, props] of trackGame.mock.calls)
    expect(isValidGameProps(name, props)).toBe(true);
});
