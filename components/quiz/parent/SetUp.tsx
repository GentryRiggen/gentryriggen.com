"use client";

import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { PARENT_VERSION } from "@/lib/quiz/client/parentVersion";
import Devices from "./Devices";
import { CARD, SIDE_BUTTON, SOFT } from "./look";
import { Heading } from "./ui";

/** What is seldom needed: the iPads, and everything Dunno can ask. */
export default function SetUp({
  api,
  onQuestions,
}: {
  api: ParentApi;
  onQuestions: () => void;
}) {
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
      <Devices api={api} />
      <section className="space-y-3">
        <Heading>Questions</Heading>
        <div className={`${CARD} space-y-3 p-4`}>
          <p>
            Everything Dunno can ask, with the right answers, the hints and the
            lessons.
          </p>
          <button type="button" onClick={onQuestions} className={SIDE_BUTTON}>
            See all questions
          </button>
        </div>
        <p className={`text-sm ${SOFT}`}>Version {PARENT_VERSION}</p>
      </section>
    </div>
  );
}
