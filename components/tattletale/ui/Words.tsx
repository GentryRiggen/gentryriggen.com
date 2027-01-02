"use client";

import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import { DISPLAY, SHADE, TEXT } from "./style";

/** One thing that is said: what it is called, if anything, and the rest. */
export interface Said {
  id: string;
  name?: string;
  line?: string;
  /** What to do, rather than what something is. */
  isHint?: boolean;
}

interface WordsProps {
  said: Said | null;
  /** What is being spoken, for whoever wants it written down. */
  caption: string | null;
}

/**
 * The one place for words: over the row of things at the bottom; at the top on
 * a phone on its side, which has no room down there. Never over the house's
 * middle or its floors (eye.ts leaves them room), and always one size.
 */
export default function Words({ said, caption }: WordsProps) {
  const isTwice = caption !== null && caption === said?.line;
  return (
    <div
      className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center px-4 text-center short:top-0 short:bottom-auto ${SAFE_INSETS}`}
    >
      <div className="mb-19 flex max-w-[min(44rem,92vw)] flex-col items-center gap-1 max-sm:mb-49 short:mt-9 short:mb-0 short:max-w-[min(30rem,56vw)]">
        {said && (
          <p
            key={said.id}
            data-testid={said.isHint ? "hint" : undefined}
            className={`tattle-say text-balance ${SHADE}`}
          >
            {said.name && (
              <span
                className={`mr-2.5 text-[1.75rem] leading-none text-[#ffdc98] max-sm:mr-0 max-sm:block max-sm:pb-1 max-sm:text-2xl max-sm:leading-none short:text-xl ${DISPLAY}`}
              >
                {said.name}
              </span>
            )}
            {said.line && (
              <span
                className={`text-xl leading-snug max-sm:text-[1.0625rem] max-sm:leading-tight short:text-base ${said.isHint ? "text-[#ffdc98]" : "text-[#fbf0d9]"} ${TEXT}`}
              >
                {said.line}
              </span>
            )}
          </p>
        )}
        <p
          data-testid="caption"
          aria-live="polite"
          className={`text-lg leading-snug text-balance text-[#fbf0d9]/85 italic empty:hidden max-sm:text-[0.9375rem] max-sm:leading-tight short:text-sm ${TEXT} ${SHADE}`}
        >
          {isTwice ? "" : caption}
        </p>
      </div>
    </div>
  );
}
