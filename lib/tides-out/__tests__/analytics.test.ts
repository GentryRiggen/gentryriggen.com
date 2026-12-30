import { GAME_EVENTS, isValidGameProps } from "@/lib/analytics/gameEvents";
import { trackJob, trackOpen, trackSecret } from "../analytics";
import { JOB_IDS, SEA_IDS, SECRET_IDS } from "../ids";

const trackGame = jest.fn();
jest.mock("@/lib/analytics/trackGame", () => ({
  trackGame: (...args: unknown[]) => trackGame(...args),
}));

it("lists the game's own seas, jobs and secrets", () => {
  expect(GAME_EVENTS.to_open.props.what.values).toEqual([
    ...SEA_IDS,
    "garage",
    "secrets",
  ]);
  expect(GAME_EVENTS.to_job.props.job.values).toEqual(JOB_IDS);
  expect(GAME_EVENTS.to_secret.props.secret.values).toEqual(SECRET_IDS);
});

it("sends only what the schema allows, each opening once", () => {
  for (const id of SEA_IDS) trackOpen(id);
  trackOpen("garage");
  trackOpen("garage");
  trackOpen("secrets");
  for (const id of JOB_IDS) trackJob(id, 3);
  for (const id of SECRET_IDS) trackSecret(id);
  expect(trackGame).toHaveBeenCalledTimes(
    SEA_IDS.length + 2 + JOB_IDS.length + SECRET_IDS.length
  );
  for (const [name, props] of trackGame.mock.calls)
    expect(isValidGameProps(name, props)).toBe(true);
});
