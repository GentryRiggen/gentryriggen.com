import { COSTAR_IDS, COSTARS, costarFor, costarLines } from "../costars";
import {
  BAD_RUN,
  GAPS,
  NO_VISITS,
  afterBattle,
  dueVisit,
  parseCostar,
  seenVisit,
} from "../visits";

const juno = COSTARS.juno;

/** `n` battles the same way. */
const play = (state = NO_VISITS, n: number, isWin = true) =>
  Array.from({ length: n }).reduce(
    (s: typeof NO_VISITS) => afterBattle(s, isWin),
    state
  );

describe("Juno and Cass", () => {
  it("turns up for whoever you are not", () => {
    expect(costarFor("him").id).toBe("juno");
    expect(costarFor("her").id).toBe("cass");
  });

  it("comes after a couple of wins, then less often, in story order", () => {
    expect(dueVisit(play(NO_VISITS, GAPS[0] - 1), juno)).toBeNull();
    const first = dueVisit(play(NO_VISITS, GAPS[0]), juno);
    expect(first?.visit).toBe(juno.story[0]);
    const after = seenVisit(play(NO_VISITS, GAPS[0]), "story");
    expect(dueVisit(play(after, GAPS[1] - 1), juno)).toBeNull();
    expect(dueVisit(play(after, GAPS[1]), juno)?.visit).toBe(juno.story[1]);
  });

  it("comes round after a bad run, and a win ends the run", () => {
    const low = play(NO_VISITS, BAD_RUN, false);
    expect(dueVisit(low, juno)?.kind).toBe("comfort");
    expect(dueVisit(seenVisit(low, "comfort"), juno)).toBeNull();
    expect(afterBattle(low, true).losses).toBe(0);
  });

  it("says hello round and round once the story is told", () => {
    const told = { ...NO_VISITS, story: juno.story.length, wins: 99 };
    const seen = [0, 1, 2, 3, 4].map(
      (n) => dueVisit({ ...told, later: n }, juno)?.visit
    );
    expect(seen[0]).toBe(juno.later[0]);
    expect(seen[4]).toBe(juno.later[0]);
  });

  it("reads a damaged state as nothing seen", () => {
    expect(parseCostar({ story: -1, wins: "a" })).toEqual(NO_VISITS);
    expect(parseCostar(null)).toEqual(NO_VISITS);
  });

  it("says short things, and never tells you how to play", () => {
    for (const id of COSTAR_IDS) {
      for (const line of costarLines(id)) {
        expect(line.length).toBeLessThanOrEqual(150);
        expect(line).not.toMatch(
          /\b(deploy|card|deck|lane|overdrive|hull|scrap|attack first)\b/i
        );
      }
      const { story, later, comfort } = COSTARS[id];
      for (const visit of [...story, ...later, ...comfort])
        for (const reply of visit.replies)
          expect(reply.you.length).toBeLessThanOrEqual(28);
    }
  });
});
