import { useRef } from "react";
import Dunno from "../Dunno";
import { Ground } from "../ink/Scenery";
import { EDGES } from "../look";
import { LONG_PASSAGE } from "../Passage";
import Answering from "./Answering";
import { HearIt, poseFor, Question, ToRead, type AskedProps } from "./Asked";
import HisWork from "./HisWork";
import { useFollow } from "./useFollow";

interface AskingProps extends AskedProps {
  prefersTyping: boolean;
  onPrefer: (typing: boolean) => void;
}

const SIDE = "contents dunno-wide:flex dunno-wide:min-h-0 dunno-wide:flex-col";
const PART = `flex shrink-0 flex-col gap-6 pt-7 dunno-wide:gap-4 dunno-short:pt-6 ${EDGES}`;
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
  const { check } = asked.state.view;
  const question = <Question {...asked} isNarrow={isLong} />;
  const box = useRef<HTMLDivElement>(null);
  useFollow(box, asked.state.reading);
  return (
    <div
      ref={box}
      className="relative isolate flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain motion-safe:scroll-smooth dunno-wide:grid dunno-wide:grid-cols-[1.42fr_1fr] dunno-wide:grid-rows-[minmax(0,1fr)] dunno-wide:overflow-hidden"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 hidden h-(--band) dunno-wide:block"
      >
        <span className="relative isolate block h-full">
          <Ground />
        </span>
      </span>
      <div className={SIDE}>
        <div className={`${PART} ${PUSHED_UP} -order-2 dunno-wide:flex-1`}>
          {check ? (
            <HisWork {...asked} check={check} />
          ) : (
            <>
              <ToRead {...asked} />
              {!isLong && question}
            </>
          )}
        </div>
        <div
          className={`flex shrink-0 items-center py-3 dunno-wide:h-(--band) dunno-wide:pt-3 dunno-wide:pb-(--floor) ${EDGES}`}
        >
          <HearIt {...asked} />
          {isLong && (
            <Dunno
              pose={poseFor(asked.state)}
              className={`-my-6 ml-auto hidden w-24 dunno-wide:block ${
                asked.state.phase === "checking" ? "invisible" : ""
              }`}
            />
          )}
        </div>
      </div>
      <div className={SIDE}>
        {isLong && (
          <div
            className={`${PART} ${PUSHED_UP} -order-1 pb-3 dunno-wide:max-h-[55%] dunno-wide:gap-3!`}
          >
            {question}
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
