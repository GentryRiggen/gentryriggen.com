"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { DiveFind } from "@/lib/shipwreck/dive/types";
import Icon from "./Icon";

export type ShelfFind = Pick<DiveFind, "id" | "name" | "fact">;

interface FindShelfProps {
  title: string;
  /** "3 of 12 treasures found" */
  countLine: string;
  closeLabel: string;
  /** What is on it, in order. */
  mine: readonly ShelfFind[];
  /** Empty places waiting. */
  missing: number;
  /** Stands out from the rest, if it is there. */
  rareId?: string;
  testId: string;
  pictureRef: RefObject<((id: string) => string | null) | null>;
  onClose: () => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500";

/**
 * Everything found so far, ever: a shelf of the things (their pictures taken
 * from the scene's own models) and, for the one tapped, what is true about
 * it. The beach's bucket and the dig's museum.
 */
export default function FindShelf({
  title,
  countLine,
  closeLabel,
  mine,
  missing,
  rareId,
  testId,
  pictureRef,
  onClose,
}: FindShelfProps) {
  const [shown, setShown] = useState<ShelfFind | null>(null);
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const closeRef = useRef<HTMLButtonElement>(null);
  const ids = mine.map((f) => f.id).join(" ");

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);
  // One a frame: a dozen little renders at once would be a hitch.
  useEffect(() => {
    const left = ids.split(" ").filter(Boolean);
    let frame = 0;
    const next = () => {
      const id = left.shift();
      if (!id) return;
      const url = pictureRef.current?.(id);
      if (url) setPictures((was) => ({ ...was, [id]: url }));
      frame = requestAnimationFrame(next);
    };
    frame = requestAnimationFrame(next);
    return () => cancelAnimationFrame(frame);
  }, [ids, pictureRef]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
      }}
      className={`absolute inset-0 z-10 overflow-y-auto overscroll-contain bg-amber-50 text-slate-900 dark:bg-slate-900 dark:text-slate-50 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-4">
        <div className="sticky top-0 z-10 flex items-center gap-4 bg-amber-50 py-2 dark:bg-slate-900">
          <button
            ref={closeRef}
            type="button"
            aria-label={closeLabel}
            data-testid={`${testId}-close`}
            onClick={onClose}
            className={`grid size-14 shrink-0 touch-manipulation place-items-center rounded-full bg-white text-slate-900 shadow-md active:scale-95 dark:bg-slate-700 dark:text-slate-50 ${FOCUS}`}
          >
            <Icon name="back" className="size-7" />
          </button>
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">{title}</h2>
            <p className="text-base font-semibold sm:text-lg">{countLine}</p>
          </div>
        </div>
        {shown && (
          <div
            aria-live="polite"
            data-testid={`${testId}-words`}
            className="rounded-3xl bg-white p-4 text-center shadow-md dark:bg-slate-800"
          >
            <h3 className="text-xl font-extrabold sm:text-2xl">{shown.name}</h3>
            <p className="text-lg leading-snug">{shown.fact}</p>
          </div>
        )}
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {mine.map((f) => (
            <li key={f.id}>
              <button
                type="button"
                aria-pressed={shown?.id === f.id}
                data-testid={`${testId}-${f.id}`}
                onClick={() => setShown(f)}
                className={`flex h-full w-full touch-manipulation flex-col items-center gap-1 rounded-3xl p-3 shadow-md active:scale-95 ${
                  shown?.id === f.id
                    ? "bg-sky-200 dark:bg-sky-800"
                    : f.id === rareId
                      ? "bg-amber-200 dark:bg-amber-800"
                      : "bg-white dark:bg-slate-800"
                } ${FOCUS}`}
              >
                {pictures[f.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a data URL drawn on the device
                  <img
                    src={pictures[f.id]}
                    alt=""
                    className="aspect-square w-full max-w-36 object-contain"
                  />
                ) : (
                  <span className="aspect-square w-full max-w-36" />
                )}
                <span className="text-balance text-sm font-bold leading-tight sm:text-base">
                  {f.name}
                </span>
              </button>
            </li>
          ))}
          {Array.from({ length: missing }, (_, i) => (
            <li
              key={i}
              className="grid min-h-28 place-items-center rounded-3xl border-4 border-dashed border-amber-300 text-4xl font-black text-amber-400 dark:border-slate-600 dark:text-slate-500"
            >
              <span aria-label="Not found yet">?</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
