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

/** Said before the first question that is answered by talking. */
export const HOW_TO_TALK =
  "When you want to tell me, hold the big button down and talk. Or tap it once, talk, and tap it again.";
