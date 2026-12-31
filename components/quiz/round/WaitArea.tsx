"use client";

import { useEffect, useState } from "react";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import type { Stage, Wait } from "@/lib/quiz/client/wait";
import { QUIZ_NAME } from "@/lib/quiz/name";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { GoButton } from "../ink/Buttons";
import { Strokes } from "../ink/Drawing";
import Says from "../ink/Says";
import { DISPLAY, EDGES, READING } from "../look";
import { useStray } from "../useStray";
import { StillWave } from "../Wave";
import { dealDoodle, dealHearing, dealThinking, type Act } from "./waits";

const TITLES: Record<Stage, string> = {
  sending: "Sending your words…",
  listening: `${QUIZ_NAME} is listening…`,
  thinking: `${QUIZ_NAME} is thinking it over…`,
};
const WRITING = `${QUIZ_NAME} is writing it down…`;

const LONG = {
  title: "This one’s taking a bit longer.",
  detail: "I’ve still got your words.",
};
const TROUBLE = {
  internet: {
    title: "Waiting for the internet",
    detail:
      "I’ve still got your answer. Keep me open, and it will send itself.",
  },
  server: {
    title: "I lost my train of thought",
    detail: "I’ve still got your answer. I’m trying again.",
  },
};

const SAYS = `${DISPLAY} text-xl leading-tight font-semibold sm:text-3xl`;

/** It does something else, when it goes on. */
const NEXT_ACT_MS = 5_000;

function useAct(isHearing: boolean): Act {
  const [act, setAct] = useState(() =>
    isHearing ? dealHearing() : dealThinking()
  );
  const [was, setWas] = useState(isHearing);
  if (was !== isHearing) {
    setWas(isHearing);
    setAct(isHearing ? dealHearing() : dealThinking());
  }
  useEffect(() => {
    if (isHearing) return;
    const timer = setInterval(() => setAct(dealThinking()), NEXT_ACT_MS);
    return () => clearInterval(timer);
  }, [isHearing]);
  return act;
}

/** Something being drawn, and never needed to follow what is going on. */
function Doodling() {
  const [doodle] = useState(dealDoodle);
  return (
    <svg
      viewBox="-4 -4 108 108"
      aria-hidden="true"
      data-prop="doodle"
      className="w-24 shrink-0 overflow-visible sm:w-36 dunno-low:sm:w-28"
    >
      <Strokes of={doodle} as="plain" isBeingDrawn pen={4} />
    </svg>
  );
}

/** A bar for each stage: those that have begun are filled. */
function Marks({ stages, at }: Pick<Wait, "stages" | "at">) {
  const now = stages.indexOf(at);
  return (
    <span aria-hidden="true" className="flex justify-center gap-2">
      {stages.map((stage, i) => (
        <span
          key={stage}
          data-stage={i < now ? "done" : i === now ? "now" : "next"}
          className={`block h-2.5 w-10 overflow-hidden rounded-full sm:w-14 ${
            i < now ? "bg-dunno-body" : "bg-dunno-shade"
          }`}
        >
          {i === now && (
            <span className="dunno-slide block h-full w-1/2 rounded-full bg-dunno-body" />
          )}
        </span>
      ))}
    </span>
  );
}

/**
 * Where they answered, while the answer is worked on. As tall as what was there,
 * so that nothing else on the screen moves. The mark has come over to do it.
 */
export default function WaitArea({
  state: { wait, waitingFor },
  round,
}: {
  state: RoundState;
  round: RoundStore;
}) {
  const at = wait?.at ?? "thinking";
  const isHearing = at !== "thinking";
  const act = useAct(isHearing);
  const isStray = useStray(waitingFor ?? "");
  const says = waitingFor ? TROUBLE[waitingFor] : wait?.isLong ? LONG : null;
  return (
    <div
      role="status"
      data-testid="wait"
      // safe-area-ok: its bottom row pads by --floor, which clears the home bar
      className="dunno-rise absolute inset-x-0 bottom-0 flex h-[calc(var(--band)+10rem)] flex-col sm:h-[calc(var(--band)+13rem)] dunno-wide:h-full"
    >
      <div
        className={`flex min-h-0 flex-1 items-center justify-center gap-5 sm:gap-9 ${EDGES} ${
          says ? "dunno-wide:flex-col" : ""
        }`}
      >
        <Dunno
          pose={
            waitingFor === "internet" ? "doze" : waitingFor ? "shrug" : act.pose
          }
          className={
            says
              ? "w-16 sm:w-28 dunno-low:sm:w-18"
              : "w-24 sm:w-36 dunno-low:sm:w-28"
          }
        />
        {says ? (
          <Says className="min-w-0 flex-1 px-5 py-4 sm:px-7 sm:py-5 dunno-wide:flex-none">
            {waitingFor ? (
              <Heading key={says.title} as="h2" className={SAYS}>
                {says.title}
              </Heading>
            ) : (
              <p className={SAYS}>{says.title}</p>
            )}
            <p className={`${READING} mt-1 text-base leading-snug sm:text-xl`}>
              {says.detail}
            </p>
          </Says>
        ) : isHearing ? (
          <div className="min-w-0 flex-1">
            <StillWave voice={wait?.voice ?? null} />
          </div>
        ) : (
          act.prop === "doodle" && <Doodling />
        )}
      </div>
      <div
        className={`flex h-(--band) shrink-0 flex-col items-center justify-center gap-3 pt-2 pb-(--floor) ${EDGES}`}
      >
        {waitingFor ? (
          <GoButton
            onClick={() => {
              if (!isStray()) round.tryNow();
            }}
            className="w-full max-w-sm"
          >
            Try now
          </GoButton>
        ) : (
          <>
            <Heading
              as="h2"
              className={`${DISPLAY} text-center text-2xl leading-tight font-semibold text-dunno-ink sm:text-[2rem] dunno-wide:text-[1.65rem]`}
            >
              {!isHearing && act.pose === "write" ? WRITING : TITLES[at]}
            </Heading>
            {wait && wait.stages.length > 1 && (
              <Marks stages={wait.stages} at={at} />
            )}
          </>
        )}
      </div>
    </div>
  );
}
