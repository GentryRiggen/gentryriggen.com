"use client";

import { useState } from "react";
import type { ParentKid } from "@/lib/quiz/api";
import { DANGER_BUTTON, FIELD, LINE, NAME, SIDE_BUTTON } from "./look";
import { ErrorLine } from "./ui";

/** Deleting a child: what goes, and their name typed to be sure. */
export default function SureToDelete({
  kid,
  isBusy,
  trouble,
  onDelete,
  onKeep,
}: {
  kid: ParentKid;
  isBusy: boolean;
  trouble: string | null;
  onDelete: () => void;
  onKeep: () => void;
}) {
  const [typed, setTyped] = useState("");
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
      </ul>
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
