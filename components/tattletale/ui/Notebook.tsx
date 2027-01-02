"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { useFocusTrap } from "@/components/game-kit/useFocusTrap";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { KindId } from "@/lib/tattletale/types";
import Flames from "./Flames";
import { MARKS } from "./Glyphs";
import type { Note } from "./notes";
import { DISPLAY, FOCUS, TEXT } from "./style";

interface NotebookProps {
  notes: readonly Note[];
  picture: (kind: KindId) => string | null;
  onClose: () => void;
}

/** Gran's own notebook, left open: what she knows about you by now. */
export default function Notebook({ notes, picture, onClose }: NotebookProps) {
  const page = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const [opener] = useState(() =>
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
  );
  useFocusTrap(page, () => (opener?.isConnected ? opener : null));
  useEffect(() => {
    close.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className={`tattle-in absolute inset-0 z-20 grid place-items-center bg-[#080b18]/60 ${SAFE_INSETS}`}
      onClick={onClose}
    >
      <div
        ref={page}
        role="dialog"
        aria-modal="true"
        aria-label="Gran's notebook"
        data-testid="notebook"
        onClick={(e) => e.stopPropagation()}
        className="tattle-page relative m-4 flex max-h-[88%] w-[min(92%,34rem)] flex-col overflow-y-auto bg-[#f7ecd2] px-8 pt-7 pb-9 text-[#33221c] shadow-[0_30px_80px_rgba(4,6,14,.6)] before:absolute before:inset-y-0 before:left-5 before:w-px before:bg-[#c4473a]/45 sm:px-12 sm:before:left-8"
      >
        <h2
          className={`border-b border-[#465a96]/25 pb-4 text-4xl leading-none short:text-3xl ${DISPLAY}`}
        >
          What I know
        </h2>
        {notes.length === 0 ? (
          <p className={`pt-5 text-xl ${TEXT}`}>Nothing yet. But I will.</p>
        ) : (
          <ul className="flex flex-col">
            {notes.map((n) => {
              const url = n.kind ? picture(n.kind) : null;
              return (
                <li
                  key={n.id}
                  className={`flex min-h-20 items-center gap-4 border-b border-[#465a96]/25 py-2 text-xl leading-snug ${TEXT}`}
                >
                  <span className="grid size-16 shrink-0 place-items-center">
                    {url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt=""
                        draggable={false}
                        className="size-full object-contain"
                      />
                    ) : (
                      <svg
                        viewBox="0 0 32 32"
                        aria-hidden="true"
                        className="size-9 fill-none stroke-[#c4473a] stroke-3 [stroke-linecap:round]"
                      >
                        <path d="M6 17l7 8L27 7" />
                      </svg>
                    )}
                  </span>
                  <span>
                    {n.words}
                    <span
                      aria-hidden="true"
                      className="mt-0.5 block space-y-0.5"
                    >
                      {Array.from({ length: n.times }, (_, i) => (
                        <span
                          key={i}
                          className={`block h-0.5 rounded-full bg-[#c4473a]/70 ${["w-24", "w-20", "w-14"][i]}`}
                        />
                      ))}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
        <ul
          aria-label="A flame for each"
          className="mt-6 flex justify-between gap-3 border-t border-[#465a96]/25 pt-4"
        >
          {MARKS.map(({ id, name, Glyph }) => (
            <li
              key={id}
              className={`flex flex-1 flex-col items-center gap-1 text-center text-base leading-tight ${TEXT}`}
            >
              <span className="flex items-center gap-1.5">
                <Glyph className="size-9" />
                <Flames lit={1} of={1} label="A flame" className="h-7" />
              </span>
              {name}
            </li>
          ))}
        </ul>
        <button
          ref={close}
          type="button"
          aria-label="Close the notebook"
          onClick={onClose}
          className={`absolute top-3 right-3 grid size-12 cursor-pointer touch-manipulation place-items-center ${FOCUS}`}
        >
          <X aria-hidden="true" className="size-7" />
        </button>
      </div>
    </div>
  );
}
