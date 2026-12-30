import type { GrownSkill } from "../../boat/view";
import {
  AT_HOME,
  chipsOf,
  dateWords,
  latelyWords,
  levelChip,
  markWords,
} from "../parentBoat";
import { SKILL_IDS } from "../parentWords";
import { allAt } from "@/components/quiz/parent/KidForm";

const skill = (...lately: GrownSkill["lately"]): GrownSkill => ({
  level: 1,
  got: { is: "not_asked" },
  still: { is: "not_asked" },
  told: { is: "not_asked" },
  lately,
  stumps: [],
});

describe("a child's boat in a grown-up's words", () => {
  it("has one short thing to try at home for every skill", () => {
    expect(Object.keys(AT_HOME).sort()).toEqual([...SKILL_IDS].sort());
    for (const tip of Object.values(AT_HOME)) {
      expect(tip.split(" ").length).toBeLessThanOrEqual(25);
      expect(tip).not.toMatch(/['"]/);
    }
  });

  it("says a day as people do, with the year only when it is another", () => {
    const today = new Date(2027, 0, 9);
    expect(dateWords("2027-01-04", today)).toBe("Jan 4");
    expect(dateWords("2026-12-30", today)).toBe("Dec 30, 2026");
  });

  it("never makes up a day", () => {
    expect(markWords({ is: "yes" })).toBe("Yes");
    expect(markWords({ is: "not_yet" })).toBe("Not yet");
    expect(markWords({ is: "not_asked" })).toBe("Not asked");
  });

  it("says how the last few went", () => {
    expect(latelyWords(skill("not_yet", "learned", "knew", "not_yet"))).toBe(
      "Knew 1 of the last 4, and got 1 with help."
    );
    expect(latelyWords(skill("knew", "knew"))).toBe("Knew all of the last 2.");
    expect(latelyWords(skill("not_yet", "not_yet"))).toBe(
      "Didn’t know any of the last 2."
    );
  });

  it("puts a level in as little room as a door has", () => {
    expect([1, 2, 3, 4, 5, 6].map((level) => levelChip(level as 1))).toEqual([
      "1",
      "1+",
      "2",
      "2+",
      "3",
      "3+",
    ]);
    expect(chipsOf({ ...allAt(3), science: null })).not.toHaveProperty(
      "science"
    );
  });
});
