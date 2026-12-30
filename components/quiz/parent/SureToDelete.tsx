"use client";

import { useCallback, useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import type { ParentSet } from "@/lib/quiz/sets";
import { DANGER_BUTTON, FIELD, LINE, NAME, SIDE_BUTTON } from "./look";
import { ErrorLine } from "./ui";
import { useLoad } from "./useLoad";

const isOnlyFor = ({ kidIds }: ParentSet, kid: ParentKid) =>
  kidIds.length === 1 && kidIds[0] === kid.id;

/** The sets that go with them, by name. */
function SetsToo({ kid, sets }: { kid: ParentKid; sets: ParentSet[] | null }) {
  // Not there to be asked, or not yet: then only what is always so.
  if (!sets) return <li>every set that only they have</li>;
  const going = sets.filter((set) => isOnlyFor(set, kid));
  if (going.length === 0) return null;
  const titles = going.map(({ title }) => `“${title}”`).join(", ");
  return (
    <li>
      {going.length === 1
        ? "the set only they have"
        : "the sets only they have"}
      : {titles}
    </li>
  );
}

/** Deleting a child: what goes, and their name typed to be sure. */
export default function SureToDelete({
  api,
  kid,
  isBusy,
  trouble,
  onDelete,
  onKeep,
}: {
  api: ParentApi;
  kid: ParentKid;
  isBusy: boolean;
  trouble: string | null;
  onDelete: () => void;
  onKeep: () => void;
}) {
  const [typed, setTyped] = useState("");
  const { value } = useLoad(useCallback(() => api.sets(), [api]));
  const same = (text: string) => text.trim().toLowerCase();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (same(typed) === same(kid.name)) onDelete();
      }}
      className={`${NAME} mt-4 space-y-3 border-t pt-4 ${LINE}`}
    >
      <p className="font-semibold">Delete {kid.name} for good?</p>
      <p>This all goes, and can&rsquo;t be brought back:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>every round, finished or not</li>
        <li>every word they said or typed, and every recording</li>
        <li>what they know, and what was going to come back</li>
        <SetsToo kid={kid} sets={value?.sets ?? null} />
      </ul>
      {value?.sets.some((set) => !isOnlyFor(set, kid)) && (
        <p>
          Your other sets stay. {kid.name}&rsquo;s name comes out of them, and a
          question that had it waits for you to look at under Sets.
        </p>
      )}
      <label className="block space-y-1">
        <span>
          To be sure, type <span className="font-bold">{kid.name}</span>
        </span>
        <input
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="off"
          autoCapitalize="words"
          className={FIELD}
        />
      </label>
      {trouble && <ErrorLine>{trouble}</ErrorLine>}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={isBusy}
          onClick={onKeep}
          className={SIDE_BUTTON}
        >
          Keep {kid.name}
        </button>
        <button
          type="submit"
          disabled={isBusy || same(typed) !== same(kid.name)}
          className={DANGER_BUTTON}
        >
          {isBusy ? "Deleting…" : "Delete everything"}
        </button>
      </div>
    </form>
  );
}
