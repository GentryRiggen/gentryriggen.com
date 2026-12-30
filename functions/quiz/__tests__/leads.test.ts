import { ALL_PHRASES, leadFor as fullLead } from "../src/leads";

type Lead = Parameters<typeof fullLead>;
const leadFor = (
  feedback: Lead[0],
  verdict: Lead[1],
  turn: number,
  text: string,
  how: Partial<Lead[4]> = {}
) =>
  fullLead(feedback, verdict, turn, text, {
    isTyped: false,
    isReading: false,
    ...how,
  });

describe("what the iPad says after an answer", () => {
  it("never speaks of time, speed, rewards or screens", () => {
    for (const phrase of ALL_PHRASES) {
      // "Last time" is the day before, and hurries nobody.
      expect(phrase.replace(/\blast time\b/i, "")).not.toMatch(
        /\b(times?|minutes?|seconds?|quick\w*|fast\w*|slow\w*|hurry|rewards?|prizes?|earn\w*|points?|screens?|win|won)\b/i
      );
      expect(phrase).not.toMatch(/[—–]/);
    }
  });

  it("never calls a near miss wrong, nor one that wasn't heard", () => {
    for (let turn = 0; turn < 12; turn += 1) {
      const kind = [
        leadFor("once_more", "close", turn, ""),
        leadFor("move_on", "close", turn, ""),
        leadFor("say_again", "failed", turn, ""),
        leadFor("hint", "close", turn, "H"),
        leadFor("lesson", "unclear", turn, "H"),
        leadFor("lesson", "dont_know", turn, "H"),
      ].join(" ");
      expect(kind).not.toMatch(/\b(not|wrong|no|but|incorrect|mistake)\b/i);
    }
  });

  it("changes from turn to turn, and not for the same one", () => {
    const said = [0, 1, 2, 3].map((turn) => leadFor("yes", "right", turn, ""));
    expect(new Set(said).size).toBeGreaterThan(1);
    expect(leadFor("yes", "right", 2, "")).toBe(said[2]);
  });

  it("never says typing was hard to hear, or reading was the wrong pick", () => {
    for (let turn = 0; turn < 12; turn += 1) {
      const typed = leadFor("hint", "unclear", turn, "", { isTyped: true });
      expect(typed).not.toMatch(/\bhear/i);
      const read = leadFor("hint", "wrong", turn, "", { isReading: true });
      expect(read).not.toMatch(/that one\.$|not/i);
    }
  });

  it("ends with the question's own words", () => {
    expect(leadFor("hint", "wrong", 0, "Count on.")).toBe(
      "Not quite. Count on."
    );
  });
});
