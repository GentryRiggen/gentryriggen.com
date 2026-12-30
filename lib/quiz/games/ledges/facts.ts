// The sums of the ledge game: made here, along a ladder from adding within ten
// to dividing by nine. Pure: whoever deals says what is random.

export type Random = () => number;
export type Op = "+" | "−" | "×" | "÷";

export interface Sum {
  /** What there is to remember. 3 + 4 and 4 + 3 are one, and 47 + 38 is 7 + 8. */
  id: string;
  rung: number;
  a: number;
  op: Op;
  b: number;
  /** What comes after "=". */
  total: number;
  /** What the ledges are asked for: the total, or in "7 + _ = 10" the 3. */
  answer: number;
  isGap: boolean;
}

interface Rung {
  /** What it is, after "You are on to …". */
  about: string;
  /** How long one takes, beside a small adding sum. */
  load: number;
  ids: string[];
}

const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Every pair of them that `keeps` likes, as "sign a,b". */
const pairs = (
  sign: string,
  as: number[],
  bs: number[],
  keeps: (a: number, b: number) => boolean
) =>
  as.flatMap((a) =>
    bs.filter((b) => keeps(a, b)).map((b) => `${sign}${a},${b}`)
  );

const DIGITS = span(1, 9);
const TABLE = span(2, 10);
const EASY = [2, 5, 10];
const MIDDLE = [3, 4];
const HARD = [6, 7, 8, 9];

/** a ≤ b, and as hard as its easier half. */
const table = (easier: number[], these: number[]) =>
  pairs("×", TABLE, TABLE, (a, b) => {
    const isIn = (group: number[]) => group.includes(a) || group.includes(b);
    return a <= b && isIn(these) && !isIn(easier);
  });
const divided = (by: number[]) => pairs("÷", by, TABLE, () => true);

export const LADDER: readonly Rung[] = [
  {
    about: "adding up to ten",
    load: 1,
    ids: pairs("+", DIGITS, DIGITS, (a, b) => a <= b && a + b <= 10),
  },
  {
    about: "taking away from ten",
    load: 1.15,
    ids: pairs("−", span(2, 10), DIGITS, (a, b) => a > b),
  },
  {
    about: "adding up to twenty",
    load: 1.35,
    ids: pairs("+", TABLE, TABLE, (a, b) => a <= b && a + b > 10),
  },
  {
    about: "taking away from the teens",
    load: 1.6,
    ids: pairs("−", span(11, 18), TABLE, (a, b) => a - b < 10 && b < 10),
  },
  {
    about: "making tens",
    load: 1.3,
    ids: DIGITS.map((a) => `m${a},${10 - a}`),
  },
  {
    about: "big sums",
    load: 2,
    ids: [
      ...pairs("p", DIGITS, DIGITS, (a, b) => a <= b && a + b < 10),
      ...pairs("t", DIGITS, DIGITS, (a, b) => a > b),
    ],
  },
  {
    about: "big sums that go over a ten",
    load: 2.7,
    ids: [
      ...pairs("p", DIGITS, DIGITS, (a, b) => a <= b && a + b >= 10),
      ...pairs("t", DIGITS, DIGITS, (a, b) => a < b),
    ],
  },
  { about: "twos, fives and tens", load: 1.2, ids: table([], EASY) },
  { about: "threes and fours", load: 1.4, ids: table(EASY, MIDDLE) },
  {
    about: "sixes to nines",
    load: 1.6,
    ids: table([...EASY, ...MIDDLE], HARD),
  },
  { about: "dividing by two, five and ten", load: 1.4, ids: divided(EASY) },
  { about: "dividing by three and four", load: 1.5, ids: divided(MIDDLE) },
  { about: "dividing by six to nine", load: 1.7, ids: divided(HARD) },
];

export const TOP_RUNG = LADDER.length - 1;

const RUNG_OF: Record<string, number> = Object.fromEntries(
  LADDER.flatMap(({ ids }, rung) => ids.map((id) => [id, rung]))
);

export const isFact = (id: string) =>
  Object.prototype.hasOwnProperty.call(RUNG_OF, id);
export const rungOf = (id: string) => RUNG_OF[id] ?? 0;

const between = (from: number, to: number, random: Random) =>
  from + Math.floor(random() * (to - from + 1));

/** Said both ways round, because it is the same thing to know. */
const eitherWay = (a: number, b: number, random: Random): [number, number] =>
  random() < 0.5 ? [a, b] : [b, a];

/** The fact as a sum to work out. The big ones have other tens every time. */
export function sumOf(id: string, random: Random): Sum {
  const rung = rungOf(id);
  const [x, y] = id.slice(1).split(",").map(Number);
  const make = (a: number, op: Op, b: number, total: number): Sum => ({
    id,
    rung,
    a,
    op,
    b,
    total,
    answer: total,
    isGap: false,
  });
  switch (id[0]) {
    case "−":
      return make(x, "−", y, x - y);
    case "×": {
      const [a, b] = eitherWay(x, y, random);
      return make(a, "×", b, a * b);
    }
    case "÷":
      return make(x * y, "÷", x, y);
    case "m": {
      // As often to ten itself as to any other ten.
      const tens = random() < 0.5 ? 0 : between(1, 8, random) * 10;
      return {
        ...make(tens + x, "+", y, tens + 10),
        answer: y,
        isGap: true,
      };
    }
    case "p": {
      const [a, b] = eitherWay(x, y, random);
      const carry = x + y >= 10 ? 1 : 0;
      const first = between(1, 7 - carry, random);
      const second = between(1, 8 - carry - first, random);
      return make(
        first * 10 + a,
        "+",
        second * 10 + b,
        (first + second) * 10 + a + b
      );
    }
    case "t": {
      const second = between(1, 6, random);
      const first = between(second + 1, 8, random);
      const [a, b] = [first * 10 + x, second * 10 + y];
      return make(a, "−", b, a - b);
    }
    default: {
      const [a, b] = eitherWay(x, y, random);
      return make(a, "+", b, a + b);
    }
  }
}

/** 47 + 38, and not 7 + 8: other numbers every time. */
export const isBig = ({ id }: Sum) => /^[pt]/.test(id);

const SPOKEN: Record<Op, string> = {
  "+": "plus",
  "−": "take away",
  "×": "times",
  "÷": "divided by",
};

export const written = ({ a, op, b, total }: Sum) =>
  `${a} ${op} ${b} = ${total}`;
export const spoken = ({ a, op, b, total }: Sum) =>
  `${a} ${SPOKEN[op]} ${b} is ${total}`;
