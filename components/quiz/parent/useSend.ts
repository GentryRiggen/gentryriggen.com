"use client";

import { useState } from "react";
import type { ParentRound, Review } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  finalResult,
  reviewOf,
  type Choices,
} from "@/lib/quiz/client/parentReview";
import {
  approvedWords,
  failureWords,
  NOTE_TOO,
  plural,
} from "@/lib/quiz/client/parentWords";
import { useAct } from "./useAct";

interface SendProps {
  api: ParentApi;
  round: ParentRound;
  name: string;
  choices: Choices;
  picked: string[] | null;
  onTrouble: (words: string | null) => void;
  /** Shown instead of this one, and what is different is said. */
  onNewer: (round: ParentRound) => void;
  onPicked: (picked: string[]) => void;
  /** Take them to this question. */
  onLookAt: (questionId: string) => void;
  onDone: (said: string) => void;
}

/** Approve, or have some again, and what to do when the function says no. */
export function useSend({
  api,
  round,
  name,
  choices,
  picked,
  onTrouble,
  onNewer,
  onPicked,
  onLookAt,
  onDone,
}: SendProps) {
  const { act, isBusy } = useAct();
  const [gone, setGone] = useState<string[]>([]);

  /** What the function has now, with everything that was chosen kept. */
  async function takeToUnsettled(questions: string[], answers: string[]) {
    const reply = await api.round(round.id);
    onTrouble("Something here still needs you. Everything you chose is kept.");
    if (!reply.ok) return;
    const fresh = reply.value.round;
    onNewer(fresh);
    const first = fresh.items.find(
      ({ questionId }) =>
        questions.includes(questionId) ||
        fresh.answers.some(
          (one) => one.questionId === questionId && answers.includes(one.id)
        )
    );
    if (first) onLookAt(first.questionId);
  }

  /** Most likely it got there the first time, and only the answer was lost. */
  async function seeWhereItIs(then: Review["then"], done: string) {
    const isApproving = "approve" in then;
    const reply = await api.round(round.id);
    if (!reply.ok) return onTrouble(failureWords(reply));
    const fresh = reply.value.round;
    // Approved with other results, on another phone say, isn't what they sent.
    const isTheirs =
      !isApproving ||
      ((then.cheer ?? null) === (fresh.cheer ?? null) &&
        Object.entries(choices).every(([id, result]) =>
          fresh.items.some(
            (item) => item.questionId === id && finalResult(item) === result
          )
        ));
    if (isTheirs && fresh.status === (isApproving ? "approved" : "redo")) {
      return onDone(done);
    }
    if (fresh.status === "waiting" && fresh.turn === round.turn) {
      return onTrouble(failureWords({ why: "broken" }));
    }
    onNewer(fresh);
  }

  /** Played again since. Nothing they chose was about these answers. */
  async function takeToNewer() {
    const reply = await api.round(round.id);
    if (reply.ok) onNewer(reply.value.round);
    else onTrouble(failureWords(reply));
  }

  /** The function doesn't say which, but its list of questions does. */
  async function dropTheGone(asked: string[]) {
    const all = await api.questions();
    if (!all.ok) {
      return onTrouble(
        `Nothing was sent. One of those isn't in Dunno any more, and it couldn't be found out which. ${failureWords(all)}`
      );
    }
    const lost = asked.filter((id) =>
      all.value.questions.every((one) => one.id !== id)
    );
    setGone(lost);
    onPicked(asked.filter((id) => !lost.includes(id)));
    onTrouble(
      "One of those isn't in Dunno any more, so it can't be asked again. The others are still picked."
    );
  }

  const send = (then: Review["then"]) =>
    act(async () => {
      onTrouble(null);
      const isApproving = "approve" in then;
      const done = isApproving
        ? approvedWords(name, then.cheer !== undefined)
        : `Sent back. ${name} has ${plural(then.redo.length, "question")} to try again.${then.cheer ? NOTE_TOO : ""}`;
      const reply = await api.review(round.id, reviewOf(round, choices, then));
      if (reply.ok) onDone(done);
      else if (reply.why === "unsettled") {
        await takeToUnsettled(reply.questions ?? [], reply.answers ?? []);
      } else if (reply.why === "not_waiting") {
        await seeWhereItIs(then, done);
      } else if (reply.why === "round_changed") {
        await takeToNewer();
      } else if (reply.why === "gone" && picked) await dropTheGone(picked);
      else onTrouble(`${failureWords(reply)} Everything you chose is kept.`);
      return reply;
    });

  return { send, isBusy, gone };
}
