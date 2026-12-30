import type { Check } from "@/lib/quiz/api";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { GoIcon } from "../icons";
import { GoButton } from "../ink/Buttons";
import { DISPLAY, HAND } from "../look";
import ReadWords from "../ReadWords";
import { useStray } from "../useStray";
import { AtHisDesk } from "./HisWork";
import Page from "./Page";
import Working, { Sheet } from "./Working";
import { wordOf, wordsOf } from "./wordOf";

interface PutRightProps {
  check: Check & { end: NonNullable<Check["end"]> };
  state: RoundState;
  round: RoundStore;
}

/**
 * How it came out. The last thing said and seen is always the right sentence,
 * whether they found his slip or not: it was his, so nothing here is a miss.
 */
export default function PutRight({
  check: { claim, says = "", end },
  state: { view, reading },
  round,
}: PutRightProps) {
  const isStray = useStray();
  const [first, then] = wordsOf(wordOf(reading, "lead"), says, end.look);
  const isFound = view.feedback === "yes";
  return (
    <Page
      buttons={
        <GoButton
          onClick={() => {
            if (!isStray()) round.goOn();
          }}
          className="min-w-60 sm:min-w-80"
        >
          Go on
          <GoIcon className="size-9 sm:size-11" />
        </GoButton>
      }
    >
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center dunno-wide:justify-start">
        <AtHisDesk
          dunno={
            <Dunno
              pose={isFound || end.wasRight ? "cheer" : "write"}
              hair={isFound ? "bang" : undefined}
              className="w-full"
            />
          }
          says={
            <Heading
              as="h2"
              className={`${DISPLAY} text-2xl leading-tight font-extrabold sm:text-[2.3rem] dunno-low:dunno-wide:text-[1.8rem]`}
            >
              <ReadWords text={says} word={first} />
            </Heading>
          }
        >
          <Sheet>
            {!end.wasRight && (
              <Working claim={claim} word={-1} isPutRight className="mb-4" />
            )}
            <p
              className={`${HAND} dunno-rise text-[2rem] leading-tight text-dunno-ink sm:text-[3.1rem] dunno-low:dunno-wide:text-[2.4rem]`}
            >
              <ReadWords text={end.look} word={then} />
            </p>
          </Sheet>
        </AtHisDesk>
      </div>
    </Page>
  );
}
