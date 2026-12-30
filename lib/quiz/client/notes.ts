import type { MicNote } from "./mic";

// What goes wrong, in words. They are on the screen and said aloud, because
// a child may not read yet.

export const MIC_NOTES: Record<MicNote, string> = {
  slow: "The microphone was slow to wake up. Not your fault.",
  too_short: "That was a quick one. Hold it down while you talk.",
  silent: "I didn’t hear a thing. Is something covering the microphone?",
  lost: "Something cut us off. Tell me again.",
  broken: "That one slipped away. Tell me again.",
};

export const NO_MIC = {
  title: "I can’t hear you yet",
  detail: "Ask your grown-up to help with the microphone.",
};

export type Notice = "say_it_again" | "other_ipad";

export const NOTICES: Record<Notice, string> = {
  say_it_again: "That one didn’t reach me. Tell me once more.",
  other_ipad: "This one is being answered on another iPad too.",
};

/** Said between a passage that was read to them and its question. */
export const QUESTION_NEXT = "Here’s the question.";

/** Said when it asks something else now, or they go on answering the last one. */
export const NEW_ONE = "Here’s a new one.";

/** The same, when it is about the question they are on: they are getting there. */
export const NEXT_STEP = "Next step.";
export const NEARLY_THERE = "Nearly there!";

/** Said when there is only something to read on the screen, and shown there. */
export const READ_FIRST =
  "Read this one in your head. Tell me when you’ve read it.";

/** Said before the first question that is answered by talking. */
export const HOW_TO_TALK =
  "When it’s your turn, hold the pink bubble down and talk. My pen jumps when I can hear you.";

/** Said as they tap who they are. Never their name: see KidHome's `spoken`. */
export const HELLO = "Hi there!";

/** Said by each voice, for a child who is choosing one. */
export const THIS_IS_ME = "Hi! I'm Dunno.";
