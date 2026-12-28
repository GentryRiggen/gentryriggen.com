"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import {
  beachFinds,
  bucketOf,
  RARE,
  type BeachFind,
} from "@/lib/shipwreck/toys/beach";
import Icon from "../ui/Icon";
import type { ToyPicture } from "./BeachScene";

interface BucketProps {
  found: readonly string[];
  pictureRef: RefObject<ToyPicture | null>;
  onClose: () => void;
}

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-500";

/**
 * Everything found so far, ever: a shelf of the toys (their pictures taken
 * from the beach's own models) and, for the one tapped, what is true about
 * it. The rare one has no empty place waiting for it.
 */
export default function Bucket({ found, pictureRef, onClose }: BucketProps) {
  const mine = bucketOf(found);
  const [shown, setShown] = useState<BeachFind | null>(null);
  const [pictures, setPictures] = useState<Record<string, string>>({});
  const closeRef = useRef<HTMLButtonElement>(null);
  const total = beachFinds().length;
  const common = mine.filter((f) => f.id !== RARE.id).length;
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
      aria-label="My bucket"
      data-testid="shipwreck-beach-shelf"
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
            aria-label="Back to the beach"
            data-testid="shipwreck-beach-shelf-close"
            onClick={onClose}
            className={`grid size-14 shrink-0 touch-manipulation place-items-center rounded-full bg-white text-slate-900 shadow-md active:scale-95 dark:bg-slate-700 dark:text-slate-50 ${FOCUS}`}
          >
            <Icon name="back" className="size-7" />
          </button>
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">My bucket</h2>
            <p className="text-base font-semibold sm:text-lg">
              {common} of {total} toys found
              {mine.length > common ? ", and the rare one!" : ""}
            </p>
          </div>
        </div>
        {shown && (
          <div
            aria-live="polite"
            data-testid="shipwreck-beach-shelf-words"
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
                data-testid={`shipwreck-beach-shelf-${f.id}`}
                onClick={() => setShown(f)}
                className={`flex h-full w-full touch-manipulation flex-col items-center gap-1 rounded-3xl p-3 shadow-md active:scale-95 ${
                  shown?.id === f.id
                    ? "bg-sky-200 dark:bg-sky-800"
                    : f.id === RARE.id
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
          {Array.from({ length: total - common }, (_, i) => (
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
