"use client";

import { useCallback, useRef, useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import { failureWords } from "@/lib/quiz/client/parentWords";
import type { SkillId } from "@/lib/quiz/types";

/**
 * What a child is working on. It changes under the finger and is saved behind
 * it, so two taps in a row both count: the newest is sent when the one before
 * has got there.
 */
export function useFocus(
  api: ParentApi,
  kid: ParentKid,
  onChanged: () => Promise<void>
) {
  // null: what is saved. A list loaded later may still be the old one.
  const [wanted, setWanted] = useState<SkillId[] | null>(null);
  const [trouble, setTrouble] = useState<string | null>(null);
  const newest = useRef<SkillId[] | null>(null);
  const saved = useRef<SkillId[] | null>(null);
  const isSending = useRef(false);
  const { id } = kid;

  const save = useCallback(
    async (next: SkillId[]) => {
      newest.current = next;
      setWanted(next);
      setTrouble(null);
      if (isSending.current) return;
      isSending.current = true;
      while (newest.current !== saved.current) {
        const sent = newest.current;
        const reply = await api.changeKid(id, { focus: sent ?? [] });
        if (!reply.ok) {
          newest.current = saved.current;
          setWanted(saved.current);
          setTrouble(failureWords(reply));
          break;
        }
        saved.current = sent;
      }
      isSending.current = false;
      await onChanged();
    },
    [api, id, onChanged]
  );
  return { focus: wanted ?? kid.focus ?? [], trouble, save };
}
