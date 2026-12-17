"use client";

import { useEffect, useState } from "react";
import type { Costar, CostarMood, Visit } from "@/lib/hardpoint/costar/costars";
import { costarArt } from "../art/art";
import Picture from "../art/Picture";
import { playSound } from "../audio/sound";
import SpokenText from "../commander/SpokenText";
import { useSpokenLine } from "../commander/useSpokenLine";
import { POSTER_WORDS } from "../menu/FacePoster";
import { HEADING, MUTED } from "../menu/look";
import TopExit from "../menu/TopExit";
import {
  AMBER_BUTTON,
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";

interface CostarVisitProps {
  costar: Costar;
  visit: Visit;
  /** Seen: it won't come again (unless it is a hello, round and round). */
  onDone: () => void;
}

/** What you say to close it: never the same few words every time. */
const GOODBYES = [
  "Back to it",
  "See you out there",
  "Later, then",
  "Wish me luck",
  "Keep the light on",
  "Same time tomorrow",
] as const;

const goodbyeOf = (say: string) =>
  GOODBYES[[...say].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 6];

/** Their colour: Juno's red-pink, Cass's blue. */
const TONE: Record<Costar["id"], string> = {
  juno: "text-[#ff7a8a]",
  cass: "text-[#7cc4ff]",
};

interface LineProps {
  costar: Costar;
  text: string;
}

function Line({ costar, text }: LineProps) {
  const spoken = useSpokenLine(costar.id, text);
  return (
    <p
      data-testid="hp-costar-line"
      aria-label={text}
      aria-live="polite"
      className={`${HEADING} min-h-[3.75rem] text-2xl font-semibold hp-big:min-h-[5rem] hp-big:text-4xl`}
    >
      <SpokenText text={text} shown={spoken.shown} />
    </p>
  );
}

/**
 * Juno or Cass turns up (0.63.0): their picture fills the screen, they say
 * something, you pick one of two things to say back, they answer, and a
 * button closes it. Close (the cross, Escape) skips it, also counted as
 * seen. Never in a battle, and nothing here changes one.
 */
export default function CostarVisit({
  costar,
  visit,
  onDone,
}: CostarVisitProps) {
  const [reply, setReply] = useState<0 | 1 | null>(null);
  const answer = reply === null ? null : visit.replies[reply];
  const mood: CostarMood = answer ? answer.mood : visit.mood;

  useEffect(() => {
    playSound("sting");
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDone();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onDone]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-costar-name"
      data-testid="hp-costar"
      data-costar={costar.id}
      data-mood={mood}
      className={`fixed inset-0 z-50 flex justify-center overflow-hidden bg-black ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[64%] overflow-hidden landscape:left-auto landscape:aspect-[4/5] landscape:h-full landscape:w-auto"
      >
        <Picture
          key={mood}
          src={costarArt(costar.id, mood)}
          width={480}
          height={600}
          isPriority
          className="hp-land absolute inset-0 h-full w-full object-cover object-top"
        />
        <span className="pointer-events-none absolute inset-x-0 top-0 -bottom-px bg-[linear-gradient(to_top,#000_3%,rgba(0,0,0,.35)_32%,transparent_52%)] landscape:bg-[linear-gradient(to_right,#000,transparent_45%)]" />
      </div>
      <TopExit label="Close" testId="hp-costar-close" onClick={onDone} />
      <div className={POSTER_WORDS}>
        <div className="hp-land flex flex-col gap-1.5 [animation-delay:150ms]">
          <Line
            key={reply ?? "visit"}
            costar={costar}
            text={answer?.say ?? visit.say}
          />
          <p className={`text-sm md:text-base ${MUTED}`}>
            <span
              id="hp-costar-name"
              className={`font-semibold ${TONE[costar.id]}`}
            >
              {costar.name}
            </span>
            , {costar.title}
          </p>
        </div>
        {answer ? (
          <div className="flex flex-col gap-2">
            <p className={`text-sm italic md:text-base ${MUTED}`}>
              You: &ldquo;{answer.you}&rdquo;
            </p>
            <button
              type="button"
              data-testid="hp-costar-done"
              onClick={onDone}
              className={`${AMBER_BUTTON} ${DISPLAY} hp-land min-h-14 w-full shrink-0 text-[1.75rem] font-semibold hp-big:min-h-16 hp-big:max-w-md hp-big:text-3xl`}
            >
              {goodbyeOf(visit.say)}
            </button>
          </div>
        ) : (
          <div className="hp-land flex flex-col gap-2 [animation-delay:300ms]">
            {visit.replies.map((r, i) => (
              <button
                key={r.you}
                type="button"
                data-testid={`hp-costar-reply-${i}`}
                onClick={() => setReply(i === 0 ? 0 : 1)}
                className={`${GHOST_BUTTON} min-h-12 w-full shrink-0 px-4 text-left text-lg hp-big:max-w-md hp-big:text-xl`}
              >
                {r.you}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
