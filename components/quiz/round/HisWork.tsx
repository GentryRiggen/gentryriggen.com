import type { ReactNode } from "react";
import type { Check } from "@/lib/quiz/api";
import Dunno, { type Pose } from "../Dunno";
import Heading from "../Heading";
import { DISPLAY, READING, shown } from "../look";
import QuizPicture from "../pictures/QuizPicture";
import ReadWords from "../ReadWords";
import { poseFor, type AskedProps } from "./Asked";
import Working, { Sheet } from "./Working";
import { wordOf } from "./wordOf";

const count = (text: string) => text.trim().split(/\s+/).length;

/** The mark, what it says, and what it has worked out. */
export function AtHisDesk({
  dunno,
  says,
  children,
}: {
  dunno: ReactNode;
  says: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="my-auto flex flex-col gap-5 sm:gap-8 dunno-low:gap-4">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="w-14 shrink-0 sm:w-24 dunno-low:sm:w-18">{dunno}</div>
        <div className="min-w-0">{says}</div>
      </div>
      {children}
    </div>
  );
}

const BEFORE = `${READING} mb-1 text-lg leading-snug sm:text-[1.5rem] dunno-wide:text-[1.25rem]`;

/**
 * The last thing in a round: Dunno has worked something out, and they say
 * whether it is right. What it did stays up until they are through with it.
 */
export default function HisWork({
  ask,
  check,
  state,
}: AskedProps & { check: Check }) {
  const { reading, phase } = state;
  // The first time all of it is said, and after that it is only the question.
  const isWithClaim = ask.say.startsWith(check.claim);
  const question = isWithClaim
    ? ask.say.slice(check.claim.length).trim()
    : ask.say;
  const inSay = wordOf(reading, "say");
  const inClaim = isWithClaim ? count(check.claim) : 0;
  const isAway = phase === "checking";
  const pose: Pose = reading ? "point" : poseFor(state);
  return (
    <div data-question className="flex flex-1 flex-col">
      <AtHisDesk
        dunno={
          <Dunno
            pose={pose}
            className={`w-full ${isAway ? "invisible" : ""}`}
          />
        }
        says={
          <>
            {check.says && (
              <p className={BEFORE}>
                <ReadWords text={check.says} word={wordOf(reading, "lead")} />
              </p>
            )}
            <Heading
              className={`${DISPLAY} text-[1.75rem] leading-tight font-semibold tracking-tight sm:text-[2.5rem] dunno-low:dunno-wide:text-[2rem]`}
            >
              {/* All of it, for whoever can't see the paper. */}
              {isWithClaim && (
                <span className="sr-only">{shown(check.claim)} </span>
              )}
              <ReadWords
                text={question}
                word={inSay < inClaim ? -1 : inSay - inClaim}
              />
            </Heading>
          </>
        }
      >
        <Sheet>
          <Working
            claim={check.claim}
            word={isWithClaim ? inSay : wordOf(reading, "passage")}
          />
          {ask.picture && (
            <QuizPicture
              picture={ask.picture}
              label="A picture that goes with the question"
              className="mx-auto mt-3 block max-h-[20vh] w-full max-w-64"
            />
          )}
        </Sheet>
      </AtHisDesk>
    </div>
  );
}
