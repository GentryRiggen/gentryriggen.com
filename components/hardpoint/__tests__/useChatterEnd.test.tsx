import { act, renderHook } from "@testing-library/react";
import { battle as battleWith } from "@/lib/hardpoint/battle/testing/fixtures";
import { commanderById } from "@/lib/hardpoint/commander/commanders";
import * as voice from "../audio/commanderVoice";
import { useChatter } from "../commander/useChatter";

jest.mock("../audio/commanderVoice");
const mocked = jest.mocked(voice);

const battle = battleWith();

/** Brix, `at` seconds into a three-second line as `winner` wins. */
function endMidLine(winner: "player" | "enemy", at: number) {
  mocked.speakLine.mockReturnValue({
    file: "x",
    seconds: 3,
    starts: [0, 0.5, 1, 1.5, 2, 2.5],
    heard: () => at,
  });
  mocked.isSpeaking.mockReturnValue(true);
  const { result } = renderHook(() =>
    useChatter({ commander: commanderById("brix"), battle, isChatterOn: true })
  );
  act(() => result.current.say("playerBigHit"));
  const whole = result.current.bubble?.text ?? "";
  mocked.hushLine.mockClear();
  act(() => result.current.react([], { ...battle, winner }, false));
  return { whole, after: result.current.bubble?.text };
}

describe("the battle ends while they are talking (0.62.1)", () => {
  it("cuts them off part way when their Walker dies", () => {
    const { whole, after } = endMidLine("player", 1.1);
    expect(mocked.hushLine).toHaveBeenCalled();
    expect(after).toMatch(/—$/);
    expect(whole.startsWith(after?.slice(0, -1) ?? "!")).toBe(true);
  });

  it("lets them finish a last word", () => {
    const { whole, after } = endMidLine("player", 2.6);
    expect(mocked.hushLine).not.toHaveBeenCalled();
    expect(after).toBe(whole);
  });

  it("fades them out when they won", () => {
    const { after } = endMidLine("enemy", 1.1);
    expect(mocked.hushLine).toHaveBeenCalledWith(expect.any(Number));
    expect(after).toBeUndefined();
  });
});
