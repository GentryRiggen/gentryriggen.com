import type { ReactNode } from "react";
import Drawn from "./ink/Drawn";
import { READING, resting } from "./look";
import ReadWords from "./ReadWords";

interface PassageProps {
  text: string;
  /** What to do with it: a StepTag. */
  tag: ReactNode;
  /** The word being read, or -1. */
  word: number;
  /** Something else is being read: this waits, a little paler. */
  isResting?: boolean;
  /** Nothing else is on the screen. */
  isAlone?: boolean;
  className?: string;
}

/** Longer than this, it needs a side of the screen to itself. */
export const LONG_PASSAGE = 200;

/** As big as it can be and still be seen whole. */
function sizeFor(length: number, isAlone: boolean): string {
  if (isAlone) {
    if (length <= 110)
      return "text-[1.9rem] [--lead:1.6em] sm:text-[2.9rem] dunno-low:dunno-wide:text-[2.4rem]";
    if (length <= LONG_PASSAGE)
      return "text-[1.6rem] [--lead:1.6em] sm:text-[2.4rem] dunno-low:dunno-wide:text-[1.9rem]";
    return "text-[1.35rem] [--lead:1.55em] sm:text-[2.15rem] dunno-wide:text-[2rem] dunno-low:dunno-wide:text-[1.6rem]";
  }
  if (length <= 70) return "text-[2rem] [--lead:1.55em] sm:text-[2.7rem]";
  if (length <= LONG_PASSAGE)
    return "text-[1.45rem] [--lead:1.55em] sm:text-[2.2rem] dunno-wide:text-[1.95rem] dunno-low:dunno-wide:text-[1.6rem]";
  return "text-[1.3rem] [--lead:1.5em] sm:text-[1.95rem] dunno-wide:text-[1.75rem] dunno-low:dunno-wide:text-[1.5rem]";
}

/** A page of lined paper. Reading it is the practice. */
export default function Passage({
  text,
  tag,
  word,
  isResting = false,
  isAlone = false,
  className = "",
}: PassageProps) {
  return (
    <figure
      className={`relative isolate px-5 pt-8 pb-4 sm:px-8 sm:pt-10 sm:pb-6 dunno-wide:pt-8 dunno-wide:pb-5 ${resting(isResting)} ${className}`}
    >
      <Drawn fill="fill-dunno-page" corner={14} wobble={3} />
      <figcaption className="absolute -top-4 left-4 sm:-top-5 sm:left-7">
        {tag}
      </figcaption>
      <p
        data-testid="passage"
        className={`${READING} dunno-ruled text-dunno-ink ${sizeFor(text.length, isAlone)}`}
      >
        <ReadWords text={text} word={word} />
      </p>
    </figure>
  );
}
