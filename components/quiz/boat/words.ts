import type { Wish } from "@/lib/quiz/boat/changed";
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
  const { next, up } = boat;
  const news = up && `You’re ready for harder ones: ${roomInfo(up).name}!`;
  if (!next && news) return { words: news };
  if (!next) {
    const isAll = Object.values(boat.rooms).every(({ ink }) => ink === "full");
    return {
      words: isAll
        ? "All of it is inked in. What a boat!"
        : "Nothing new to ink in right now. What a boat!",
    };
  }
  const { rightOn } = boat.rooms[next];
  const first =
    news ?? (rightOn && `You got one ${dayWords(rightOn, today).in}.`);
  return {
    ...(first && { first }),
    words: `Next up: ${roomInfo(next).name}.`,
  };
}

export function mastSays(best: number): Line {
  return {
    words: `Your highest climb: ${best === 1 ? "1 ledge" : `${best}\u00a0ledges`}.`,
  };
}

const NAPPING = "This room is having a nap while the others catch up.";

/** What they may ask of a room, and what he says to that. */
export const WISHES: Record<Wish, { button: string; done: string }> = {
  wake: {
    button: "Wake it up",
    done: "It’s awake! I’ll ask you about it again.",
  },
  ask: { button: "Ask me one next time", done: "I’ll ask you one next time." },
};

/** They have had all there is for now, so nothing is promised. */
export const NONE_NEW = "I don’t have a new one about this right now.";

/** null: there is nothing to ask of it. */
export const wishFor = ({ isResting, mayAsk }: KidRoom): Wish | null =>
  isResting ? "wake" : mayAsk ? "ask" : null;

/** About one room, a sentence at a time. */
export function roomSays(room: KidRoom, today: Day): string[] {
  const { ink, then, now, rightOn, isTold, more, isResting } = room;
  const says: string[] = [];
  if (then) {
    says.push(
      "This one stumped you.",
      now ? "Now you’ve got it!" : "We’ll have another look at it."
    );
  }
  if (ink === "full") {
    if (!then) says.push("You got these on two different days. It’s inked in!");
    if (more > 0 && !isResting) says.push("You got harder ones too.");
  } else if (rightOn) {
    // Said already, when it is the very one they are looking at.
    if (!(then && now))
      says.push(`You got one ${dayWords(rightOn, today).in}.`);
    if (!isResting) says.push("Get one on another day, and we ink it in.");
  } else if (now) {
    says.push("You got one!");
    if (!isResting) says.push("Get two more on different days to ink it in.");
  } else if (ink === "line") {
    if (!then) says.push("We’ve made a start, and the ink is still wet.");
    if (!isResting) {
      says.push("Get one on two different days, and we ink it in.");
    }
  } else {
    says.push("I haven’t asked you about this yet.");
  }
  if (isTold && !isResting) {
    says.push("I got in a muddle, and you told me why!");
  }
  if (isResting) says.push(NAPPING);
  if (room.isAsked) says.push(WISHES.ask.done);
  return says;
}

export type Look = "none" | "line" | "full" | "told" | "more" | "nap";

/** What each look of a room means. */
export const LOOKS: Record<Look, string> = {
  none: "Not yet",
  line: "Still drying",
  full: "You got it",
  told: "You told me why",
  more: "Harder ones too",
  nap: "Having a nap",
};

/** How a room looks, for whoever can't see it. */
export function lookOf(
  { ink, isTold, more, isResting }: KidRoom,
  isNext: boolean
) {
  return [
    LOOKS[ink],
    ...(more > 0 ? [LOOKS.more] : []),
    ...(isTold ? [LOOKS.told] : []),
    ...(isResting ? [LOOKS.nap] : []),
    ...(isNext ? ["Next"] : []),
  ].join(", ");
}

/** What is on a sheet, to be read out: it isn't always a sentence. */
export function sentence(text: string): string {
  const capital = text.charAt(0).toUpperCase() + text.slice(1);
  return shown(/[.!?]$/.test(text) ? capital : `${capital}.`);
}
