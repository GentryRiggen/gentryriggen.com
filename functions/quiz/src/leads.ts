import { COMEBACKS } from "@/lib/quiz/comeback";
import { OFFER, TRICKY_LEADS } from "./tricky";
import type { Answered, Feedback } from "@/lib/quiz/round/machine";

// The little phrases the iPad says after an answer. They are never about how
// long anything took, what a round earns, or how somebody else did.

type Phrases = readonly [string, ...string[]];

const YES: Phrases = ["Yes!", "That's right!", "You got it!", "Yes, exactly!"];

const PROVE: Phrases = [
  "Yes! Now try one like it.",
  "That's right! Here is another one like it.",
  "You got it! Let's see one more of those.",
];

/** Nearly read, so never a word about it being wrong. */
const ONCE_MORE: Phrases = [
  "I heard most of that. Read it to me once more.",
  "Nice reading. Let me hear it once more.",
  "I want to be sure I heard every word. Read it once more for me.",
];

/** Said to a voice, to typing, and when it was our machine that failed. */
const SAY_AGAIN: Phrases = [
  "I didn't quite get that. Can you tell me again?",
  "Oops, I missed that. Tell me once more.",
  "Sorry, that didn't reach me. Can you try it again?",
];

/** Also for the last question, so nothing about a next one. */
const MOVE_ON: Phrases = [
  "Thank you! I'll keep that one for your grown-up to hear.",
  "I'll save that one, so your grown-up can hear it.",
  "Thanks! Your grown-up will listen to that one.",
];

/** How a hint or an explanation begins, by what the child had just said. */
const OPENERS: Record<"wrong" | "close" | "dont_know" | "unclear", Phrases> = {
  wrong: ["Not quite.", "Good try, but not that one.", "Hmm, not quite."],
  close: ["Almost!", "So close!", "Nearly!"],
  dont_know: ["That's okay.", "Thanks for telling me.", "We can work it out."],
  unclear: ["That was hard to hear.", "I had trouble hearing that."],
};

/** After reading aloud there is no "that one" to have picked. */
const MISREAD: Phrases = [
  "Good try.",
  "Thanks for reading that to me.",
  "That was a tricky one.",
];

/** Nothing was heard, so it can't have been hard to hear. */
const UNCLEAR_TYPED: Phrases = [
  "I didn't quite get that.",
  "I wasn't sure what that said.",
];

/** Before the last thing in a round, when Dunno has worked something out. */
const CHECK_ME: Phrases = [
  "Last one, and it's my turn. Check my work.",
  "Now you check me. I worked one out by myself.",
  "One more, and now you are the teacher.",
];

/** What Dunno says while his own work is checked. Never that they were wrong. */
const CHECKING: Record<"agreed" | "missed" | "really" | "looked", Phrases> = {
  agreed: ["Phew, thank you!", "Hooray, I got one!", "Oh good, I wasn't sure."],
  missed: [
    "Hmm, let me look at it again.",
    "Wait, I want to check that once more.",
    "Let's look at it together.",
  ],
  really: ["Oh! Tell me more.", "Really? Help me out.", "Oh no. Show me."],
  looked: [
    "You are right, something is off. I see it now.",
    "Thank you. Now I see it.",
    "You caught me. Let me fix it.",
  ],
};

/** After an answer, when the same thing is asked once more. */
const NOW_YOU: Phrases = [
  "Now you tell me.",
  "Your turn to tell me.",
  "Let's hear you say it.",
];

/** The same turn always gets the same words, so a reload doesn't change them. */
const pick = (phrases: Phrases, turn: number) => phrases[turn % phrases.length];

export const checkLead = (
  said: keyof typeof CHECKING | "check_me",
  turn: number
): string => pick(said === "check_me" ? CHECK_ME : CHECKING[said], turn);

export const thenAskedAgain = (answer: string, turn: number) =>
  `${answer} ${pick(NOW_YOU, turn)}`;

/** `text` is the question's own: a hint, an answer or an explanation. */
export function leadFor(
  feedback: Feedback,
  verdict: Answered,
  turn: number,
  text: string,
  { isTyped, isReading }: { isTyped: boolean; isReading: boolean }
): string {
  switch (feedback) {
    case "yes":
      return [pick(YES, turn), text].filter(Boolean).join(" ");
    case "prove":
      return pick(PROVE, turn);
    case "once_more":
      return pick(ONCE_MORE, turn);
    case "say_again":
      return pick(SAY_AGAIN, turn);
    case "move_on":
      return pick(MOVE_ON, turn);
    case "hint":
    case "lesson":
    case "step_answer":
    case "explain_again":
    case "answer": {
      const heard = verdict === "unheard" ? "unclear" : verdict;
      const said =
        heard === "close" || heard === "dont_know" || heard === "unclear"
          ? heard
          : "wrong";
      const phrases =
        said === "unclear" && isTyped
          ? UNCLEAR_TYPED
          : said === "wrong" && isReading
            ? MISREAD
            : OPENERS[said];
      return `${pick(phrases, turn)} ${text}`;
    }
  }
}

export const ALL_PHRASES: readonly string[] = [
  ...YES,
  ...PROVE,
  ...ONCE_MORE,
  ...SAY_AGAIN,
  ...MOVE_ON,
  ...MISREAD,
  ...UNCLEAR_TYPED,
  ...NOW_YOU,
  ...Object.values(COMEBACKS),
  ...Object.values(TRICKY_LEADS),
  ...Object.values(OFFER),
  ...Object.values(OPENERS).flat(),
  ...CHECK_ME,
  ...Object.values(CHECKING).flat(),
];
