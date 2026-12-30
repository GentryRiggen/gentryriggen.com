"use client";

import { useCallback, useRef, useState } from "react";
import { newClientId } from "@/lib/quiz/client/api";
import type { ParentApi, ParentReply } from "@/lib/quiz/client/parentApi";
import {
  editOf,
  isChanged,
  withDoubts,
  type SetEdit,
} from "@/lib/quiz/client/parentSets";
import { checkFailedWords, failureWords } from "@/lib/quiz/client/parentWords";
import {
  SET_PATIENCE_MS,
  type Declined,
  type DraftRequest,
  type ParentSet,
} from "@/lib/quiz/sets";

/** What is asked for, and how that stands. */
export interface Making {
  wish: Omit<DraftRequest, "id">;
  /** null: Claude is writing it. */
  said: { is: "declined" | "failed"; words: string } | null;
}

/** The function has given up on a draft by then, whatever became of it. */
const GIVEN_UP_MS = 130_000;
const LOOK_EVERY_MS = 5_000;
/** Cut off sooner than this, it never got there. */
const NEVER_LEFT_MS = 5_000;

const pause = (ms: number) =>
  new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });

/**
 * A draft whose answer got lost: a locked phone or an impatient browser cuts it
 * off, and it is written all the same. So it is looked for until it is there.
 */
async function lookFor(
  api: ParentApi,
  id: string,
  until: number
): Promise<ParentReply<{ set: ParentSet }>> {
  for (;;) {
    const reply = await api.set(id);
    const mayCome = !reply.ok && ["offline", "busy"].includes(reply.why);
    if (!mayCome || Date.now() > until) return reply;
    await pause(LOOK_EVERY_MS);
  }
}

async function draftIt(
  api: ParentApi,
  draft: DraftRequest
): Promise<ParentReply<{ set: ParentSet } | Declined>> {
  const began = Date.now();
  const reply = await api.draftSet(draft);
  if (reply.ok || Date.now() - began < NEVER_LEFT_MS) return reply;
  if (reply.why !== "offline" && reply.why !== "busy") return reply;
  const found = await lookFor(api, draft.id, began + GIVEN_UP_MS);
  if (found.ok) return found;
  // An older function puts it away when it fails, so there is none.
  if (found.why === "not_found") return { ok: false, why: "no_draft" };
  // Still at it, long after it must have given up.
  return found.why === "busy"
    ? { ok: false, why: "no_draft", reason: "late" }
    : found;
}

/** The second look, waited for when another phone has asked for it already. */
async function lookOver(
  api: ParentApi,
  id: string
): Promise<ParentReply<{ set: ParentSet }>> {
  const until = Date.now() + SET_PATIENCE_MS;
  for (;;) {
    const reply = await api.checkSet(id);
    if (reply.ok || reply.why !== "busy" || Date.now() > until) return reply;
    await pause(LOOK_EVERY_MS);
  }
}

export interface SetWork {
  making: Making | null;
  /** Has Claude write one. `onMade` hears of it when it is there. */
  make: (wish: Making["wish"], onMade: (id: string) => void) => void;
  /** Away with what was said about the last one. */
  settle: () => void;
  edits: Readonly<Record<string, SetEdit>>;
  change: (id: string, next: (edit: SetEdit) => SetEdit) => void;
  /** Begins with a set as the function has it, unless it is begun already. */
  begin: (set: ParentSet) => void;
  drop: (id: string) => void;
  /** Drafts being looked over, and those that couldn't be, with why. */
  checks: Readonly<Record<string, "on" | { failed: string } | undefined>>;
  check: (id: string) => void;
  hasUnsaved: boolean;
}

/**
 * Everything about sets that is under way: it goes on, and is kept, while the
 * grown-up looks at something else. Only in this page's memory.
 */
export function useSetWork(api: ParentApi): SetWork {
  const [making, setMaking] = useState<Making | null>(null);
  const [edits, setEdits] = useState<SetWork["edits"]>({});
  const [checks, setChecks] = useState<SetWork["checks"]>({});
  const isChecking = useRef(new Set<string>());
  const isMaking = useRef(false);

  const begin = useCallback((set: ParentSet) => {
    setEdits((all) => (all[set.id] ? all : { ...all, [set.id]: editOf(set) }));
  }, []);

  const change = useCallback<SetWork["change"]>((id, next) => {
    setEdits((all) => (all[id] ? { ...all, [id]: next(all[id]) } : all));
  }, []);

  const drop = useCallback((id: string) => {
    setEdits((all) =>
      Object.fromEntries(Object.entries(all).filter(([key]) => key !== id))
    );
  }, []);

  const check = useCallback(
    async (id: string) => {
      if (isChecking.current.has(id)) return;
      isChecking.current.add(id);
      setChecks((all) => ({ ...all, [id]: "on" }));
      const reply = await lookOver(api, id);
      isChecking.current.delete(id);
      if (reply.ok) change(id, (edit) => withDoubts(edit, reply.value.set));
      const how = reply.ok ? undefined : { failed: checkFailedWords(reply) };
      setChecks((all) => ({ ...all, [id]: how }));
    },
    [api, change]
  );

  const make = useCallback<SetWork["make"]>(
    async (wish, onMade) => {
      if (isMaking.current) return;
      isMaking.current = true;
      setMaking({ wish, said: null });
      const reply = await draftIt(api, { ...wish, id: newClientId() });
      isMaking.current = false;
      if (reply.ok && "set" in reply.value) {
        const { set } = reply.value;
        setMaking(null);
        begin(set);
        void check(set.id);
        onMade(set.id);
        return;
      }
      setMaking({
        wish,
        said:
          reply.ok && "declined" in reply.value
            ? { is: "declined", words: reply.value.declined }
            : { is: "failed", words: reply.ok ? "" : failureWords(reply) },
      });
    },
    [api, begin, check]
  );

  return {
    making,
    make: (wish, onMade) => void make(wish, onMade),
    settle: useCallback(() => setMaking(null), []),
    edits,
    change,
    begin,
    drop,
    checks,
    check: useCallback((id) => void check(id), [check]),
    hasUnsaved: Object.values(edits).some(
      (edit) =>
        isChanged(edit) && (edit.base.version > 0 || edit.cards.length > 0)
    ),
  };
}
