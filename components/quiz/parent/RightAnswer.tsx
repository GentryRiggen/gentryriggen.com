import type { Expected } from "@/lib/quiz/types";
import { READING } from "../look";
import { SOFT } from "./look";

interface RightAnswerProps {
  expected: Expected | undefined;
  /** The answer explained in a sentence, when it has one. */
  answer?: string | null;
  /** What it has to say to count: only worth the room when skimming. */
  isWhole?: boolean;
  /** On its own under a heading that says what it is. */
  isBig?: boolean;
}

export function shortAnswer(expected: Expected): string | null {
  switch (expected.kind) {
    case "number":
      return String(expected.value);
    case "phrase":
    case "open":
      return expected.accept[0];
    case "tap":
      return expected.answer;
    case "readAloud":
      return null;
  }
}

/** What a right answer is. For the grown-up only. */
export default function RightAnswer({
  expected,
  answer,
  isWhole = false,
  isBig = false,
}: RightAnswerProps) {
  const words = expected && shortAnswer(expected);
  const needs =
    isWhole &&
    expected &&
    "mustInclude" in expected &&
    expected.mustInclude !== words
      ? expected.mustInclude
      : null;
  const targets =
    expected?.kind === "readAloud" ? (expected.targets ?? []) : undefined;
  // What is said about a reading only says the passage over again, and a
  // grown-up's own answer may be all there is.
  const isOver = targets || answer?.replace(/[.!]$/, "") === words;
  const more = isOver ? null : answer;
  if (!words && !more && !targets?.length) return null;
  return (
    <div className={`text-[0.95rem] leading-snug ${isBig ? "space-y-2" : ""}`}>
      {words && isBig && (
        <p className={`${READING} text-xl leading-snug font-bold break-words`}>
          {words}
        </p>
      )}
      {words && !isBig && (
        <p>
          <span className={SOFT}>Right answer: </span>
          <span className="font-semibold">{words}</span>
        </p>
      )}
      {targets && targets.length > 0 && (
        <p>
          <span className={SOFT}>Words to practice: </span>
          {targets.join(", ")}
        </p>
      )}
      {needs && <p className={SOFT}>What counts: {needs}</p>}
      {more && <p className={SOFT}>{more}</p>}
    </div>
  );
}
