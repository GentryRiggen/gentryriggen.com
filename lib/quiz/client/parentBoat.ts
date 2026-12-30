import type { Day, GrownBoat, GrownSkill, Mark } from "../boat/view";
import type { Level, Levels, SkillId } from "../types";
import { gradeOf, SKILL_IDS } from "./parentWords";

// A child's boat in a grown-up's words.

/** One thing to try at home for each skill. It takes no more than a minute. */
export const AT_HOME: Record<SkillId, string> = {
  "word-reading":
    "Cover a long word and show it a bit at a time: “sun… sunset.”",
  "read-aloud":
    "Read a page together out loud. Then they read you the same page.",
  "key-details":
    "After a story, ask “Who was in it? Where were they? What happened first?”",
  "main-idea":
    "After a story or a show, ask “What was that mostly about?” One sentence is enough.",
  vocabulary: "Pick a new word in the morning. You both use it by dinner.",
  inference:
    "Stop before you turn a page and ask “What happens next? What makes you think so?”",
  "add-subtract":
    "Put 10 small things on the table, hide a few under a cup, and ask how many are hiding.",
  "place-value":
    "Count a handful of pennies into piles of ten. How many tens, and how many left over?",
  "multiply-divide":
    "Let them share out the snacks: “12 grapes, 3 bowls. How many in each?”",
  "word-problems":
    "Tell a tiny story with numbers in it. Before any counting, ask “What do we need to find out?”",
  "time-money":
    "Ask what time a clock with hands says, or have them count out the coins at the store.",
  fractions:
    "Cut toast into equal parts, and ask what we call one of them. Then cut each part in half.",
  science:
    "Pick one “why” on a walk. You both guess, then look it up together.",
  "places-people":
    "Find your town on a map. Then find the place your book or show was set in.",
};

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

/** "Dec 4", with the year once it is another one. */
export function dateWords(day: Day, today = new Date()): string {
  const [year, month, date] = day.split("-").map(Number);
  const words = `${MONTHS[month - 1]} ${date}`;
  return year === today.getFullYear() ? words : `${words}, ${year}`;
}

export function markWords(mark: Mark): string {
  if (mark.is === "yes") return mark.day ? dateWords(mark.day) : "Yes";
  return mark.is === "not_yet" ? "Not yet" : "Not asked";
}

/** "Knew 1 of the last 4, and got 1 with help." */
export function latelyWords({ lately }: GrownSkill): string {
  const count = (result: string) =>
    lately.filter((one) => one === result).length;
  const [knew, learned] = [count("knew"), count("learned")];
  const first =
    knew === 0
      ? `Didn’t know any of the last ${lately.length}`
      : knew === lately.length
        ? `Knew all of the last ${lately.length}`
        : `Knew ${knew} of the last ${lately.length}`;
  return learned > 0 ? `${first}, and got ${learned} with help.` : `${first}.`;
}

/** "2" is grade 2, and "2+" the harder half of it. */
export const levelChip = (level: Level): string =>
  `${gradeOf(level)}${level % 2 === 0 ? "+" : ""}`;

export function chipsOf(levels: Levels): Partial<Record<SkillId, string>> {
  return Object.fromEntries(
    SKILL_IDS.flatMap((id) => {
      const level = levels[id];
      return level === null ? [] : [[id, levelChip(level)]];
    })
  );
}

/** Whether a round of theirs has been approved. */
export const hasPast = ({ skills }: GrownBoat): boolean =>
  Object.values(skills).some(({ got }) => got.is !== "not_asked");
