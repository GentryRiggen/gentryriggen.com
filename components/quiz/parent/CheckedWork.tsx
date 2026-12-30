import type { RoundSummary } from "@/lib/quiz/api";
import { checkedWords } from "@/lib/quiz/client/parentToday";
import { shown } from "../look";
import { CARD, NAME, TEXT_BUTTON } from "./look";
import { Heading } from "./ui";

interface CheckedWorkProps {
  check: NonNullable<RoundSummary["check"]>;
  name: string;
  onOpen: (questionId: string) => void;
}

/**
 * How the end of the round went, where Dunno shows his own work and asks
 * whether he is right. It never counts, so it is under what does.
 */
export default function CheckedWork({ check, name, onOpen }: CheckedWorkProps) {
  return (
    <section className="space-y-2.5">
      <Heading>Checking Dunno&rsquo;s work</Heading>
      <div className={`${CARD} px-4 pt-3.5 pb-1.5`}>
        <p className={`${NAME} font-semibold`}>
          Dunno said how he worked out {shown(check.about)}.
        </p>
        <p className={NAME}>{checkedWords(name, check.result)}</p>
        <button
          type="button"
          onClick={() => onOpen(check.questionId)}
          className={TEXT_BUTTON}
        >
          See what was said
        </button>
      </div>
    </section>
  );
}
