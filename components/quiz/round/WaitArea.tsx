"use client";

import { useEffect, useState } from "react";
import type { RoundState, RoundStore } from "@/lib/quiz/client/roundStore";
import type { Stage, Wait } from "@/lib/quiz/client/wait";
import { QUIZ_NAME } from "@/lib/quiz/name";
import Dunno from "../Dunno";
import Heading from "../Heading";
import { GoButton } from "../ink/Buttons";
import { Strokes } from "../ink/Drawing";
import Drawn from "../ink/Drawn";
import Says from "../ink/Says";
import { DISPLAY, EDGES, READING } from "../look";
import { useStray } from "../useStray";
import { StillWave } from "../Wave";
import {
  dealDoodle,
  dealHearing,
  dealThinking,
  type Act,
  type Prop,
} from "./waits";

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

const SAYS = `${DISPLAY} text-xl leading-tight font-extrabold sm:text-3xl`;

/** He thinks of something else to do, when it goes on. */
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

/** Beside him, and never needed to follow what is going on. */
function Beside({ prop }: { prop: Prop }) {
  const [doodle] = useState(dealDoodle);
  const pen = {
    className: "fill-none stroke-dunno-line",
    strokeLinecap: "round",
    strokeLinejoin: "round",
  } as const;
  return (
    <svg
      viewBox="0 0 200 160"
      aria-hidden="true"
      data-prop={prop}
      className="h-full max-h-52 w-full overflow-visible"
    >
      {prop === "scribble" && (
        <path
          {...pen}
          pathLength={1}
          strokeWidth="5"
          className={`${pen.className} dunno-draw`}
          d="M14 52 C22 34 30 34 32 50 C34 64 42 62 48 48 C54 34 62 38 62 52 C62 62 72 62 78 50 C86 34 94 36 96 50 C98 62 108 60 114 50 C120 40 130 40 134 50 C140 62 152 58 160 50 M14 96 C24 80 32 82 34 94 C36 106 46 104 52 94 C60 80 70 82 72 96 C74 106 86 102 92 94 C98 86 108 86 112 96"
        />
      )}
      {prop === "doodle" && (
        <g transform="translate(46 22)">
          <Strokes of={doodle} as="plain" isInAir isBeingDrawn pen={5} />
        </g>
      )}
      {prop === "thoughts" &&
        [
          [26, 124, 7, ""],
          [58, 92, 11, "[animation-delay:.3s]"],
          [108, 52, 17, "[animation-delay:.6s]"],
        ].map(([x, y, r, delay]) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r={r}
            strokeWidth="5"
            className={`dunno-thought fill-dunno-blank stroke-dunno-line ${delay}`}
          />
        ))}
    </svg>
  );
}

function Drip() {
  return (
    <svg
      viewBox="0 0 200 222"
      aria-hidden="true"
      className="absolute inset-0 size-full overflow-visible"
    >
      <path
        d="M172 40 C178 50 182 55 182 61 A10 10 0 0 1 162 61 C162 55 166 50 172 40 Z"
        className="dunno-drip fill-dunno-body stroke-dunno-line"
        strokeWidth="2.5"
      />
    </svg>
  );
}

/** One of three small marks: a drop of ink for each stage that has begun. */
function Marks({ stages, at }: Pick<Wait, "stages" | "at">) {
  const now = stages.indexOf(at);
  return (
    <span aria-hidden="true" className="flex justify-center gap-3">
      {stages.map((stage, i) => (
        <span
          key={stage}
          data-stage={i < now ? "done" : i === now ? "now" : "next"}
          className="relative isolate block size-5 sm:size-6"
        >
          <Drawn
            fill={i <= now ? "fill-dunno-body" : "fill-none"}
            line={i <= now ? "whole" : "dotted"}
            pen={3}
            corner={12}
            wobble={0.8}
          />
          {i === now && (
            <span className="dunno-thought absolute inset-[30%] rounded-full bg-dunno-on" />
          )}
        </span>
      ))}
    </span>
  );
}

/**
 * Where they answered, while the answer is worked on. As tall as what was there,
 * so that nothing else on the screen moves. He has come over to do it.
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
        className={`relative flex min-h-0 flex-1 items-end gap-3 sm:gap-6 ${EDGES} ${
          says
            ? "dunno-wide:flex-col-reverse dunno-wide:items-center dunno-wide:justify-start dunno-wide:gap-12 dunno-low:dunno-wide:gap-8 dunno-short:gap-7!"
            : ""
        }`}
      >
        <div
          className={`relative w-32 shrink-0 sm:w-44 dunno-wide:w-60 dunno-low:dunno-wide:w-44 ${
            says ? "dunno-short:w-28!" : ""
          } ${isHearing && !waitingFor ? "dunno-sip" : ""}`}
        >
          <Dunno
            pose={
              waitingFor === "internet"
                ? "doze"
                : waitingFor
                  ? "shrug"
                  : act.pose
            }
            className="w-full"
          />
          {act.prop === "drip" && !says && <Drip />}
        </div>
        {says ? (
          <Says
            dunnoIs="left"
            wide="below"
            className="mb-3 min-w-0 flex-1 self-center px-5 py-3 sm:px-7 sm:py-5 dunno-wide:mb-0 dunno-wide:flex-none"
          >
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
        ) : (
          <div className="flex h-full min-w-0 flex-1 items-center dunno-wide:h-auto dunno-wide:items-end dunno-wide:pb-16">
            {isHearing ? (
              <StillWave voice={wait?.voice ?? null} />
            ) : (
              <Beside key={act.prop} prop={act.prop} />
            )}
          </div>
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
              className={`${DISPLAY} text-center text-2xl leading-tight font-extrabold text-dunno-line sm:text-[2rem] dunno-wide:text-[1.65rem]`}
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
