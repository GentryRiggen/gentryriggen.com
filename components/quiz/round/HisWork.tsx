import type { ReactNode } from "react";
import type { Check } from "@/lib/quiz/api";
import Dunno, { type Pose } from "../Dunno";
import Heading from "../Heading";
import Says from "../ink/Says";
import { Desk } from "../ink/Scenery";
import { DISPLAY, READING, shown } from "../look";
import QuizPicture from "../pictures/QuizPicture";
import ReadWords from "../ReadWords";
import { poseFor, type AskedProps } from "./Asked";
import Working, { Sheet } from "./Working";
import { wordOf } from "./wordOf";

const count = (text: string) => text.trim().split(/\s+/).length;

/** Him at his desk, what he says, and the paper he is holding up. */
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
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-4 gap-y-6 sm:gap-x-8 sm:gap-y-9 dunno-wide:flex-1 dunno-wide:grid-rows-[auto_1fr] dunno-wide:gap-x-9 dunno-wide:gap-y-6 dunno-low:dunno-wide:gap-y-4">
      <div className="w-20 sm:w-36 dunno-wide:row-span-2 dunno-wide:w-52 dunno-low:dunno-wide:w-36">
        <div className="mx-auto dunno-wide:w-[84%]">{dunno}</div>
        <Desk className="-mt-[7%] hidden w-full dunno-wide:block" />
      </div>
      <Says
        dunnoIs="left"
        className="min-w-0 self-center px-5 py-3 sm:px-8 sm:py-5 dunno-wide:self-start dunno-wide:py-4"
      >
        {says}
      </Says>
      <div className="col-span-2 min-w-0 dunno-wide:col-span-1 dunno-wide:self-start">
        {children}
      </div>
    </div>
  );
}

const BEFORE = `${READING} mb-1 text-lg leading-snug sm:text-[1.5rem] dunno-wide:text-[1.25rem]`;

/**
 * The last thing in a round: he has worked something out himself, and they tell
 * him whether he is right. What he did stays up until they are through with it.
 */
export default function HisWork({
  ask,
  check,
  state,
}: AskedProps & { check: Check }) {
  const { reading, phase } = state;
  // The first time he says it all, and after that it is only the question.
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
              className={`${DISPLAY} text-[1.75rem] leading-tight font-extrabold sm:text-[2.6rem] dunno-low:dunno-wide:text-[2rem]`}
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
