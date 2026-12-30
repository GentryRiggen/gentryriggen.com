"use client";

import { useState } from "react";
import { NOTE_KINDS, type NewNote, type NoteKind } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { placeOfNow, type Played } from "@/lib/quiz/client/parentTry";
import { failureWords, NOTE_KIND_WORDS } from "@/lib/quiz/client/parentWords";
import { PARENT_VERSION } from "@/lib/quiz/client/parentVersion";
import type { Phase } from "@/lib/quiz/client/roundStore";
import type { Shown } from "../Quiz";
import { FIELD, MAIN_BUTTON, SIDE_BUTTON, SOFT } from "./look";
import { ErrorLine } from "./ui";
import { useAct } from "./useAct";

interface NoteFormProps {
  api: ParentApi;
  shown: Shown;
  played: Played | null;
  phase: Phase | null;
}

/** Where they are, so that whoever mends it can find the same thing. */
function aboutHere({
  shown,
  played,
  phase,
}: Omit<NoteFormProps, "api">): NewNote["about"] {
  const state = played?.view.state;
  const item = state?.items[placeOfNow(state)];
  const heard = played?.last?.heard;
  const isInRound = shown.at === "round";
  const status = played?.isApproved ? "approved" : played?.view.round.status;
  return {
    screen: [shown.at, isInRound ? phase : status].filter(Boolean).join(" "),
    kidId: shown.kid?.id ?? null,
    questionId: (isInRound && item?.questionId) || null,
    stage: isInRound && item ? stageWords(item.stage) : null,
    say: (isInRound && played?.view.round.ask?.say.slice(0, 300)) || null,
    last: heard
      ? {
          questionId: heard.questionId,
          stage: heard.stage,
          say: heard.shown.say.slice(0, 300),
          answeredBy: heard.answeredBy,
          words: heard.words?.slice(0, 2_000) ?? null,
          tapped: heard.tapped?.slice(0, 300) ?? null,
          verdict: heard.verdict,
          decidedBy: heard.decidedBy,
          reason: heard.reason?.slice(0, 2_000) ?? null,
          hearMs: heard.hearMs ?? null,
        }
      : null,
    version: PARENT_VERSION,
    width: Math.round(window.innerWidth),
    height: Math.round(window.innerHeight),
    browser: navigator.userAgent.slice(0, 400),
  };
}

function stageWords(
  stage: Played["view"]["state"]["items"][number]["stage"]
): string {
  if (stage.at === "lesson") return `lesson-${stage.step}`;
  return stage.at === "check" ? `check-${stage.pass}` : stage.at;
}

/** What should be better, said where it is seen. */
export default function NoteForm({ api, ...here }: NoteFormProps) {
  const [text, setText] = useState("");
  const [kind, setKind] = useState<NoteKind | null>(null);
  const [withSound, setWithSound] = useState(true);
  const [told, setTold] = useState<string | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const { act, isBusy } = useAct();
  const clip = here.played?.clip ?? null;

  async function send() {
    setTold(null);
    const about = aboutHere(here);
    const reply = await act(() =>
      api.addNote({ text: text.trim(), kind, about })
    );
    if (!reply) return;
    setTrouble(reply.ok ? null : failureWords(reply));
    if (!reply.ok) return;
    setText("");
    setKind(null);
    setTold("Saved. Thank you.");
    if (clip && withSound) {
      const sound = await act(() => api.addNoteClip(reply.value.id, clip));
      if (sound && !sound.ok) {
        setTold("The note is saved, but its recording isn’t.");
      }
    }
  }

  return (
    <form
      className="space-y-2.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) void send();
      }}
    >
      <label className="block space-y-1.5">
        <span className="font-semibold">What should be better?</span>
        <textarea
          value={text}
          rows={3}
          maxLength={2_000}
          onChange={({ target }) => {
            setText(target.value);
            setTold(null);
          }}
          className={`${FIELD} py-2`}
        />
      </label>
      <div
        role="group"
        aria-label="It is about"
        className="flex flex-wrap gap-2"
      >
        {NOTE_KINDS.map((one) => (
          <button
            key={one}
            type="button"
            aria-pressed={kind === one}
            onClick={() => setKind(kind === one ? null : one)}
            className={`${SIDE_BUTTON} px-4! text-[0.95rem] aria-pressed:outline-2 aria-pressed:outline-current`}
          >
            {NOTE_KIND_WORDS[one]}
          </button>
        ))}
      </div>
      {clip && (
        <label className="flex min-h-11 items-center gap-3 text-[0.95rem]">
          <input
            type="checkbox"
            checked={withSound}
            onChange={({ target }) => setWithSound(target.checked)}
            className="size-5 shrink-0"
          />
          Send the recording of my last answer too
        </label>
      )}
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <div className="flex items-center gap-4">
        <button
          type="submit"
          disabled={isBusy || !text.trim()}
          className={MAIN_BUTTON}
        >
          Save note
        </button>
        <p role="status" className={`text-[0.95rem] ${SOFT}`}>
          {told}
        </p>
      </div>
    </form>
  );
}
