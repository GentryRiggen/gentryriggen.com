"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { MAX_TYPED } from "@/lib/quiz/api";
import { GoIcon } from "./icons";
import Drawn from "./ink/Drawn";
import type { Tail } from "./ink/inkPath";
import { READING, SLAB } from "./look";

interface TypeBoxProps {
  /** They asked for it just now: straight to the keyboard. */
  isFocused?: boolean;
  /** One line high, with something else under it. */
  isLow?: boolean;
  onStart: () => void;
  onSend: (words: string) => void;
}

const TAIL: Tail = {
  side: "bottom",
  at: 0.78,
  width: 46,
  reach: 26,
  lean: 26,
  bend: -1,
};

/**
 * For anybody who would sooner type, or can't be heard. It is their words, so it
 * is the same pink bubble as their voice.
 */
export default function TypeBox({
  isFocused,
  isLow,
  onStart,
  onSend,
}: TypeBoxProps) {
  const box = useRef<HTMLInputElement>(null);
  // In the same breath as the tap, or iOS opens no keyboard.
  useLayoutEffect(() => {
    if (isFocused) box.current?.focus();
  }, [isFocused]);
  const [words, setWords] = useState("");
  const isEmpty = words.trim() === "";
  return (
    <form
      className={`relative isolate flex size-full items-center gap-3 px-5 sm:gap-4 ${
        isLow
          ? ""
          : "sm:px-8 dunno-wide:mt-auto dunno-wide:max-h-[25rem] dunno-wide:flex-col dunno-wide:items-stretch dunno-wide:justify-center dunno-wide:gap-5"
      }`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isEmpty) onSend(words);
      }}
    >
      <Drawn fill="fill-dunno-ear" pen={5} corner={34} tail={TAIL} />
      <span
        className={`relative isolate min-w-0 flex-1 ${isLow ? "" : "dunno-wide:flex-none"}`}
      >
        <Drawn fill="fill-dunno-page" corner={16} wobble={1.5} />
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
          className={`${READING} min-h-16 w-full rounded-2xl bg-transparent px-5 text-2xl text-dunno-ink select-text placeholder:text-dunno-soft focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-dunno-ink`}
        />
      </span>
      <button
        type="submit"
        disabled={isEmpty}
        className={`${SLAB} relative isolate flex min-h-16 shrink-0 items-center justify-center gap-3 px-6 text-2xl font-extrabold ${
          isEmpty ? "text-dunno-ink" : "text-dunno-on"
        }`}
      >
        <Drawn
          fill={isEmpty ? "fill-dunno-ear" : "fill-dunno-body"}
          line={isEmpty ? "dotted" : "whole"}
          corner={22}
        />
        Send
        {!isLow && <GoIcon className="hidden size-8 sm:block" />}
      </button>
    </form>
  );
}
