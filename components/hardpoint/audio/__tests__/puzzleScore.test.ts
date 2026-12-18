import type { BattleState } from "@/lib/hardpoint/battle/types";
import { PUZZLES, puzzleBattle } from "@/lib/hardpoint/puzzles/puzzles";
import {
  type Conductor,
  createConductor,
  type ScoreSetting,
  sameSetting,
} from "../conductor";
import { RESULT_BARS, RESULT_TEMPO, STEPS, stepSeconds } from "../score";
import { sameScoreBoard, scoreForPuzzle } from "../scoreFor";

const puzzle = PUZZLES[0];
const fresh = puzzleBattle(puzzle);
/** Their Walker down: solved. */
const solved: BattleState = {
  ...fresh,
  winner: "player",
  sides: {
    ...fresh.sides,
    enemy: { ...fresh.sides.enemy, walker: 0 },
  },
};
const music = (board: BattleState | null) =>
  scoreForPuzzle(board, puzzle.foe, "brass");

/** The live player: it hears a setting only when it changes. */
function listen(first: ScoreSetting) {
  const conductor: Conductor = createConductor(first);
  conductor.restart(0);
  let heard = first;
  let now = 0;
  return {
    conductor,
    hear(setting: ScoreSetting) {
      if (sameSetting(setting, heard)) return;
      heard = setting;
      conductor.set(setting, now);
    },
    play(seconds: number) {
      for (const end = now + seconds; now < end; now += 0.06)
        conductor.play(now, now + 0.3);
    },
    cue(cue: Parameters<Conductor["cue"]>[0]) {
      conductor.cue(cue, now);
    },
  };
}

describe("a puzzle's music (0.65.3)", () => {
  it("follows its board: a fight, held once solved", () => {
    expect(music(null)).toMatchObject({ mood: "battle", faction: puzzle.foe });
    expect(music(fresh)).toMatchObject({ outcome: null });
    expect(music(solved)).toMatchObject({ outcome: "won" });
  });

  it("after a solved one's result and the hangar, a fresh try is a fight again", () => {
    const score = listen(music(null));
    score.hear(music(fresh));
    score.play(2);
    expect(score.conductor.state().piece).toBe("battle");
    score.hear(music(solved));
    expect(score.conductor.state().hush).toBe("held");
    score.cue({ kind: "finish" });
    score.cue({ kind: "result", isWin: true });
    expect(score.conductor.state().piece).toBe("victory");
    // The result has its say, then the hangar comes in.
    score.play((RESULT_BARS + 1) * STEPS * stepSeconds(RESULT_TEMPO) + 1);
    expect(score.conductor.state().piece).toBe("menu");
    // Try again: the board starts afresh, and so does the fight.
    score.hear(music(puzzleBattle(puzzle)));
    expect(score.conductor.state().piece).toBe("battle");
  });

  it("only a change the music hears counts as a new board", () => {
    expect(sameScoreBoard(null, fresh)).toBe(false);
    expect(sameScoreBoard(fresh, { ...fresh, round: fresh.round + 1 })).toBe(
      true
    );
    expect(sameScoreBoard(fresh, solved)).toBe(false);
  });
});
