import type { Expected } from "@/lib/quiz/types";
import { SOFT } from "./look";

interface RightAnswerProps {
  expected: Expected | undefined;
  /** The answer explained in a sentence, when it has one. */
  answer?: string | null;
  /** What it has to say to count: only worth the room when skimming. */
  isWhole?: boolean;
}

function short(expected: Expected): string | null {
  switch (expected.kind) {
    case "number":
      return String(expected.value);
    case "phrase":
    case "open":
      return expected.accept[0];
    case "readAloud":
    // It is the passage itself, or the choices show it.
    case "tap":
      return null;
  }
}

/** What a right answer is. For the grown-up only. */
export default function RightAnswer({
  expected,
  answer,
  isWhole = false,
}: RightAnswerProps) {
  const words = expected && short(expected);
  const needs =
    isWhole && expected && "mustInclude" in expected
      ? expected.mustInclude
      : null;
  const targets =
    expected?.kind === "readAloud" ? (expected.targets ?? []) : undefined;
  // What is said about a reading only says the passage over again.
  const more = targets ? null : answer;
  if (!words && !more && !targets?.length) return null;
  return (
    <div className="text-[0.95rem] leading-snug">
      {words && (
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
