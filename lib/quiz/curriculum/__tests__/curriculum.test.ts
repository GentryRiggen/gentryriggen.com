import { normalize } from "../../judge/normalize";
import { RIGHT_PERCENT } from "../../judge/passMarks";
import { isSameValue, readSpokenValue } from "../../judge/spokenValue";
import type { SpokenValue } from "../../judge/spokenValue";
import { askSchema, questionSchema } from "../../types";
import type {
  Ask,
  Choice,
  Level,
  Picture,
  Question,
  SkillId,
  Subject,
} from "../../types";
import { QUESTIONS, questionById, SKILLS } from "../index";
import { evaluateSum } from "../sum";

/**
 * The arithmetic behind every number answer in a lesson step or a check, in
 * order. null: that ask's answer is not a number.
 */
const LESSON_SUMS: Record<
  string,
  { steps: (string | null)[]; checks: (string | null)[] }
> = {
  "add-subtract-1-001": {
    steps: ["10-9", "10-8", "10-2"],
    checks: ["10-6", "10-4"],
  },
  "word-problems-1-001": {
    steps: ["3-2", "6-4", "8-5"],
    checks: ["10-6", "9-7"],
  },
  "word-problems-5-001": {
    steps: ["2*8", "16+8", "24-4"],
    checks: ["4*5-7", "3*6+4"],
  },
  // Counting by fives to the 6; then the hour the short hand has passed.
  "time-money-2-001": { steps: [null, "6*5", "7"], checks: [null, null] },
  "multiply-divide-5-001": {
    steps: ["2*6", "12+6", "18+6"],
    checks: ["3*7", "4*8"],
  },
  "fractions-6-001": { steps: ["8", "8-3", null], checks: [null, null] },
  "add-subtract-1-002": {
    steps: ["1+1", "2+2", "5+5"],
    checks: ["4+4", "6+6"],
  },
  "add-subtract-2-001": {
    steps: ["6-2", "4+3", "5+4-6"],
    checks: ["6+2-5", "5+5-6"],
  },
  "word-problems-2-001": {
    steps: ["5-4", "10-6", "9-7"],
    checks: ["12-8", "10-3"],
  },
  "add-subtract-5-001": {
    steps: ["500-498", "503-500", "304-296"],
    checks: ["605-596", "401-389"],
  },
  // The last 2 sailors need a boat too; the last 2 wheels make no car.
  "word-problems-6-001": {
    steps: ["3*8", "26-24", "3+1"],
    checks: ["(17-2)/3+1", "(30-2)/4"],
  },
  "time-money-6-001": { steps: ["60-40", "45-20", null], checks: [null, null] },
  "add-subtract-3-001": {
    steps: ["40-38", "7-2", "40+5"],
    checks: ["47+6", "56+9"],
  },
  "add-subtract-4-001": {
    steps: ["52-10", null, "42-8"],
    checks: [null, null],
  },
  "place-value-4-001": {
    steps: ["(398-98)/100", "(402-2)/100", "399+1"],
    checks: [null, null],
  },
  "multiply-divide-3-001": {
    steps: ["3+3", "6+3", "9+3"],
    checks: ["2+2+2+2+2", "5+5+5"],
  },
  "word-problems-3-001": {
    steps: ["2+3", "8+2", "9+6"],
    checks: ["8+5", "10+14"],
  },
  "word-problems-4-001": {
    steps: ["45-20", "40+20", "60+5+5"],
    checks: ["20+(20+5)", "60-20+8"],
  },
  "time-money-3-002": {
    steps: ["25", "25+10", "25+10+1+1"],
    checks: ["1+25+5", "25+10+25"],
  },
  // The hour the short hand has passed; then counting by fives to the 8.
  "time-money-4-001": { steps: ["9", "8*5", null], checks: [null, null] },
  "fractions-4-001": { steps: [null, "4", null], checks: [null, null] },
  "multiply-divide-1-001": {
    steps: ["2+2", "4+2", "6+2"],
    checks: ["2*5", "4*3"],
  },
  "multiply-divide-2-001": {
    steps: ["4/2", "6/2", "3+1"],
    checks: ["10/2", "6/3"],
  },
  "multiply-divide-2-002": { steps: [null, "5-2", null], checks: [null, null] },
  "fractions-2-001": { steps: ["2", "4", null], checks: [null, null] },
  "fractions-2-002": { steps: ["4", "4-2", "2-1"], checks: ["4-3", "3-1"] },
  "word-problems-2-002": { steps: ["3+2", null, null], checks: [null, null] },
  "add-subtract-3-002": {
    steps: ["10-6", "100-60", "100-20"],
    checks: ["100-40", "100-85"],
  },
  "add-subtract-3-003": {
    steps: ["20/10", "3+2", "5*10+6"],
    checks: [null, null],
  },
  "add-subtract-4-002": {
    steps: ["100-99", "100+47", "99+47"],
    checks: [null, null],
  },
  "add-subtract-4-003": {
    steps: ["25+25", "50+38", "17+40+3"],
    checks: ["30+14+70", "16+29+4"],
  },
  "place-value-3-002": {
    steps: ["5*10", "9*10", "90+10"],
    checks: ["7*10", "20*10"],
  },
  "place-value-3-004": {
    steps: ["14-10", "2+1", "3*10+4"],
    checks: [null, null],
  },
  "place-value-4-002": {
    steps: ["350-10", "300-10", "290+4"],
    checks: ["497+10", "605-10"],
  },
  "place-value-4-003": {
    steps: ["8*10+3", null, "6*100+5*10+1"],
    checks: ["9*100+5*10+3", "2*100+4*10+8"],
  },
  "place-value-4-004": {
    steps: ["10*10", "12-10", "100+2*10"],
    checks: [null, null],
  },
  // How many are left over in pairs is what 3 pairs don't take.
  "multiply-divide-3-002": {
    steps: ["6/2", "7-3*2", "10/2"],
    checks: [null, null],
  },
  "multiply-divide-3-003": {
    steps: ["15-5", "10-5", "15/5"],
    checks: ["12/2", "30/10"],
  },
  "multiply-divide-4-002": { steps: ["2*5", null, null], checks: [null, null] },
  "multiply-divide-4-003": {
    steps: ["4*2", "4*4", "20-16"],
    checks: ["18/2", "30/3"],
  },
  "multiply-divide-4-004": {
    steps: ["3+3", "5+5", null],
    checks: [null, null],
  },
  "word-problems-3-003": {
    steps: [null, "12+8", "12+9"],
    checks: ["14-3", "13+6"],
  },
  "word-problems-3-004": { steps: [null, null, "6+4"], checks: [null, null] },
  "word-problems-4-002": {
    steps: ["10-3", "60-20", "40+15"],
    checks: ["30-5+10", "20+4-8"],
  },
  "word-problems-4-003": {
    steps: [null, "28-15", "28+(28-15)"],
    checks: [null, null],
  },
  "word-problems-4-004": {
    steps: [null, "48-10", "38+1"],
    checks: ["25-5", "60-15"],
  },
  // The hour the short hand has passed; then counting by fives to the 3.
  "time-money-3-003": { steps: ["4", "3*5", null], checks: [null, null] },
  "time-money-3-004": { steps: ["24/12", null, null], checks: [null, null] },
  "time-money-4-002": {
    steps: ["10*10", "70-65", "100-70"],
    checks: ["100-80", "100-45"],
  },
  "time-money-4-003": { steps: ["6*1", "2*25", null], checks: [null, null] },
  "time-money-4-004": {
    steps: ["60/12", "6*5", "6-2"],
    checks: ["20-5", "45-20"],
  },
  "fractions-3-002": { steps: ["2", "3", "4+4"], checks: ["3*2", "3*3"] },
  "fractions-4-002": { steps: ["4/2", "10/2", null], checks: [null, null] },
  "fractions-4-003": { steps: ["4", "3", null], checks: [null, null] },
  "fractions-4-004": { steps: ["2", "2*2", null], checks: [null, null] },
  "add-subtract-5-002": {
    steps: ["398+2", "204-4", "400+200"],
    checks: [null, null],
  },
  "add-subtract-6-001": {
    steps: ["12-5", "100+30", "400-100-50"],
    checks: ["675-200", "300+125"],
  },
  "place-value-6-002": {
    steps: ["40/10", "200/10", "300/10"],
    checks: ["260/10", "500/10"],
  },
  "multiply-divide-6-001": {
    steps: ["3*5", "15/3", "42/6"],
    checks: [null, null],
  },
  // To the next dollar, in cents; then the dollars after it.
  "time-money-5-001": {
    steps: ["400-325", "5-4", "200-140"],
    checks: [null, null],
  },
  "time-money-5-002": { steps: [null, "5-0", null], checks: [null, null] },
  "add-subtract-1-004": { steps: ["4-1", "6-4", "6-1"], checks: [null, null] },
  "add-subtract-2-002": { steps: ["4+4", "4+5", "7+8"], checks: [null, null] },
  "add-subtract-2-003": {
    steps: ["14-4", "6-4", "10-2"],
    checks: ["13-4", "15-8"],
  },
  "add-subtract-2-004": { steps: ["6-4", null, "4+3-6"], checks: [null, null] },
  "place-value-1-002": {
    steps: ["29+1", "99+1", "100+2"],
    checks: ["119+1", "89+1"],
  },
  "place-value-1-004": {
    steps: ["2*10", "20+10", "3+1"],
    checks: [null, null],
  },
  "place-value-2-003": {
    steps: ["9*10", "90+10", "100+2"],
    checks: ["10*10+8", "11*10"],
  },
  "place-value-2-004": {
    steps: ["35+10", "90+10", "95+10"],
    checks: [null, null],
  },
  "multiply-divide-1-002": {
    steps: ["2*2", "4+2", "6+2"],
    checks: ["6*2", "2*4"],
  },
  "multiply-divide-1-004": {
    steps: ["6-1", "4+1", "6-2"],
    checks: [null, null],
  },
  "multiply-divide-2-003": {
    steps: ["2*5", "10+5", "20+5"],
    checks: ["3*5", "6*5"],
  },
  "multiply-divide-2-004": {
    steps: ["3*2", "2*5", "2*4+5*0"],
    checks: [null, null],
  },
  "word-problems-1-002": {
    steps: ["4-1", "5-2", "7-1"],
    checks: ["8-3", "10-4"],
  },
  "word-problems-1-004": {
    steps: ["3+3", "2+2+1", "5+2+5"],
    checks: ["4+1+4", "6+2+4"],
  },
  "word-problems-2-003": {
    steps: ["9-1", "9+2", "5-3"],
    checks: ["12-4", "7+4"],
  },
  "time-money-1-002": { steps: ["1+1", null, null], checks: [null, null] },
  "time-money-1-004": {
    steps: ["2*10", "10+4", "3*10+1"],
    checks: ["4*10+2", "10+6"],
  },
  "time-money-2-003": { steps: ["3+0", "3+1", null], checks: [null, null] },
  "fractions-1-002": { steps: ["1+1", null, null], checks: [null, null] },
  "fractions-1-003": { steps: [null, "2+2", null], checks: [null, null] },
  "fractions-2-003": { steps: ["4/2", "6/2", "5+5"], checks: ["10/2", "12/2"] },
  "fractions-2-004": { steps: ["4+0", "4-3", null], checks: [null, null] },
  "add-subtract-5-004": {
    steps: ["3+2", "3+2+3+2", "4*6"],
    checks: ["10+6+10+6", "7+7+4"],
  },
  "add-subtract-6-002": {
    steps: ["10-4", null, "502-200"],
    checks: [null, null],
  },
  "add-subtract-6-003": {
    steps: ["7+5-10", "260+140", "150+150-280"],
    checks: ["200+200-350", "700-250-250"],
  },
  "add-subtract-6-004": {
    steps: ["500-100", "500-200", null],
    checks: [null, null],
  },
  "place-value-5-003": {
    steps: ["2*30", "4*3", "11*10"],
    checks: ["3*50", "5*40"],
  },
  "place-value-5-004": {
    steps: ["600-598", "598-500", null],
    checks: [null, null],
  },
  "place-value-6-004": {
    steps: [null, "(400+500)/2", null],
    checks: [null, null],
  },
  "multiply-divide-5-003": {
    steps: ["2*4", "3*6", "20/5"],
    checks: ["3*7", "4*4"],
  },
  "multiply-divide-5-004": { steps: [null, null, "5-3"], checks: [null, null] },
  "multiply-divide-6-002": {
    steps: ["7-5", "2*8", "35+7"],
    checks: ["8*6", "9*7"],
  },
  "multiply-divide-6-004": {
    steps: ["6*2", "6*1", null],
    checks: [null, null],
  },
  "word-problems-5-003": {
    steps: ["3*6", "20-2*6", "5*6-20"],
    checks: ["20-4*3", "20-2*7"],
  },
  "word-problems-6-002": { steps: [null, "3*200", null], checks: [null, null] },
  "word-problems-6-003": {
    steps: ["17+13", "30/3", "(30-2)/4"],
    checks: ["(25+11)/4", "(26-5)/3"],
  },
  "word-problems-6-004": {
    steps: ["2*8", "3*5", "8+2*5"],
    checks: [null, null],
  },
  "time-money-5-003": {
    steps: ["60-50", "3*5", "5+10"],
    checks: ["15+20", "10+20"],
  },
  "time-money-6-002": {
    steps: ["2*150/100", "4*50/100", "2*250/100"],
    checks: ["6*50/100", "2*450/100"],
  },
  "time-money-6-003": {
    steps: ["45-10", "60-45", "2*5"],
    checks: [null, null],
  },
  "time-money-6-004": { steps: ["2*3", "12/4", null], checks: [null, null] },
  "fractions-5-003": { steps: [null, null, "5/1"], checks: [null, null] },
  "fractions-5-004": { steps: ["8+0", null, null], checks: [null, null] },
  "fractions-6-002": { steps: [null, "4*2", "3*2"], checks: [null, null] },
  "fractions-6-004": {
    steps: ["6/3", "12/4", "12/4*3"],
    checks: ["8/4*3", "20/5*2"],
  },
};

const fraction = (top: number, bottom: number): SpokenValue => ({
  kind: "fraction",
  top,
  bottom,
});
const time = (hour: number, minute: number): SpokenValue => ({
  kind: "time",
  hour,
  minute,
});

const money = (cents: number): SpokenValue => ({ kind: "money", cents });

/** What every math answer that isn't a plain number is worth. */
const VALUES: Record<string, SpokenValue> = {
  "time-money-2-001": time(7, 30),
  "time-money-2-001 step 1": { kind: "turn", minutes: 30 },
  "time-money-2-001 check 1": time(10, 30),
  "time-money-2-001 check 2": time(1, 30),
  "fractions-6-001": fraction(5, 8),
  "fractions-6-001 step 3": fraction(3, 4),
  "fractions-6-001 check 1": fraction(5, 6),
  "fractions-6-001 check 2": fraction(2, 3),
  "time-money-6-001": time(4, 25),
  "time-money-6-001 step 3": time(4, 25),
  "time-money-6-001 check 1": time(3, 20),
  "time-money-6-001 check 2": time(6, 10),
  "time-money-4-001": time(9, 40),
  "time-money-4-001 step 3": time(5, 50),
  "time-money-4-001 check 1": time(3, 20),
  "time-money-4-001 check 2": time(7, 55),
  "fractions-4-001 step 1": fraction(1, 2),
  "time-money-3-003": time(4, 15),
  "time-money-3-003 step 3": time(8, 15),
  "time-money-3-003 check 1": time(1, 15),
  "time-money-3-003 check 2": time(6, 45),
  "fractions-4-003": fraction(3, 4),
  "fractions-4-003 step 3": fraction(1, 3),
  "fractions-4-003 check 1": fraction(2, 3),
  "fractions-4-003 check 2": fraction(1, 4),
  "time-money-5-001": money(500 - 325),
  "time-money-5-001 check 1": money(1000 - 250),
  "time-money-5-001 check 2": money(500 - 475),
  "time-money-5-002": time(7, 55),
  "time-money-5-002 step 1": time(3, 20),
  "time-money-5-002 step 3": time(7, 55),
  "time-money-5-002 check 1": time(5, 40),
  "time-money-5-002 check 2": time(8, 35),
  "time-money-1-002": time(5, 0),
  "time-money-1-002 step 2": time(8, 0),
  "time-money-1-002 step 3": time(8, 0),
  "time-money-1-002 check 1": time(3, 0),
  "time-money-1-002 check 2": time(12, 0),
  "fractions-1-003": fraction(1, 4),
  "fractions-1-003 step 1": fraction(1, 2),
  "fractions-1-003 check 1": fraction(1, 4),
  "fractions-1-003 check 2": fraction(1, 2),
  "fractions-5-003": fraction(3, 4),
  "fractions-5-003 step 1": fraction(1, 3),
  "fractions-5-003 check 1": fraction(5, 8),
  "fractions-5-003 check 2": fraction(2, 3),
};

/**
 * Spoken math that asks why, what went wrong, or for a story or an example. Its
 * answer isn't an amount, so there is nothing to work out.
 */
const REASONS = [
  "add-subtract-4-001",
  "add-subtract-4-001 check 1",
  "add-subtract-4-001 check 2",
  "place-value-4-001",
  "place-value-4-001 check 1",
  "place-value-4-001 check 2",
  "fractions-4-001",
  "fractions-4-001 check 1",
  "fractions-4-001 check 2",
  ...[
    "multiply-divide-2-002",
    "fractions-2-001",
    "word-problems-2-002",
    "add-subtract-3-003",
    "add-subtract-4-002",
    "place-value-3-004",
    "place-value-4-004",
    "multiply-divide-3-002",
    "multiply-divide-4-002",
    "multiply-divide-4-004",
    "word-problems-3-004",
    "word-problems-4-003",
    "time-money-3-004",
    "time-money-4-003",
    "fractions-3-003",
    "fractions-4-002",
    "fractions-4-004",
    "add-subtract-5-002",
    "multiply-divide-6-001",
    "add-subtract-1-004",
    "add-subtract-2-002",
    "add-subtract-2-004",
    "place-value-1-004",
    "place-value-2-004",
    "multiply-divide-1-004",
    "multiply-divide-2-004",
    "word-problems-2-004",
    "time-money-2-003",
    "fractions-1-002",
    "fractions-2-004",
    "add-subtract-6-002",
    "add-subtract-6-004",
    "place-value-5-004",
    "place-value-6-004",
    "multiply-divide-5-004",
    "multiply-divide-6-004",
    "word-problems-6-002",
    "word-problems-6-004",
    "time-money-6-003",
    "time-money-6-004",
    "fractions-5-004",
    "fractions-6-002",
  ].flatMap((id) => [id, `${id} check 1`, `${id} check 2`]),
];

/** Whether a choice is the right one, worked out from what it says. */
type Proof = (choice: Choice, ask: Ask) => boolean;

/** What a choice is worth: 34, or 3/8 for "three eighths". */
function worth({ label }: Choice): number {
  // "2,135" is read out better than "2135".
  if (/^\d+(,\d{3})?$/.test(label)) return Number(label.replace(",", ""));
  const read = readSpokenValue(label, "fraction");
  if (read?.kind !== "fraction") throw new Error(`${label} is no number`);
  return read.top / read.bottom;
}

const equals =
  (sum: string): Proof =>
  (choice) =>
    worth(choice) === evaluateSum(sum);
const most: Proof = (choice, ask) =>
  ask.choices!.every(
    (other) => other === choice || worth(other) < worth(choice)
  );
const least: Proof = (choice, ask) =>
  ask.choices!.every(
    (other) => other === choice || worth(other) > worth(choice)
  );
/** "8 more" is what the sum says is added. */
const adds =
  (sum: string): Proof =>
  ({ label }) =>
    Number(/^(\d+) more$/.exec(label)?.[1]) === evaluateSum(sum);
const nearestHundred =
  (n: number): Proof =>
  (choice) =>
    worth(choice) === Math.round(n / 100) * 100;
const oClock =
  (hour: number): Proof =>
  ({ label, picture }) => {
    const shown = picture?.kind === "clock" ? picture : undefined;
    return isSameValue(
      shown
        ? time(shown.hour, shown.minute)
        : (readSpokenValue(label, "time") ?? time(0, 0)),
      time(hour, 0)
    );
  };
/** The number a hand points to on the ask's own clock. */
const hand =
  (which: "short" | "long"): Proof =>
  (choice, { picture }) => {
    if (picture?.kind !== "clock") return false;
    const long = picture.minute / 5 || 12;
    return worth(choice) === (which === "long" ? long : picture.hour);
  };
/** The bar itself shows the fraction, whatever its label says. */
const barShows =
  (top: number, bottom: number): Proof =>
  ({ picture }) =>
    picture?.kind === "fractionBar" &&
    picture.shaded === top &&
    picture.parts === bottom;

/** What a choice of coins is worth: 20 for "2 dimes", 10 for "a dime". */
const centsOf = ({ label }: Choice): number => {
  const [, count, coin] = /^(\d+|a) (penn|nickel|dime|quarter)/.exec(label)!;
  const kind = coin === "penn" ? "penny" : coin;
  return (
    (count === "a" ? 1 : Number(count)) * CENTS[kind as keyof typeof CENTS]
  );
};
const mostMoney: Proof = (choice, ask) =>
  ask.choices!.every((c) => c === choice || centsOf(c) < centsOf(choice));
const leastMoney: Proof = (choice, ask) =>
  ask.choices!.every((c) => c === choice || centsOf(c) > centsOf(choice));

const cents =
  (sum: string): Proof =>
  ({ label }) =>
    (/ cents$/.test(label) ? parseInt(label, 10) : centsOf({ label })) ===
    evaluateSum(sum);
/** "3 ponds with 5 frogs each" is that many groups of that size. */
const groups =
  (count: number, size: number): Proof =>
  ({ label }) => {
    const said = /^(\d+) \w+ with (\d+) \w+ each$/.exec(label);
    return Number(said?.[1]) === count && Number(said?.[2]) === size;
  };
/** "4 and 4 and 4" adds the same number, once for each group. */
const repeats =
  (count: number, size: number): Proof =>
  ({ label }) => {
    const added = label.split(" and ").map(Number);
    return added.length === count && added.every((n) => n === size);
  };

/** What a choice such as "10 and 5" or "24 divided by 6" comes to, or null. */
function workedOut(label: string): number | null {
  const said = /^(\d+) (and|take away|times|divided by) (\d+)(?: more)?$/.exec(
    label
  );
  if (!said) return null;
  const signs = { and: "+", "take away": "-", times: "*", "divided by": "/" };
  const sign = signs[said[2] as keyof typeof signs];
  return evaluateSum(`${said[1]}${sign}${said[3]}`);
}
const comesTo =
  (sum: string): Proof =>
  ({ label }) =>
    workedOut(label) === evaluateSum(sum);
const between =
  (low: number, high: number): Proof =>
  (choice) =>
    worth(choice) > low && worth(choice) < high;
/** "5 rows of 2" is that many in all. */
const rowsMake =
  (total: number): Proof =>
  ({ label }) => {
    const said = /^(\d+) rows of (\d+)$/.exec(label);
    return Number(said?.[1]) * Number(said?.[2]) === total;
  };
/** How much of a thing that is, with words for all of it and nothing. */
const share =
  (sum: string): Proof =>
  (choice) => {
    const all = { "all of it": 1, "none of it": 0 }[choice.label];
    return (all ?? worth(choice)) === evaluateSum(sum);
  };

/** Two or three plates with the same number on each, and nothing left over. */
const sharedFairly =
  (total: number, people: number): Proof =>
  ({ label }) => {
    const parts = label.split(" and ").map(Number);
    return parts.length === people && parts.every((n) => n === total / people);
  };
/** "7 is the same as 5 and 2" has just as much on both sides. */
const isTrueSum: Proof = ({ label }) => {
  const [left, right] = label.split(" is the same as ");
  return Number(left) === workedOut(right);
};
const atTime =
  (hour: number, minute: number): Proof =>
  ({ label }) =>
    isSameValue(
      readSpokenValue(label, "time") ?? time(0, 0),
      time(hour, minute)
    );
/** At half past, the short hand is between its hour and the next one. */
const handBetween: Proof = ({ label }, { picture }) =>
  picture?.kind === "clock" &&
  label === `${picture.hour} and ${picture.hour + 1}`;
const roundsTo =
  (n: number, to: number): Proof =>
  (choice) =>
    Math.round(worth(choice) / to) * to === n;
/** How full "a fourth of a cup" or "an empty box" is. */
function fullness({ label }: Choice): number {
  if (/fourth/.test(label)) return 1 / 4;
  if (/half/.test(label)) return 1 / 2;
  if (/full/.test(label)) return 1;
  if (/empty/.test(label)) return 0;
  throw new Error(`How full is "${label}"?`);
}
const cupIs =
  (is: (cup: number, all: number[]) => boolean): Proof =>
  (choice, ask) =>
    is(fullness(choice), ask.choices!.map(fullness));
/** The biggest of "3 times 4", "3 times 8" and "3 times 5". */
const topProduct: Proof = (choice, ask) =>
  ask.choices!.every(
    (c) => c === choice || workedOut(c.label)! < workedOut(choice.label)!
  );
/** "10 for 3 dollars" is the lowest price for the same number. */
const lowestPrice: Proof = (choice, ask) => {
  const price = ({ label }: Choice) =>
    Number(/^10 for (\d+) dollars$/.exec(label)?.[1] ?? Infinity);
  return ask.choices!.every((c) => c === choice || price(c) > price(choice));
};

/** The arithmetic behind every tapped math answer. */
const TAPPED_MATH: Record<string, Proof> = {
  "time-money-1-001": oClock(3),
  "time-money-1-001 prove": oClock(7),
  "time-money-1-001 step 1": hand("long"),
  "time-money-1-001 step 2": hand("short"),
  "time-money-1-001 step 3": oClock(2),
  "time-money-1-001 check 1": oClock(10),
  "time-money-1-001 check 2": oClock(4),
  "time-money-1-001 check 3": oClock(1),
  "place-value-1-001": most,
  "place-value-1-001 prove": most,
  // 2 boxes of 10, against 9 bugs.
  "place-value-1-001 step 1": ({ label }) =>
    /boxes/.test(label) && Number(/\d+/.exec(label)?.[0]) * 10 > 9,
  "place-value-1-001 step 2": equals("(38-8)/10"),
  "place-value-1-001 step 3": most,
  "place-value-1-001 check 1": least,
  "place-value-1-001 check 2": most,
  "place-value-1-001 check 3": least,
  "place-value-2-001": equals("3*10+4"),
  "place-value-2-001 prove": equals("6+2*10"),
  "place-value-2-001 step 1": equals("3*10"),
  "place-value-2-001 step 2": equals("30+4"),
  "place-value-2-001 step 3": equals("(52-2)/10"),
  "place-value-2-001 check 1": equals("1+4*10"),
  "place-value-2-001 check 2": equals("5*10+8"),
  "place-value-2-001 check 3": equals("6+7*10"),
  "place-value-5-001": equals("8*10"),
  "place-value-5-001 prove": equals("3*100"),
  "place-value-5-001 step 1": equals("(582-500-2)/10"),
  "place-value-5-001 step 2": equals("3*10"),
  "place-value-5-001 step 3": equals("4*10"),
  "place-value-5-001 check 1": equals("5*10"),
  "place-value-5-001 check 2": equals("9*100"),
  "place-value-5-001 check 3": equals("274-270"),
  "place-value-6-001": nearestHundred(367),
  "place-value-6-001 prove": nearestHundred(823),
  "place-value-6-001 step 1": ({ label }) => {
    const [low, high] = label.split(" and ").map(Number);
    return high - low === 100 && low < 367 && 367 < high;
  },
  "place-value-6-001 step 2": equals("(300+400)/2"),
  "place-value-6-001 step 3": equals("400-367"),
  "place-value-6-001 check 1": nearestHundred(452),
  "place-value-6-001 check 2": nearestHundred(149),
  "place-value-6-001 check 3": nearestHundred(678),
  "fractions-5-001": most,
  "fractions-5-001 prove": least,
  "fractions-5-001 step 1": barShows(1, 4),
  // One slice in 3 is more than one slice in 8.
  "fractions-5-001 step 2": ({ label }) =>
    1 / Number(/\d+/.exec(label)?.[0]) === Math.max(1 / 3, 1 / 8),
  "fractions-5-001 check 1": most,
  "fractions-5-001 check 2": least,
  "fractions-5-001 check 3": most,
  "place-value-2-002": equals("46+10"),
  "place-value-2-002 prove": equals("71+10"),
  "place-value-2-002 step 1": equals("2+1"),
  "place-value-2-002 step 3": equals("32+10"),
  "place-value-2-002 check 1": equals("28+10"),
  "place-value-2-002 check 2": equals("63+10"),
  "place-value-2-002 check 3": equals("54-10"),
  "time-money-2-002": mostMoney,
  "time-money-2-002 prove": leastMoney,
  "time-money-2-002 step 1": equals("10/1"),
  "time-money-2-002 step 2": mostMoney,
  "time-money-2-002 step 3": mostMoney,
  "time-money-2-002 check 1": mostMoney,
  "time-money-2-002 check 2": mostMoney,
  "time-money-2-002 check 3": leastMoney,
  "multiply-divide-5-002": adds("6*8-5*8"),
  "multiply-divide-5-002 prove": adds("6*9-5*9"),
  "multiply-divide-5-002 step 1": equals("3*6"),
  "multiply-divide-5-002 step 2": equals("9*4"),
  "multiply-divide-5-002 step 3": equals("6*7"),
  "multiply-divide-5-002 check 1": equals("9*6"),
  "multiply-divide-5-002 check 2": equals("3*8"),
  "multiply-divide-5-002 check 3": equals("7*4"),
  "fractions-5-002": equals("1/2"),
  "fractions-5-002 prove": equals("1/2"),
  "fractions-5-002 step 1": barShows(2, 4),
  "fractions-5-002 step 2": equals("8/2"),
  "fractions-5-002 step 3": equals("1/2"),
  "fractions-5-002 check 1": equals("1/3"),
  "fractions-5-002 check 2": equals("3/4"),
  "fractions-5-002 check 3": equals("1"),
  "place-value-3-001": equals("4*100+7"),
  "place-value-3-001 prove": equals("6*100+3*10"),
  "place-value-3-001 step 1": equals("3*100"),
  "place-value-3-001 step 2": equals("3*100+2*10"),
  "place-value-3-001 check 1": equals("2*100+9"),
  "place-value-3-001 check 2": equals("8*100+5*10"),
  "place-value-3-001 check 3": equals("5+7*100"),
  "multiply-divide-4-001": groups(3, 5),
  "multiply-divide-4-001 prove": groups(2, 4),
  "multiply-divide-4-001 step 1": (choice, ask) =>
    ask.picture?.kind === "array" &&
    repeats(ask.picture.rows, ask.picture.columns)(choice, ask),
  "multiply-divide-4-001 step 2": repeats(2, 6),
  // 2 and 2 and 2 and 2 is one 2 for each of 4 bikes.
  "multiply-divide-4-001 step 3": ({ label }) =>
    Number(/^the wheels on (\d+) bikes$/.exec(label)?.[1]) === 8 / 2,
  "multiply-divide-4-001 check 1": groups(4, 10),
  "multiply-divide-4-001 check 2": groups(3, 2),
  "multiply-divide-4-001 check 3": groups(3, 7),
  "time-money-3-001": cents("10+10+5"),
  "time-money-3-001 prove": cents("4*5"),
  "time-money-3-001 step 1": cents("3*10"),
  "time-money-3-001 step 2": cents("10+5"),
  "time-money-3-001 step 3": cents("20/1"),
  "time-money-3-001 check 1": cents("10/1"),
  "time-money-3-001 check 2": cents("2*25"),
  "time-money-3-001 check 3": cents("3*5"),
  "fractions-3-001 step 1": barShows(1, 2),
  "fractions-3-001 step 3": equals("1/3"),
  "fractions-3-001 check 2": equals("1/4"),
  "fractions-3-001 check 3": equals("1/2"),
  // Every group has the same number in it.
  "multiply-divide-2-002 step 1": ({ label }) =>
    new Set(label.split(" and ")).size === 1,
  "fractions-1-001": share("1/2"),
  "fractions-1-001 prove": share("1/2"),
  "fractions-1-001 step 1": equals("2/1"),
  "fractions-1-001 step 2": barShows(1, 2),
  "fractions-1-001 step 3": equals("1/4"),
  "fractions-1-001 check 1": share("1-1/2"),
  "fractions-1-001 check 2": share("1/4"),
  "fractions-1-001 check 3": share("1/2+1/2"),
  "fractions-2-001 step 3": barShows(1, 2),
  "add-subtract-3-004": comesTo("9+6"),
  "add-subtract-3-004 prove": comesTo("8+7"),
  "add-subtract-3-004 step 2": equals("10-8"),
  "add-subtract-3-004 step 3": comesTo("8+5"),
  "add-subtract-3-004 check 1": comesTo("7+6"),
  "add-subtract-3-004 check 2": comesTo("9+8"),
  "add-subtract-3-004 check 3": comesTo("6+5"),
  // What is left and what was taken make what there was.
  "add-subtract-4-004": comesTo("64"),
  "add-subtract-4-004 prove": comesTo("83"),
  "add-subtract-4-004 step 2": comesTo("30"),
  "add-subtract-4-004 check 1": comesTo("72"),
  "add-subtract-4-004 check 2": comesTo("91"),
  "add-subtract-4-004 check 3": comesTo("40"),
  "place-value-3-003": between(290, 310),
  "place-value-3-003 prove": between(480, 500),
  "place-value-3-003 step 1": equals("299+1"),
  "place-value-3-003 step 2": equals("300+1"),
  "place-value-3-003 step 3": between(0, 290),
  "place-value-3-003 check 1": between(190, 210),
  "place-value-3-003 check 2": between(795, 805),
  "place-value-3-003 check 3": between(630, 650),
  "place-value-4-003 step 2": most,
  "multiply-divide-3-004": rowsMake(2 * 5),
  "multiply-divide-3-004 prove": rowsMake(3 * 4),
  "multiply-divide-3-004 step 1": equals("2*3"),
  "multiply-divide-3-004 step 2": equals("3*2"),
  "multiply-divide-3-004 step 3": rowsMake(4 * 6),
  "multiply-divide-3-004 check 1": rowsMake(6 * 2),
  "multiply-divide-3-004 check 2": rowsMake(5 * 3),
  "multiply-divide-3-004 check 3": rowsMake(4 * 2),
  "multiply-divide-4-002 step 2": groups(3, 2),
  "word-problems-3-002": comesTo("15-9"),
  "word-problems-3-002 prove": comesTo("16+7"),
  "word-problems-3-002 step 1": comesTo("5+3"),
  "word-problems-3-002 step 2": comesTo("5-3"),
  "word-problems-3-002 step 3": comesTo("12-8"),
  "word-problems-3-002 check 1": comesTo("13-5"),
  "word-problems-3-002 check 2": comesTo("14+6"),
  "word-problems-3-002 check 3": comesTo("11-8"),
  "fractions-3-003 step 1": equals("1/2"),
  "fractions-3-003 step 2": equals("1/2"),
  "fractions-3-004": equals("3/3"),
  "fractions-3-004 prove": equals("4/4"),
  "fractions-3-004 step 1": barShows(2, 2),
  "fractions-3-004 step 2": equals("4/1"),
  "fractions-3-004 step 3": equals("1/3"),
  "fractions-3-004 check 1": equals("2/2"),
  "fractions-3-004 check 2": equals("4/4"),
  "fractions-3-004 check 3": equals("3/3"),
  "word-problems-5-002": comesTo("24/6"),
  "word-problems-5-002 prove": comesTo("7*9"),
  "word-problems-5-002 step 1": comesTo("5*8"),
  "word-problems-5-002 step 2": comesTo("20-14"),
  "word-problems-5-002 step 3": comesTo("18/3"),
  "word-problems-5-002 check 1": comesTo("30-5"),
  "word-problems-5-002 check 2": comesTo("30/5"),
  "word-problems-5-002 check 3": comesTo("30*5"),
  "add-subtract-1-003": comesTo("3+3"),
  "add-subtract-1-003 prove": comesTo("4+4"),
  "add-subtract-1-003 step 1": equals("2+2"),
  "add-subtract-1-003 step 2": comesTo("4"),
  "add-subtract-1-003 step 3": comesTo("5+2"),
  "add-subtract-1-003 check 1": comesTo("5+2"),
  "add-subtract-1-003 check 2": comesTo("1+4"),
  "add-subtract-1-003 check 3": comesTo("5+5"),
  "add-subtract-2-004 step 2": isTrueSum,
  "place-value-1-003": equals("10+7"),
  "place-value-1-003 prove": equals("10+2"),
  "place-value-1-003 step 1": equals("10+0"),
  "place-value-1-003 step 2": equals("10+3"),
  "place-value-1-003 step 3": equals("15-10"),
  "place-value-1-003 check 1": equals("10+9"),
  "place-value-1-003 check 2": equals("4+10"),
  "place-value-1-003 check 3": equals("2*10"),
  "multiply-divide-1-003": sharedFairly(6, 2),
  "multiply-divide-1-003 prove": sharedFairly(10, 2),
  "multiply-divide-1-003 step 1": sharedFairly(4, 2),
  "multiply-divide-1-003 step 2": sharedFairly(8, 2),
  "multiply-divide-1-003 step 3": sharedFairly(6, 3),
  "multiply-divide-1-003 check 1": sharedFairly(12, 2),
  "multiply-divide-1-003 check 2": sharedFairly(9, 3),
  "multiply-divide-1-003 check 3": sharedFairly(12, 3),
  "word-problems-1-003": comesTo("5-2"),
  "word-problems-1-003 prove": comesTo("6+3"),
  "word-problems-1-003 step 2": comesTo("3+2"),
  "word-problems-1-003 step 3": comesTo("8-4"),
  "word-problems-1-003 check 1": comesTo("9-4"),
  "word-problems-1-003 check 2": comesTo("7+2"),
  "word-problems-1-003 check 3": comesTo("10-3"),
  "word-problems-2-004 step 2": equals("6-2"),
  "word-problems-2-004 step 3": equals("7+3"),
  "time-money-1-003": atTime(2, 30),
  "time-money-1-003 prove": atTime(11, 30),
  "time-money-1-003 step 1": equals("30/5"),
  "time-money-1-003 step 2": handBetween,
  "time-money-1-003 step 3": atTime(8, 30),
  "time-money-1-003 check 1": atTime(4, 30),
  "time-money-1-003 check 2": atTime(9, 30),
  "time-money-1-003 check 3": atTime(1, 30),
  "fractions-1-002 step 3": barShows(1, 2),
  "fractions-1-003 step 3": equals("4/2"),
  "fractions-1-004": cupIs((cup, all) => cup === Math.max(...all)),
  "fractions-1-004 prove": cupIs((cup) => cup === 1 / 4),
  "fractions-1-004 step 1": cupIs((cup) => cup === 1 / 2 + 1 / 2),
  "fractions-1-004 step 2": cupIs((cup) => cup === 1 / 2),
  "fractions-1-004 step 3": cupIs((cup) => cup === 1 / 2 / 2),
  "fractions-1-004 check 1": cupIs((cup) => cup > 1 / 2),
  "fractions-1-004 check 2": cupIs((cup) => cup < 1 / 4),
  "fractions-1-004 check 3": cupIs((cup) => cup > 1 / 4 && cup < 1),
  "fractions-2-004 step 3": share("1-2/2"),
  "add-subtract-5-003": nearestHundred(412 + 289),
  "add-subtract-5-003 prove": nearestHundred(598 + 203),
  "add-subtract-5-003 step 1": nearestHundred(412),
  "add-subtract-5-003 step 2": nearestHundred(289),
  "add-subtract-5-003 step 3": equals("400+300"),
  "add-subtract-5-003 check 1": nearestHundred(791 - 302),
  "add-subtract-5-003 check 2": nearestHundred(188 + 211),
  "add-subtract-5-003 check 3": nearestHundred(905 - 598),
  "add-subtract-6-002 step 2": equals("11-5"),
  "add-subtract-6-004 step 3": ({ label }) =>
    label === `between ${500 - 200} and ${500 - 100}`,
  "place-value-5-002": roundsTo(70, 10),
  "place-value-5-002 prove": roundsTo(40, 10),
  "place-value-5-002 step 1": ({ label }) =>
    label === `${Math.floor(68 / 10) * 10} and ${Math.ceil(68 / 10) * 10}`,
  "place-value-5-002 step 2": equals("70-68"),
  "place-value-5-002 step 3": equals("8*10"),
  "place-value-5-002 check 1": roundsTo(300, 100),
  "place-value-5-002 check 2": roundsTo(90, 10),
  "place-value-5-002 check 3": roundsTo(600, 100),
  "place-value-5-004 step 3": equals("(500+600)/2"),
  "place-value-6-003": equals("2*100+13*10+5"),
  "place-value-6-003 prove": equals("4*100+11*10+2"),
  "place-value-6-003 step 1": ({ label }) =>
    label === `${(10 * 10) / 100} hundred`,
  "place-value-6-003 step 2": equals("13*10"),
  "place-value-6-003 step 3": equals("200+130"),
  "place-value-6-003 check 1": equals("1*100+15*10+3"),
  "place-value-6-003 check 2": equals("3*100+12*10"),
  "place-value-6-003 check 3": equals("5*100+2*10+14"),
  "place-value-6-004 step 1": nearestHundred(420),
  "place-value-6-004 step 3": between(450, 500),
  "multiply-divide-5-004 step 1": topProduct,
  "multiply-divide-5-004 step 2": topProduct,
  "multiply-divide-6-003 step 1": comesTo("10/2"),
  "multiply-divide-6-003 step 2": comesTo("10*2"),
  "multiply-divide-6-003 step 3": comesTo("10-2"),
  "multiply-divide-6-004 step 3": equals("6*0"),
  "word-problems-5-004": comesTo("4*6"),
  "word-problems-5-004 prove": comesTo("30-6"),
  "word-problems-5-004 step 2": comesTo("4*6"),
  "word-problems-5-004 step 3": comesTo("24-3"),
  "word-problems-5-004 check 1": comesTo("5*4"),
  "word-problems-5-004 check 2": comesTo("12+8"),
  "word-problems-5-004 check 3": comesTo("18/3"),
  "word-problems-6-002 step 1": nearestHundred(198),
  "time-money-5-004": atTime(6 + 1, 15 + 30),
  "time-money-5-004 prove": atTime(2 + 1, 10 + 20),
  "time-money-5-004 step 1": atTime(6 + 1, 15),
  "time-money-5-004 step 2": atTime(9, 10 + 30),
  "time-money-5-004 step 3": atTime(1 + 1, 5 + 30),
  "time-money-5-004 check 1": atTime(9 + 2, 5 + 10),
  "time-money-5-004 check 2": atTime(3 + 1, 40 + 5),
  "time-money-5-004 check 3": atTime(10 + 1, 15 + 15),
  "time-money-6-004 step 3": lowestPrice,
  "fractions-5-003 step 2": equals("2/4"),
  "fractions-5-004 step 2": equals("2/8"),
  "fractions-5-004 step 3": most,
  "fractions-6-002 step 1": most,
  "fractions-6-003": (choice) => worth(choice) > 1,
  "fractions-6-003 prove": (choice) => worth(choice) > 1,
  "fractions-6-003 step 1": equals("4/1"),
  "fractions-6-003 step 2": equals("(4+1)/4"),
  "fractions-6-003 check 1": (choice) => worth(choice) < 1 / 2,
  "fractions-6-003 check 2": (choice) => worth(choice) > 1,
  "fractions-6-003 check 3": equals("8/8"),
};

/** Tapped math asks about an idea, with no number to work out. */
const NOT_SUMS = [
  "fractions-5-001 step 3",
  "place-value-2-002 step 2",
  "add-subtract-4-001 step 2",
  "place-value-3-001 step 3",
  // What makes a part a half, a third or a fourth.
  "fractions-3-001",
  "fractions-3-001 prove",
  "fractions-3-001 step 2",
  "fractions-3-001 check 1",
  "fractions-4-001 step 3",
  // How to make cups equal, and what could happen in a story.
  "multiply-divide-2-002 step 3",
  "word-problems-2-002 step 2",
  "word-problems-2-002 step 3",
  // Moving things over adds none, and what a check tells you.
  "add-subtract-3-004 step 1",
  "add-subtract-4-004 step 1",
  "add-subtract-4-004 step 3",
  "multiply-divide-4-002 step 3",
  "multiply-divide-4-004 step 3",
  // The number that isn't about toys, and questions a story can answer.
  "word-problems-3-003 step 1",
  "word-problems-3-004 step 1",
  "word-problems-3-004 step 2",
  "word-problems-4-003 step 1",
  "word-problems-4-004 step 1",
  "time-money-3-004 step 2",
  "time-money-3-004 step 3",
  "time-money-4-003 step 3",
  "fractions-3-003 step 3",
  "fractions-4-002 step 3",
  "fractions-4-004 step 3",
  "word-problems-1-003 step 1",
  "word-problems-2-004 step 1",
  "time-money-2-003 step 3",
  "time-money-2-004",
  "time-money-2-004 prove",
  "time-money-2-004 step 1",
  "time-money-2-004 step 2",
  "time-money-2-004 step 3",
  "time-money-2-004 check 1",
  "time-money-2-004 check 2",
  "time-money-2-004 check 3",
  "fractions-1-002 step 2",
  "multiply-divide-6-003",
  "multiply-divide-6-003 prove",
  "multiply-divide-6-003 check 1",
  "multiply-divide-6-003 check 2",
  "multiply-divide-6-003 check 3",
  "word-problems-5-004 step 1",
  "word-problems-6-002 step 3",
  "fractions-6-003 step 3",
];

type Side = "shaded" | "unshaded" | "all";

/** Which parts of its fraction bar each ask is about. */
const BAR_SIDES: Record<string, Side> = {
  "fractions-6-001": "unshaded",
  "fractions-6-001 step 1": "all",
  "fractions-6-001 step 2": "unshaded",
  "fractions-6-001 step 3": "unshaded",
  "fractions-6-001 check 1": "unshaded",
  "fractions-6-001 check 2": "unshaded",
  "fractions-4-001 step 1": "shaded",
  "fractions-4-001 step 2": "all",
  "fractions-2-002": "unshaded",
  "fractions-2-002 step 1": "all",
  "fractions-2-002 step 2": "unshaded",
  "fractions-2-002 step 3": "unshaded",
  "fractions-2-002 check 1": "unshaded",
  "fractions-2-002 check 2": "unshaded",
  "fractions-4-003": "shaded",
  "fractions-4-003 step 1": "all",
  "fractions-4-003 step 2": "shaded",
  "fractions-4-003 step 3": "shaded",
  "fractions-4-003 check 1": "shaded",
  "fractions-4-003 check 2": "shaded",
  "fractions-1-003": "shaded",
  "fractions-1-003 step 1": "shaded",
  "fractions-1-003 step 2": "all",
  "fractions-1-003 step 3": "shaded",
  "fractions-1-003 check 1": "shaded",
  "fractions-1-003 check 2": "shaded",
  "fractions-2-004 step 1": "all",
  "fractions-2-004 step 2": "unshaded",
};

/** Two for each grade, 1 to 3. */
const EVERY_LEVEL: Level[] = [1, 2, 3, 4, 5, 6];

const CENTS = { penny: 1, nickel: 5, dime: 10, quarter: 25 };

const ONES =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " "
  );
const TENS =
  "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) {
    return n % 10
      ? `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`
      : TENS[n / 10];
  }
  const rest = n % 100;
  const hundreds = `${ONES[Math.floor(n / 100)]} hundred`;
  return rest ? `${hundreds} ${numberWords(rest)}` : hundreds;
}

function hasPhrase(text: string, phrase: string): boolean {
  return ` ${normalize(text)} `.includes(` ${normalize(phrase)} `);
}

function words(text: string): string[] {
  return normalize(text).split(" ").filter(Boolean);
}

/** Share of the passage's words that were said, in order. */
function shareRead(passage: string, said: string): number {
  const a = words(passage);
  const b = words(said);
  let row = new Array<number>(b.length + 1).fill(0);
  for (const word of a) {
    const next = [0];
    b.forEach((other, j) => {
      next.push(word === other ? row[j] + 1 : Math.max(row[j + 1], next[j]));
    });
    row = next;
  }
  return row[b.length] / a.length;
}

/** Everything that would give the answer away if it were said first. */
function answersOf(ask: Ask): string[] {
  const { expected } = ask;
  switch (expected.kind) {
    case "number":
      return [String(expected.value), numberWords(expected.value)];
    case "readAloud":
      return [ask.passage ?? ""];
    case "tap":
      return [expected.answer];
    default:
      return expected.accept;
  }
}

interface Part {
  where: string;
  ask: Ask;
  /** What the child hears before answering it. */
  wordings: string[];
}

function partsOf(q: Question): Part[] {
  const { steps } = q.lesson;
  return [
    { where: q.id, ask: q, wordings: [q.say, q.otherWay, q.hint] },
    ...steps.map((step, i) => ({
      where: `${q.id} step ${i + 1}`,
      ask: step.ask,
      wordings: [step.ask.say, step.hint],
    })),
    ...(q.prove
      ? [{ where: `${q.id} prove`, ask: q.prove, wordings: [q.prove.say] }]
      : []),
    ...q.checks.map((ask, i) => ({
      where: `${q.id} check ${i + 1}`,
      ask,
      wordings: [ask.say],
    })),
  ];
}

const PARTS = QUESTIONS.flatMap(partsOf);
const TAPPED = PARTS.filter(({ ask }) => ask.expected.kind === "tap");
const labelsOf = (ask: Ask) => (ask.choices ?? []).map(({ label }) => label);

/**
 * Whether saying the answer first is fair: finding the word that was said, or
 * a picture of it, is the task, or every choice is said alike.
 */
function mayBeSaid(ask: Ask, wording: string): boolean {
  if (ask.expected.kind !== "tap") return false;
  const isMatching =
    ask.quietChoices &&
    (ask.choices!.some((c) => c.picture) ||
      hasPhrase(ask.say, `says ${ask.expected.answer}`));
  return (
    Boolean(isMatching) ||
    labelsOf(ask).every((label) => hasPhrase(wording, label))
  );
}

/** Every sentence the iPad's voice reads, passages in lessons included. */
function spokenIn(q: Question): string[] {
  return [
    q.answer,
    q.lesson.open,
    q.lesson.openAgain,
    ...q.lesson.steps.map((step) => step.answer),
    ...partsOf(q).flatMap((part) => part.wordings),
    ...partsOf(q).flatMap((part) => part.ask.passage ?? []),
    ...partsOf(q).flatMap(({ ask }) =>
      ask.quietChoices ? [] : (ask.choices ?? []).map(({ label }) => label)
    ),
  ];
}

/** Accepted phrases that aren't worth `value`, or that nobody can read. */
function acceptsNotWorth(value: SpokenValue, accept: string[]): string[] {
  return accept.filter((text) => {
    const read = readSpokenValue(text, value.kind);
    return read === null || !isSameValue(read, value);
  });
}

/** What is wrong with a math answer in words, or nothing. */
function valueProblems(ask: Ask, value: SpokenValue | undefined): string[] {
  const { expected } = ask;
  if (expected.kind === "number") {
    return value ? ["a number answer belongs in LESSON_SUMS"] : [];
  }
  // TAPPED_MATH proves those.
  if (expected.kind === "tap") return [];
  if (expected.kind === "readAloud") return ["math isn't read aloud"];
  if (!value) return ["not in VALUES"];
  const mistakes = expected.commonMistakes.filter((text) => {
    const read = readSpokenValue(text, value.kind);
    return read !== null && isSameValue(read, value);
  });
  return [
    ...acceptsNotWorth(value, expected.accept).map((a) => `accepts ${a}`),
    ...mistakes.map((m) => `calls ${m} a mistake`),
  ];
}

/** True when the picture shows the answer. */
function pictureAgrees(
  picture: Picture,
  answer: number | SpokenValue | undefined,
  side?: Side
): boolean {
  if (answer === undefined) return false;
  const isNumber = typeof answer === "number";
  switch (picture.kind) {
    case "tenFrame":
      return (
        isNumber && [picture.filled, 10 - picture.filled, 10].includes(answer)
      );
    case "array":
      return answer === picture.rows * picture.columns;
    case "numberLine":
      return isNumber && answer >= picture.from && answer <= picture.to;
    case "coins": {
      const total = picture.coins.reduce((sum, c) => sum + CENTS[c], 0);
      if (isNumber) return answer === total;
      return answer.kind === "money" && answer.cents === total;
    }
    case "clock": {
      const { hour, minute } = picture;
      if (isNumber) return [hour, minute].includes(answer);
      if (answer.kind === "turn") return answer.minutes === minute;
      return isSameValue(answer, time(hour, minute));
    }
    case "fractionBar": {
      const { parts, shaded } = picture;
      if (!side) return false;
      const meant = { shaded, unshaded: parts - shaded, all: parts }[side];
      return isNumber
        ? answer === meant
        : isSameValue(answer, fraction(meant, parts));
    }
  }
}

const PASSAGE_SKILLS: SkillId[] = ["key-details", "main-idea", "inference"];

/** The question and checks of a passage skill that have no passage. */
function missingPassages(q: Question): string[] {
  if (!PASSAGE_SKILLS.includes(q.skill)) return [];
  return partsOf(q)
    .filter(({ where, ask }) => !where.includes(" step ") && !ask.passage)
    .map(({ where }) => where);
}

/** Phrases with nothing left to compare once they are normalized. */
function emptyPhrases({ expected }: Ask): string[] {
  if (expected.kind !== "phrase" && expected.kind !== "open") return [];
  return [...expected.accept, ...expected.commonMistakes].filter(
    (text) => normalize(text) === ""
  );
}

describe("the sum evaluator", () => {
  it.each([
    ["7*6", 42],
    ["2+3*4", 14],
    ["(2+3)*4", 20],
    ["20-5-3", 12],
    ["24/4/2", 3],
    [" 10 - 7 ", 3],
  ])("works out %s", (sum, value) => {
    expect(evaluateSum(sum)).toBe(value);
  });

  it.each(["", "2+", "(2+3", "2 3", "x", "4/0"])("refuses %p", (sum) => {
    expect(() => evaluateSum(sum)).toThrow();
  });
});

describe("the curriculum's shape", () => {
  it.each(QUESTIONS.map((q) => [q.id, q] as const))("%s is valid", (_, q) => {
    const result = questionSchema.safeParse(q);
    expect(result.error?.issues ?? []).toEqual([]);
  });

  it("has unique ids that say the skill and level", () => {
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      expect(q.id).toMatch(new RegExp(`^${q.skill}-${q.level}-\\d{3}$`));
      expect(questionById(q.id)).toBe(q);
    }
    expect(questionById("nothing-1-001")).toBeUndefined();
  });

  it("has 8 math questions a skill for every grade, spread evenly", () => {
    const math = QUESTIONS.filter((q) => SKILLS[q.skill].subject === "math");
    for (const skill of new Set(math.map((q) => q.skill))) {
      for (const level of EVERY_LEVEL) {
        const count = math.filter(
          (q) => q.skill === skill && q.level === level
        ).length;
        expect([skill, level, count >= 4]).toEqual([skill, level, true]);
      }
    }
  });

  it("wants an operator in a sum", () => {
    const q = questionById("multiply-divide-5-001")!;
    expect(questionSchema.safeParse(q).success).toBe(true);
    expect(questionSchema.safeParse({ ...q, sum: "24" }).success).toBe(false);
  });

  it.each([
    ["grade 1", [1, 2]],
    ["grade 2", [3, 4]],
    ["grade 3", [5, 6]],
  ])("has 24 questions for %s, and a full round", (_, levels) => {
    const grade = QUESTIONS.filter((q) => levels.includes(q.level));
    const count = (subject: Subject) =>
      grade.filter((q) => SKILLS[q.skill].subject === subject).length;
    expect(count("reading")).toBeGreaterThanOrEqual(15);
    expect(count("math")).toBeGreaterThanOrEqual(6);
    expect(count("world")).toBeGreaterThanOrEqual(3);
    expect(grade.some((q) => q.skill === "read-aloud")).toBe(true);
    expect(
      grade.some((q) => q.passage && q.expected.kind !== "readAloud")
    ).toBe(true);
    expect(new Set(grade.map((q) => q.level)).size).toBe(2);
  });
});

/** What the schema says is wrong, or nothing. */
const problems = (
  schema: typeof askSchema | typeof questionSchema,
  value: unknown
) => (schema.safeParse(value).error?.issues ?? []).map((i) => i.message);

describe("tapped and spoken", () => {
  const tap = (labels: string[], answer: string): Ask => ({
    say: "Which one?",
    choices: labels.map((label) => ({ label })),
    expected: { kind: "tap", answer },
  });
  const GOOD = tap(["ship", "sip", "shop"], "ship");
  const FOUR = ["ship", "fish", "shop", "wish"];
  const COUNTED = FOUR.map((word) => tap(FOUR, word));
  const [FIRST, PROVE, ...MORE] = [
    ...COUNTED,
    tap([...FOUR.slice(1), "dish"], "dish"),
  ];

  it("wants 3 or 4 different choices with the answer among them", () => {
    expect(problems(askSchema, GOOD)).toEqual([]);
    const bad: [Ask, RegExp][] = [
      [tap(["ship", "sip"], "ship"), /./],
      [tap(["a", "b", "c", "d", "e"], "a"), /./],
      [tap(["ship", "sip", "Ship"], "ship"), /the same/],
      [tap(["ship", "sip", "shop"], "chip"), /not a choice/],
      [{ ...GOOD, choices: undefined }, /choices go with/],
      [{ ...GOOD, expected: { kind: "number", value: 3 } }, /choices go with/],
      [
        {
          say: "How many?",
          quietChoices: true,
          expected: { kind: "number", value: 3 },
        },
        /no choices/,
      ],
      [
        {
          ...GOOD,
          choices: [
            { label: "ship", picture: { kind: "tenFrame", filled: 1 } },
            { label: "sip" },
            { label: "shop" },
          ],
        },
        /no picture/,
      ],
    ];
    for (const [ask, why] of bad) {
      expect(problems(askSchema, ask).join()).toMatch(why);
    }
  });

  it("wants a target to be a word of its passage", () => {
    const reading = (targets: string[]): Ask => ({
      say: "Read it.",
      passage: "A fish can shop on a ship.",
      expected: { kind: "readAloud", targets },
    });
    expect(problems(askSchema, reading(["ship", "Shop"]))).toEqual([]);
    expect(problems(askSchema, reading(["hip"])).join()).toMatch(/not in/);
    expect(problems(askSchema, reading(["on a"])).join()).toMatch(/one word/);
    expect(problems(askSchema, reading([]))).toHaveLength(1);
  });

  it("wants what each kind of question has, and nothing more", () => {
    const spoken = QUESTIONS.find((q) => q.samples)!;
    const { samples, ...rest } = spoken;
    const steps = rest.lesson.steps.map((step) => ({ ...step, ask: GOOD }));
    const tapped = {
      ...rest,
      ...FIRST,
      passage: undefined,
      sum: undefined,
      lesson: { ...rest.lesson, steps },
      prove: PROVE,
      checks: MORE,
    };
    const talk = spoken.checks[0];
    expect(problems(questionSchema, tapped)).toEqual([]);
    // A spoken question may have tapped steps, but not tapped checks.
    const mixed = { ...spoken, lesson: { ...rest.lesson, steps } };
    expect(problems(questionSchema, mixed)).toEqual([]);
    const bad: [unknown, RegExp][] = [
      [{ ...tapped, checks: MORE.slice(1) }, /3 checks/],
      [{ ...tapped, prove: undefined }, /is proved/],
      [{ ...tapped, samples }, /has samples/],
      [
        { ...tapped, checks: [MORE[0], MORE[1], talk] },
        /the way the question is/,
      ],
      [{ ...tapped, prove: talk }, /every ask/],
      [{ ...tapped, lesson: spoken.lesson }, /every ask/],
      [{ ...spoken, samples: undefined }, /has samples/],
      [{ ...spoken, prove: PROVE }, /is proved/],
      [{ ...spoken, checks: [talk, PROVE] }, /the way the question is/],
      [{ ...spoken, checks: [talk, talk, talk] }, /3 checks/],
    ];
    for (const [question, why] of bad) {
      expect(problems(questionSchema, question).join()).toMatch(why);
    }
    // Only the steps may have 3 choices, and nothing is asked twice.
    const three = tap(["ship", "sip", "dish"], "dish");
    const [one, two] = spoken.checks;
    const refused: [unknown, RegExp][] = [
      [{ ...tapped, choices: GOOD.choices }, /3 choices/],
      [{ ...tapped, prove: three }, /3 choices/],
      [{ ...tapped, checks: [MORE[0], MORE[1], three] }, /3 choices/],
      [{ ...tapped, prove: FIRST }, /asked twice/],
      [{ ...tapped, checks: [MORE[0], MORE[1], PROVE] }, /asked twice/],
      [{ ...tapped, checks: [MORE[0], MORE[1], MORE[0]] }, /asked twice/],
      [{ ...spoken, checks: [one, { ...one }] }, /asked twice/],
      [
        { ...spoken, checks: [two, { ...two, say: ` ${two.say}!` }] },
        /asked twice/,
      ],
      [{ ...tapped, sum: "1+2" }, /a sum is for/],
      [{ ...spoken, sum: "1+2" }, /a sum is for/],
      [{ ...spoken, hearFirst: true }, /heard first/],
      [
        { ...spoken, checks: [one, { ...two, hearFirst: true }] },
        /heard first/,
      ],
    ];
    expect(spoken.expected.kind).not.toBe("number");
    for (const [question, why] of refused) {
      expect(problems(questionSchema, question).join()).toMatch(why);
    }
  });

  it.each([
    ["ship", "ship."],
    ["Ship", "ship"],
    ["it's", "its"],
    ["3", "three"],
    ["1/2", "one half"],
    ["two fourths", "one half"],
    ["3:30", "half past three"],
    ["35 cents", "thirty five cents"],
  ])("takes %p and %p for one choice", (one, other) => {
    expect(problems(askSchema, tap([one, other, "sun"], "sun")).join()).toMatch(
      /the same/
    );
  });

  it("wants a different picture for each choice", () => {
    const shows = (...pictures: Picture[]): Ask => ({
      say: "Which one?",
      choices: pictures.map((picture, i) => ({ label: `pic ${i}`, picture })),
      expected: { kind: "tap", answer: "pic 0" },
    });
    const bar = (shaded: number): Picture => ({
      kind: "fractionBar",
      parts: 4,
      shaded,
    });
    expect(problems(askSchema, shows(bar(1), bar(2), bar(3)))).toEqual([]);
    expect(problems(askSchema, shows(bar(1), bar(2), bar(1))).join()).toMatch(
      /same picture/
    );
    // In another order they are the same coins.
    const [one, two, three] = [
      ["dime", "penny"],
      ["penny", "dime"],
      ["penny"],
    ].map((coins) => ({ kind: "coins", coins }) as Picture);
    expect(problems(askSchema, shows(one, two, three)).join()).toMatch(
      /same picture/
    );
  });

  it("wants a target that can be missed", () => {
    const reading = (passage: string, target: string): Ask => ({
      say: "Read it.",
      passage,
      expected: { kind: "readAloud", targets: [target] },
    });
    const bad: [string, string, RegExp][] = [
      ["She'll ring the bell.", "shell", /not in/],
      ["We're on the ship.", "were", /not in/],
      ["I have twenty two hats.", "twenty", /never be missed/],
      ["I can see the sea.", "sea", /see passes for sea/],
      ["She'd like a red shed.", "shed", /She'd passes for shed/],
    ];
    for (const [passage, target, why] of bad) {
      expect(problems(askSchema, reading(passage, target)).join()).toMatch(why);
    }
    for (const [passage, target] of [
      ["She'll ring the bell.", "bell"],
      ["She'll ring the bell.", "she'll"],
      ["The ship met a ship.", "ship"],
      ["The shell is in a dish.", "shell"],
    ]) {
      expect(problems(askSchema, reading(passage, target))).toEqual([]);
    }
  });
});

describe("the wording", () => {
  it.each(PARTS.map((p) => [p.where, p] as const))(
    "%s doesn't give its answer or passage away",
    (_, { ask, wordings }) => {
      for (const wording of wordings) {
        if (mayBeSaid(ask, wording)) continue;
        for (const answer of answersOf(ask)) {
          expect([wording, answer, hasPhrase(wording, answer)]).toEqual([
            wording,
            answer,
            false,
          ]);
        }
        if (ask.passage) expect(hasPhrase(wording, ask.passage)).toBe(false);
      }
    }
  );

  it("doesn't answer the next ask in the lesson's openings", () => {
    for (const q of QUESTIONS) {
      const { open, openAgain, steps } = q.lesson;
      for (const answer of [...answersOf(q), ...answersOf(steps[0].ask)]) {
        expect([q.id, answer, hasPhrase(open, answer)]).toEqual([
          q.id,
          answer,
          false,
        ]);
      }
      for (const answer of q.checks.flatMap(answersOf)) {
        expect([q.id, answer, hasPhrase(openAgain, answer)]).toEqual([
          q.id,
          answer,
          false,
        ]);
      }
    }
  });

  it("sounds right read by a voice, and keeps to what we talk about", () => {
    for (const q of QUESTIONS) {
      for (const text of spokenIn(q)) {
        expect(text).not.toMatch(
          /[×÷=+*/()[\]%&#—–_]|\d-\d|\b(e\.g|i\.e|etc)\b/
        );
        expect(text).not.toMatch(
          /\b(screen time|rewards?|scores?|tests?|quiz|hurry|quickly)\b/i
        );
      }
    }
  });

  it("tells the right samples from the wrong ones", () => {
    for (const q of QUESTIONS) {
      const { expected, samples, passage } = q;
      if (!samples) continue;
      if (expected.kind === "readAloud") {
        for (const said of samples.right) {
          expect([
            said,
            shareRead(passage!, said) >= RIGHT_PERCENT / 100,
          ]).toEqual([said, true]);
        }
        for (const said of samples.wrong) {
          expect([
            said,
            shareRead(passage!, said) < RIGHT_PERCENT / 100,
          ]).toEqual([said, true]);
        }
        continue;
      }
      const answers = answersOf(q).map(normalize);
      for (const said of samples.wrong) {
        expect(answers).not.toContain(normalize(said));
      }
      if (expected.kind === "number") {
        for (const said of samples.right) {
          expect(answers.some((a) => hasPhrase(said, a))).toBe(true);
        }
      }
    }
  });

  it("has words left in every phrase once it is normalized", () => {
    for (const { where, ask } of PARTS) {
      expect([where, emptyPhrases(ask)]).toEqual([where, []]);
    }
    const expected = {
      kind: "phrase" as const,
      accept: ["wet", "?!", "um"],
      mustInclude: "Says wet.",
      commonMistakes: ["dry", "..."],
    };
    expect(emptyPhrases({ say: "What?", expected })).toEqual([
      "?!",
      "um",
      "...",
    ]);
  });

  it("never lists a mistake as accepted", () => {
    for (const { ask } of PARTS) {
      if (ask.expected.kind !== "phrase" && ask.expected.kind !== "open") {
        continue;
      }
      const accept = ask.expected.accept.map(normalize);
      expect(new Set(accept).size).toBe(accept.length);
      for (const mistake of ask.expected.commonMistakes) {
        expect(accept).not.toContain(normalize(mistake));
      }
    }
  });
});

describe("the choices", () => {
  it.each([
    ["grade 1", [1, 2]],
    ["grade 2", [3, 4]],
    ["grade 3", [5, 6]],
  ])("has at least eight tapped questions for %s", (_, levels) => {
    const tapped = QUESTIONS.filter(
      (q) => levels.includes(q.level) && q.expected.kind === "tap"
    );
    expect(tapped.length).toBeGreaterThanOrEqual(8);
    expect(new Set(tapped.map((q) => q.level)).size).toBe(2);
  });

  it("asks nothing twice in one question", () => {
    for (const q of QUESTIONS) {
      const says = partsOf(q).map(({ ask }) => ask.say + (ask.passage ?? ""));
      expect([q.id, new Set(says).size]).toEqual([q.id, says.length]);
    }
  });

  it("puts right answers in every place", () => {
    const placeOf = (ask: Ask) => labelsOf(ask).indexOf(answersOf(ask)[0]);
    for (const size of [3, 4]) {
      const all = TAPPED.filter(({ ask }) => ask.choices!.length === size);
      for (let place = 0; place < size; place += 1) {
        const share =
          all.filter(({ ask }) => placeOf(ask) === place).length / all.length;
        const isFair = share > 0.6 / size && share < 1.4 / size;
        expect([size, place, isFair]).toEqual([size, place, true]);
      }
    }
    for (const q of QUESTIONS.filter((one) => one.prove)) {
      const places = new Set(partsOf(q).map(({ ask }) => placeOf(ask)));
      expect([q.id, places.size >= 3]).toEqual([q.id, true]);
    }
  });

  it("gives nothing away by length", () => {
    const wordy = TAPPED.filter(({ ask }) =>
      labelsOf(ask).some((label) => words(label).length > 2)
    );
    const sizes = (ask: Ask) => labelsOf(ask).map((label) => label.length);
    let [longest, shortest] = [0, 0];
    for (const { where, ask } of wordy) {
      const all = sizes(ask);
      const [least, greatest] = [Math.min(...all), Math.max(...all)];
      expect([where, greatest - least <= Math.max(8, least * 0.4)]).toEqual([
        where,
        true,
      ]);
      const own = answersOf(ask)[0].length;
      const isAlone = all.filter((size) => size === own).length === 1;
      if (isAlone && own === greatest) longest += 1;
      if (isAlone && own === least) shortest += 1;
    }
    expect(wordy.length).toBeGreaterThan(10);
    expect(longest / wordy.length).toBeLessThanOrEqual(0.45);
    expect(shortest / wordy.length).toBeLessThanOrEqual(0.45);
    // Nor by always taking the longest within one question.
    for (const q of QUESTIONS.filter((one) => one.prove)) {
      const own = wordy.filter(({ where }) => where.startsWith(q.id));
      const won = own.filter(({ ask }) => {
        const [right] = answersOf(ask);
        return labelsOf(ask).every(
          (label) => label === right || label.length < right.length
        );
      });
      expect([q.id, won.length <= own.length / 3]).toEqual([q.id, true]);
    }
  });

  it("writes the choices of one ask alike", () => {
    for (const { where, ask } of TAPPED) {
      const look = labelsOf(ask).map(
        (label) => `${/^[A-Z]/.test(label)} ${label.endsWith(".")}`
      );
      expect([where, new Set(look).size]).toEqual([where, 1]);
    }
  });

  it("reads choices out, unless reading them is the task", () => {
    for (const { where, ask } of TAPPED) {
      const isQuiet =
        where.startsWith("word-reading") ||
        ask.choices!.some((choice) => choice.picture);
      expect([where, Boolean(ask.quietChoices)]).toEqual([where, isQuiet]);
    }
  });
});

describe("the math", () => {
  it("works out every question's number answer", () => {
    for (const q of QUESTIONS) {
      if (q.expected.kind !== "number") {
        expect(q.sum).toBeUndefined();
        continue;
      }
      expect([q.id, evaluateSum(q.sum ?? "")]).toEqual([
        q.id,
        q.expected.value,
      ]);
    }
  });

  it("works out every tapped answer, and that no other choice is right", () => {
    const math = TAPPED.filter(
      ({ where }) =>
        SKILLS[questionById(where.split(" ")[0])!.skill].subject === "math"
    );
    expect(math.map((p) => p.where).sort()).toEqual(
      [...Object.keys(TAPPED_MATH), ...NOT_SUMS].sort()
    );
    for (const { where, ask } of math) {
      if (NOT_SUMS.includes(where)) continue;
      const right = ask.choices!.filter((c) => TAPPED_MATH[where](c, ask));
      expect([where, right.map((c) => c.label)]).toEqual([
        where,
        answersOf(ask),
      ]);
    }
  });

  it("gives nothing for writing the digits in the order they are heard", () => {
    const q = questionById("place-value-2-001")!;
    const heard = (ask: Ask) =>
      (ask.say.match(/\d+/g) ?? []).filter((n) => n !== "10").join("");
    const isRight = (ask: Ask) => answersOf(ask).includes(heard(ask));
    expect(isRight(q.prove!)).toBe(false);
    expect(labelsOf(q.prove!)).toContain(heard(q.prove!));
    // Two of the three checks make a pass.
    expect(q.checks.filter(isRight).length).toBeLessThan(2);
  });

  it("names every pictured choice for what it shows", () => {
    for (const { where, ask } of TAPPED) {
      for (const { label, picture } of ask.choices!) {
        if (!picture) continue;
        const kind = picture.kind === "clock" ? "time" : "fraction";
        const shown = readSpokenValue(label, kind)!;
        expect([where, label, pictureAgrees(picture, shown, "shaded")]).toEqual(
          [where, label, true]
        );
      }
    }
  });

  it("works out every number answer in a lesson or a check", () => {
    for (const q of QUESTIONS) {
      const asks = [...q.lesson.steps.map((step) => step.ask), ...q.checks];
      const table = LESSON_SUMS[q.id];
      const sums = table
        ? [...table.steps, ...table.checks]
        : asks.map(() => null);
      expect([
        q.id,
        sums.map((sum) => (sum === null ? null : evaluateSum(sum))),
      ]).toEqual([
        q.id,
        asks.map(({ expected }) =>
          expected.kind === "number" ? expected.value : null
        ),
      ]);
    }
    const ids = QUESTIONS.map((q) => q.id);
    expect(ids).toEqual(expect.arrayContaining(Object.keys(LESSON_SUMS)));
  });

  it("accepts only what each fraction, time and amount is worth", () => {
    const math = PARTS.filter(
      ({ where }) =>
        SKILLS[questionById(where.split(" ")[0])!.skill].subject === "math"
    );
    for (const { where, ask } of math) {
      if (REASONS.includes(where)) {
        expect([where, ask.expected.kind]).toEqual([where, "open"]);
        continue;
      }
      expect([where, valueProblems(ask, VALUES[where])]).toEqual([where, []]);
    }
    expect(math.map((p) => p.where)).toEqual(
      expect.arrayContaining([...Object.keys(VALUES), ...REASONS])
    );
  });

  it.each<[SpokenValue, string[], string[]]>([
    [
      fraction(5, 8),
      ["5/8", "five eighths", "five out of eight of the tank"],
      ["3/8", "three eighths", "5", "five eighths is full", "8/5"],
    ],
    [fraction(1, 2), ["a half", "half", "one half", "2/4"], ["1/3", "two"]],
    [
      time(7, 30),
      ["7:30", "730", "it's seven thirty", "half past seven"],
      ["eight thirty", "half past 8", "seven", "7:03", "thirty past"],
    ],
    [
      time(6, 45),
      ["six forty five", "quarter to seven", "15 minutes to 7"],
      ["quarter past six", "7:45"],
    ],
    [time(3, 0), ["three o'clock", "3:00"], ["3:30", "three thirty"]],
    [time(7, 5), ["7:05", "seven oh five"], ["seven fifty", "7:50"]],
    [
      { kind: "turn", minutes: 30 },
      ["halfway around", "half of the way", "to the six"],
      ["to the 7", "all the way", "20 minutes"],
    ],
    [
      { kind: "money", cents: 35 },
      ["35 cents", "thirty five cents", "35", "$0.35"],
      ["25 cents", "thirty cents", "35 dollars", "three coins"],
    ],
    [
      { kind: "money", cents: 125 },
      ["a dollar twenty five", "one dollar and 25 cents", "125 cents", "$1.25"],
      ["a dollar", "25 cents", "$12.50"],
    ],
  ])("tells apart what is worth %j", (value, good, bad) => {
    expect(acceptsNotWorth(value, [...good, ...bad])).toEqual(bad);
  });

  it("notices a math answer that is wrong, missing or a mistake", () => {
    const ask = (accept: string[], commonMistakes: string[]): Ask => ({
      say: "What fraction is empty?",
      expected: { kind: "phrase", accept, mustInclude: "-", commonMistakes },
    });
    expect(valueProblems(ask(["5/8"], ["3/8"]), fraction(5, 8))).toEqual([]);
    expect(valueProblems(ask(["5/8"], ["3/8"]), undefined)).toHaveLength(1);
    expect(
      valueProblems(ask(["5/8", "3/8"], ["five eighths"]), fraction(5, 8))
    ).toEqual(["accepts 3/8", "calls five eighths a mistake"]);
  });

  it("draws pictures that agree with their answers", () => {
    for (const { where, ask } of PARTS) {
      if (!ask.picture || ask.expected.kind === "tap") continue;
      const answer =
        ask.expected.kind === "number" ? ask.expected.value : VALUES[where];
      expect([
        where,
        pictureAgrees(ask.picture, answer, BAR_SIDES[where]),
      ]).toEqual([where, true]);
    }
    const bars = PARTS.filter((p) => p.ask.picture?.kind === "fractionBar");
    expect(bars.map((p) => p.where).sort()).toEqual(
      Object.keys(BAR_SIDES).sort()
    );
  });

  it("notices a picture that disagrees", () => {
    const at = (hour: number): Picture => ({ kind: "clock", hour, minute: 30 });
    expect(pictureAgrees(at(7), time(7, 30))).toBe(true);
    expect(pictureAgrees(at(8), time(7, 30))).toBe(false);

    const bar: Picture = { kind: "fractionBar", parts: 8, shaded: 3 };
    expect(pictureAgrees(bar, fraction(5, 8), "unshaded")).toBe(true);
    expect(pictureAgrees(bar, fraction(5, 8), "shaded")).toBe(false);
    expect(pictureAgrees(bar, fraction(3, 8), "unshaded")).toBe(false);
    expect(pictureAgrees(bar, 3, "unshaded")).toBe(false);
    expect(pictureAgrees(bar, 5)).toBe(false);

    const coins: Picture = { kind: "coins", coins: ["quarter", "dime"] };
    expect(pictureAgrees(coins, { kind: "money", cents: 35 })).toBe(true);
    expect(pictureAgrees(coins, { kind: "money", cents: 30 })).toBe(false);
    expect(pictureAgrees(coins, 30)).toBe(false);
  });
});

describe("reading", () => {
  it("keeps reading-aloud passages short enough to record", () => {
    for (const q of QUESTIONS) {
      for (const { where, ask } of partsOf(q)) {
        if (ask.expected.kind !== "readAloud") continue;
        const most = q.level <= 2 ? 20 : q.level <= 4 ? 45 : 60;
        expect([where, words(ask.passage!).length <= most]).toEqual([
          where,
          true,
        ]);
      }
    }
  });

  it("teaches the reading skills by hearing it, then reading it back", () => {
    for (const q of QUESTIONS) {
      const isReadingItself =
        q.skill === "word-reading" || q.skill === "read-aloud";
      const { kind } = q.expected;
      if (q.skill !== "word-reading" || kind !== "tap") {
        expect(kind === "readAloud").toBe(isReadingItself);
      }
      if (kind !== "readAloud") continue;
      for (const { ask } of q.lesson.steps) {
        expect(ask.expected.kind).toBe("readAloud");
        expect(ask.hearFirst).toBe(true);
        expect(hasPhrase(q.passage!, ask.passage!)).toBe(true);
      }
      for (const ask of q.checks) expect(ask.expected.kind).toBe("readAloud");
    }
  });

  it("says which words every word reading line practises", () => {
    for (const q of QUESTIONS) {
      if (q.skill !== "word-reading") continue;
      for (const { where, ask } of partsOf(q)) {
        if (ask.expected.kind !== "readAloud") continue;
        expect([where, ask.expected.targets?.length ?? 0]).not.toEqual([
          where,
          0,
        ]);
      }
    }
  });

  it("reads a passage to the child only inside a lesson", () => {
    for (const q of QUESTIONS) {
      expect(q.hearFirst).toBeUndefined();
      for (const ask of q.checks) expect(ask.hearFirst).toBeUndefined();
      for (const { ask } of q.lesson.steps) {
        expect(Boolean(ask.hearFirst)).toBe(Boolean(ask.passage));
      }
    }
  });

  it("has a passage wherever the skill is about one", () => {
    for (const q of QUESTIONS) expect(missingPassages(q)).toEqual([]);
    const q = questionById("inference-2-001")!;
    const [first, second] = q.checks;
    expect(
      missingPassages({
        ...q,
        passage: undefined,
        checks: [first, { ...second, passage: undefined }],
      })
    ).toEqual(["inference-2-001", "inference-2-001 check 2"]);
  });

  it("gives a child at least three words at a time to read back", () => {
    for (const { where, ask } of PARTS) {
      if (ask.expected.kind !== "readAloud") continue;
      expect([where, words(ask.passage!).length >= 3]).toEqual([where, true]);
    }
  });

  it("gives each check about a passage a new one of its own", () => {
    for (const q of QUESTIONS) {
      if (!q.passage) continue;
      const others = [...(q.prove ? [q.prove] : []), ...q.checks];
      const all = [q.passage, ...others.map((ask) => ask.passage)];
      expect(all.every(Boolean)).toBe(true);
      expect(new Set(all).size).toBe(all.length);
      // A step only ever carries the question's own words.
      for (const { ask } of q.lesson.steps) {
        if (ask.passage) {
          expect(hasPhrase(q.passage, ask.passage)).toBe(true);
        }
      }
    }
  });
});
