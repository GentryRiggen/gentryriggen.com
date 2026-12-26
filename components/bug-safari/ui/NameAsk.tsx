"use client";

import { useState } from "react";
import { cleanName, MAX_NAME } from "@/lib/bug-safari/save";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { PAPER, Push } from "./kit";

interface NameAskProps {
  initial: string;
  onDone: (name: string) => void;
}

/** Whose book is it? Kept on this device only. */
export default function NameAsk({ initial, onDone }: NameAskProps) {
  const [name, setName] = useState(initial);
  const clean = cleanName(name);
  return (
    <div className={`absolute inset-0 overflow-y-auto ${SAFE_INSETS}`}>
      <form
        className={`bs-pop mx-auto mt-[8vh] flex w-[min(92%,34rem)] flex-col items-center gap-6 rounded-[16px_28px_14px_30px] border-[3px] border-[#26331f] p-8 short:mt-0 short:gap-3 short:p-5 text-center shadow-2xl ${PAPER}`}
        onSubmit={(e) => {
          e.preventDefault();
          onDone(clean);
        }}
      >
        <label
          htmlFor="explorer-name"
          className="text-3xl leading-tight  sm:text-4xl short:text-3xl"
        >
          What&apos;s your name, explorer?
        </label>
        <input
          id="explorer-name"
          value={name}
          maxLength={MAX_NAME}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setName(e.target.value)}
          className="h-20 w-full short:h-16 rounded-xl border-4 border-[#d8cba2] bg-white text-center text-4xl  text-[#26331f] select-text focus:border-[#5fae3a] focus:outline-none dark:bg-white dark:text-[#26331f]"
        />
        <p className="text-lg text-[#6b6a4c]">
          It goes on the front of your Bug Book. It stays on this device.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <Push label="Skip" tone="sand" onClick={() => onDone(initial)} />
          <Push
            label={clean ? "That's me!" : "Go"}
            tone="sun"
            icon="play"
            onClick={() => onDone(clean)}
            testId="name-done"
          />
        </div>
      </form>
    </div>
  );
}
