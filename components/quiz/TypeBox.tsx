"use client";

import { useState } from "react";
import { MAX_TYPED } from "@/lib/quiz/api";
import { READING, SLAB } from "./look";

interface TypeBoxProps {
  onStart: () => void;
  onSend: (words: string) => void;
}

/** For when talking isn't working. */
export default function TypeBox({ onStart, onSend }: TypeBoxProps) {
  const [words, setWords] = useState("");
  const isEmpty = words.trim() === "";
  return (
    <form
      className="flex gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onSend(words);
      }}
    >
      <input
        type="text"
        value={words}
        maxLength={MAX_TYPED}
        autoComplete="off"
        autoCapitalize="none"
        aria-label="Type your answer"
        placeholder="Or type it here"
        onChange={(event) => {
          if (words === "") onStart();
          setWords(event.target.value);
        }}
        className={`${READING} min-h-16 min-w-0 flex-1 rounded-2xl border-[3px] border-dunno-ink bg-dunno-page px-5 text-2xl text-dunno-ink select-text placeholder:text-dunno-soft`}
      />
      <button
        type="submit"
        disabled={isEmpty}
        className={`${SLAB} min-h-16 rounded-2xl bg-dunno-ink px-7 text-2xl font-bold text-white disabled:bg-dunno-shade disabled:text-dunno-soft`}
      >
        Send
      </button>
    </form>
  );
}
