import { normalize } from "./normalize";
import { canonical } from "./numbers";

/** What an answer that isn't a plain number is worth. */
export type SpokenValue =
  | { kind: "fraction"; top: number; bottom: number }
  | { kind: "time"; hour: number; minute: number }
  /** How far the long hand has gone since the hour. */
  | { kind: "turn"; minutes: number }
  | { kind: "money"; cents: number };

/** Eights for eighths is the transcriber. */
const BOTTOMS: [RegExp, number][] = [
  [/^(half|halves)$/, 2],
  [/^thirds?$/, 3],
  [/^(fourth|quarter)s?$/, 4],
  [/^fifths?$/, 5],
  [/^sixths?$/, 6],
  [/^sevenths?$/, 7],
  [/^(eighths?|eights)$/, 8],
  [/^ninths?$/, 9],
  [/^tenths?$/, 10],
  [/^twel(fth|ve)s?$/, 12],
];

function fraction(said: string): SpokenValue | null {
  const figures = /^(\d+)(?:\/| out of | over )(\d+)$/.exec(said);
  if (figures) {
    const [top, bottom] = [Number(figures[1]), Number(figures[2])];
    return bottom > 0 ? { kind: "fraction", top, bottom } : null;
  }
  const spoken = /^(?:(\d+|a) )?([a-z]+)$/.exec(said);
  const bottom = BOTTOMS.find(([word]) => spoken && word.test(spoken[2]))?.[1];
  if (!spoken || !bottom) return null;
  const top = spoken[1] && spoken[1] !== "a" ? Number(spoken[1]) : 1;
  return { kind: "fraction", top, bottom };
}

function clock(hour: number, minute: number): SpokenValue | null {
  const isOnClock = hour >= 1 && hour <= 12 && minute <= 59;
  return isOnClock ? { kind: "time", hour, minute } : null;
}

function time(said: string): SpokenValue | null {
  const written = /^(\d{1,2}) ?(\d\d)$/.exec(said);
  if (written) return clock(Number(written[1]), Number(written[2]));
  const oClock = /^(\d{1,2})(?: oclock| (?:oh|o) (\d))$/.exec(said);
  if (oClock) return clock(Number(oClock[1]), Number(oClock[2] ?? 0));
  const past =
    /^(half|a quarter|quarter|\d+(?= minutes?)) ?(?:minutes? )?(past|after|to|till) (\d+)$/.exec(
      said
    );
  if (!past) return null;
  const minutes =
    past[1] === "half" ? 30 : /quarter/.test(past[1]) ? 15 : Number(past[1]);
  const hour = Number(past[3]);
  if (past[2] === "past" || past[2] === "after") return clock(hour, minutes);
  return clock(hour === 1 ? 12 : hour - 1, 60 - minutes);
}

function turn(said: string): SpokenValue | null {
  if (
    /^(half( (of )?(it|the way|the clock|a circle))?|half ?way( around)?)$/.test(
      said
    )
  ) {
    return { kind: "turn", minutes: 30 };
  }
  const minutes = /^(\d+) minutes$/.exec(said);
  if (minutes) return { kind: "turn", minutes: Number(minutes[1]) };
  const mark = /^(?:down )?to the (\d+)$/.exec(said);
  return mark ? { kind: "turn", minutes: Number(mark[1]) * 5 } : null;
}

function money(said: string): SpokenValue | null {
  const cents = /^(\d+)(?: cents?)?$/.exec(said);
  if (cents) return { kind: "money", cents: Number(cents[1]) };
  // "$1.75", as a transcriber writes it.
  const written = /^(\d+)\.(\d\d)$/.exec(said);
  if (written) {
    const [whole, rest] = [Number(written[1]), Number(written[2])];
    return { kind: "money", cents: whole * 100 + rest };
  }
  const dollars = /^(\d+|a) dollars?(?: (?:and )?(\d+)(?: cents?)?)?$/.exec(
    said
  );
  if (!dollars) return null;
  const whole = dollars[1] === "a" ? 1 : Number(dollars[1]);
  return { kind: "money", cents: whole * 100 + Number(dollars[2] ?? 0) };
}

const READERS = { fraction, time, money };

/**
 * Reads an accepted answer as that kind of value, or null when any of it isn't
 * understood: a new way of saying one has to be added here on purpose.
 */
export function readSpokenValue(
  text: string,
  kind: SpokenValue["kind"]
): SpokenValue | null {
  // `canonical` would make the 05 in 7:05 a 5.
  const figures = normalize(text).replace(/^its /, "");
  if (kind === "time" && /^[\d ]+$/.test(figures)) return time(figures);

  const said = canonical(text).replace(/^its /, "");
  if (kind === "turn") return turn(said);
  return READERS[kind](said.replace(/ (of the \w+|is empty)$/, ""));
}

export function isSameValue(a: SpokenValue, b: SpokenValue): boolean {
  if (a.kind === "fraction" && b.kind === "fraction") {
    return a.top * b.bottom === b.top * a.bottom;
  }
  return JSON.stringify(a) === JSON.stringify(b);
}
