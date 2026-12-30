"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MAX_TYPED } from "@/lib/quiz/api";
import { READING, SLAB } from "./look";

interface TypeBoxProps {
  /** They asked for it just now: straight to the keyboard. */
  isFocused?: boolean;
  onStart: () => void;
  onSend: (words: string) => void;
}

/** For anybody who would sooner type, or can't be heard. */
export default function TypeBox({ isFocused, onStart, onSend }: TypeBoxProps) {
  const box = useRef<HTMLInputElement>(null);
  // In the same breath as the tap, or iOS opens no keyboard.
  useLayoutEffect(() => {
    if (isFocused) box.current?.focus();
  }, [isFocused]);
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
        ref={box}
        type="text"
        value={words}
        maxLength={MAX_TYPED}
        autoComplete="off"
        autoCapitalize="none"
        aria-label="Type your answer"
        placeholder="Type it here"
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
