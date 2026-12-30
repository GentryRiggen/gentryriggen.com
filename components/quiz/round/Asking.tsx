import { Ground } from "../ink/Scenery";
import { EDGES } from "../look";
import { LONG_PASSAGE } from "../Passage";
import Answering from "./Answering";
import { HearIt, Question, ToRead, type AskedProps } from "./Asked";

interface AskingProps extends AskedProps {
  prefersTyping: boolean;
  onPrefer: (typing: boolean) => void;
}

const SIDE = "contents dunno-wide:flex dunno-wide:min-h-0 dunno-wide:flex-col";
const PART = `flex shrink-0 flex-col gap-6 pt-7 dunno-wide:gap-4 ${EDGES}`;
const PUSHED_UP =
  "dunno-wide:min-h-0 dunno-wide:overflow-y-auto dunno-wide:overscroll-contain";

/**
 * A question and where it is answered: one under the other, or side by side on
 * an iPad on its side. There the ground is under both, with every button on it.
 */
export default function Asking({
  prefersTyping,
  onPrefer,
  ...asked
}: AskingProps) {
  // A long one has a side to itself, with the question by the answer.
  const isLong = (asked.ask.passage?.length ?? 0) > LONG_PASSAGE;
  const question = <Question {...asked} />;
  const hear = <HearIt {...asked} />;
  return (
    <div className="relative isolate flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain dunno-wide:grid dunno-wide:grid-cols-[1.42fr_1fr] dunno-wide:grid-rows-[minmax(0,1fr)] dunno-wide:overflow-hidden">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 -z-10 hidden h-(--band) dunno-wide:block"
      >
        <span className="relative isolate block h-full">
          <Ground />
        </span>
      </span>
      <div className={SIDE}>
        <div className={`${PART} ${PUSHED_UP} dunno-wide:flex-1`}>
          <ToRead {...asked} />
          {!isLong && question}
        </div>
        {!isLong && (
          <div
            className={`flex shrink-0 items-center py-3 dunno-wide:h-(--band) dunno-wide:pt-3 dunno-wide:pb-(--floor) ${EDGES}`}
          >
            {hear}
          </div>
        )}
        {isLong && <span className="hidden h-(--band) dunno-wide:block" />}
      </div>
      <div className={SIDE}>
        {isLong && (
          <div className={`${PART} ${PUSHED_UP} pb-3 dunno-wide:gap-3!`}>
            {question}
            {hear}
          </div>
        )}
        <Answering
          {...asked}
          prefersTyping={prefersTyping}
          onPrefer={onPrefer}
        />
      </div>
    </div>
  );
}
