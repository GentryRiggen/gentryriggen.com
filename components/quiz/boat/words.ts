import type { Day, KidBoat, KidRoom } from "@/lib/quiz/boat/view";
import { shown } from "../look";
import { roomInfo } from "./rooms";

// What Dunno says about the boat. All of it is on the screen as well.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
/** The same month may be another year's by then. */
const LONG_AGO_DAYS = 300;

const numbers = (day: Day) => day.split("-").map(Number);
function noonOf(day: Day): number {
  const [year, month, date] = numbers(day);
  return Date.UTC(year, month - 1, date, 12);
}

/** Today, where this iPad is. */
export function todayHere(now = new Date()): Day {
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/** A day as somebody of seven thinks of it: under a sheet, and in a sentence. */
export function dayWords(day: Day, today: Day): { title: string; in: string } {
  const ago = Math.round((noonOf(today) - noonOf(day)) / DAY_MS);
  // Below 0 one of the two clocks is off.
  if (ago <= 0) return { title: "Today", in: "today" };
  if (ago === 1) return { title: "Yesterday", in: "yesterday" };
  if (ago < 7) {
    const name = WEEKDAYS[new Date(noonOf(day)).getUTCDay()];
    return { title: name, in: `on ${name}` };
  }
  if (ago >= LONG_AGO_DAYS) {
    return { title: "Long ago", in: "a long time ago" };
  }
  const [, month, date] = numbers(day);
  const name = MONTHS[month - 1];
  if (date <= 10) return { title: `Early ${name}`, in: `in early ${name}` };
  return date <= 20
    ? { title: `Mid ${name}`, in: `in the middle of ${name}` }
    : { title: `Late ${name}`, in: `in late ${name}` };
}

export const isNewBoat = ({ rooms }: KidBoat) =>
  Object.values(rooms).every(({ ink, isTold }) => ink === "none" && !isTold);

export interface Line {
  /** Smaller, over it. */
  first?: string;
  words: string;
}

export const aloud = ({ first, words }: Line) =>
  first ? `${first} ${words}` : words;

export function boatSays(boat: KidBoat, today: Day): Line {
  if (isNewBoat(boat)) {
    return { words: "This is our boat! Teach me, and we ink it in." };
  }
  const { next } = boat;
  if (!next) {
    const isAll = Object.values(boat.rooms).every(({ ink }) => ink === "full");
    return {
      words: isAll
        ? "All of it is inked in. What a boat!"
        : "I’ve run out of rooms to ink in. What a boat!",
    };
  }
  const { rightOn } = boat.rooms[next];
  return {
    ...(rightOn && { first: `You got one ${dayWords(rightOn, today).in}.` }),
    words: `Next up: ${roomInfo(next).name}.`,
  };
}

export function mastSays(best: number): Line {
  return {
    words: `Your highest climb: ${best === 1 ? "1 ledge" : `${best}\u00a0ledges`}.`,
  };
}

/** About one room, a sentence at a time. */
export function roomSays(room: KidRoom, today: Day): string[] {
  const { ink, then, now, rightOn, isTold, more } = room;
  const says: string[] = [];
  if (then) {
    says.push(
      "This one stumped you.",
      now ? "Now you’ve got it!" : "We’ll have another look at it."
    );
  }
  if (ink === "full") {
    if (!then) says.push("You got these on two different days. It’s inked in!");
    if (more > 0) says.push("You got harder ones too.");
  } else if (rightOn) {
    // Said already, when it is the very one they are looking at.
    if (!(then && now))
      says.push(`You got one ${dayWords(rightOn, today).in}.`);
    says.push("Get one on another day, and we ink it in.");
  } else if (now) {
    says.push("You got one!", "Get two more on different days to ink it in.");
  } else if (ink === "line") {
    if (!then) says.push("We’ve made a start, and the ink is still wet.");
    says.push("Get one on two different days, and we ink it in.");
  } else {
    says.push("I haven’t asked you about this yet.");
  }
  if (isTold) says.push("I got in a muddle, and you told me why!");
  return says;
}

export type Look = "none" | "line" | "full" | "told" | "more";

/** What each look of a room means. */
export const LOOKS: Record<Look, string> = {
  none: "Not yet",
  line: "Still drying",
  full: "You got it",
  told: "You told me why",
  more: "Harder ones too",
};

/** How a room looks, for whoever can't see it. */
export function lookOf({ ink, isTold, more }: KidRoom, isNext: boolean) {
  return [
    LOOKS[ink],
    ...(more > 0 ? [LOOKS.more] : []),
    ...(isTold ? [LOOKS.told] : []),
    ...(isNext ? ["Next"] : []),
  ].join(", ");
}

/** What is on a sheet, to be read out: it isn't always a sentence. */
export function sentence(text: string): string {
  const capital = text.charAt(0).toUpperCase() + text.slice(1);
  return shown(/[.!?]$/.test(text) ? capital : `${capital}.`);
}
