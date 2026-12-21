"use client";

/* eslint-disable @next/next/no-img-element -- pictures are data URLs made on the device */
import { useEffect, useRef } from "react";
import { SAFE_INSETS } from "@/lib/game-kit/safeArea";
import type { PartId } from "@/lib/wingworks/parts/types";
import { useSounds } from "../audio/SoundProvider";
import Icon from "../look/icons";
import { PART_LABEL } from "../look/labels";
import { GLASS } from "../look/palette";
import { partThumb, requestPartThumbs } from "../look/partThumbs";
import useThumbs from "../look/useThumbs";

interface UnlockCardProps {
  /** The parts that just opened. */
  parts: readonly PartId[];
  /** The check: the card was seen. */
  onDone: () => void;
}

/**
 * New parts: a frosted card with each one's rendered picture popping in,
 * one chime, and a single check to carry on.
 */
export default function UnlockCard({ parts, onDone }: UnlockCardProps) {
  useThumbs();
  const sounds = useSounds();
  const key = parts.join(",");
  useEffect(() => {
    requestPartThumbs(key.split(",") as PartId[]);
  }, [key]);
  useEffect(() => {
    sounds.chime();
  }, [sounds]);
  // Focus moves to the check while the card is up, and goes back after.
  const check = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const was =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    check.current?.focus({ preventScroll: true });
    return () => was?.focus({ preventScroll: true });
  }, []);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="New parts"
      data-testid="unlock-card"
      // Focusable itself, so a tap on the dim keeps the keys here: Tab stays
      // on the check, Escape is the check, nothing reaches the hangar.
      tabIndex={-1}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape") {
          e.preventDefault();
          onDone();
        } else if (e.key === "Tab") {
          e.preventDefault();
          check.current?.focus({ preventScroll: true });
        }
      }}
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#1b2a3a]/25 backdrop-blur-[3px] outline-none ${SAFE_INSETS}`}
    >
      <div
        className={`${GLASS} ww-card-in m-3 flex max-h-[90%] w-full max-w-md flex-col items-center gap-4 overflow-y-auto rounded-[28px] bg-[#f3f6f9]/90 p-5`}
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight text-slate-800">
          <Icon name="star" className="size-5 text-amber-400" />
          New parts
        </h2>
        <ul className="grid w-full grid-cols-3 gap-2.5">
          {parts.map((p, i) => {
            const src = partThumb(p);
            return (
              <li
                key={p}
                data-testid={`unlocked-${p}`}
                style={{ animationDelay: `${120 + i * 140}ms` }}
                className="ww-pop flex flex-col items-center gap-0.5 rounded-2xl bg-gradient-to-b from-white/90 to-[#eef1f5]/80 px-1 pt-2 pb-1.5 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.9),0_2px_8px_rgba(20,40,70,0.08)]"
              >
                <span className="grid size-[72px] place-items-center">
                  {src ? (
                    <img
                      src={src}
                      alt=""
                      draggable={false}
                      className="size-full object-contain drop-shadow-[0_3px_4px_rgba(20,30,50,0.18)]"
                    />
                  ) : (
                    <span className="size-10 animate-pulse rounded-full bg-slate-200" />
                  )}
                </span>
                <span className="text-[11px] leading-tight font-medium text-slate-600">
                  {PART_LABEL[p]}
                </span>
              </li>
            );
          })}
        </ul>
        <button
          ref={check}
          type="button"
          aria-label="Got it"
          onClick={onDone}
          className="grid size-14 place-items-center rounded-full bg-[#2f7fd8] text-white shadow-[0_8px_22px_rgba(47,127,216,0.38)] transition active:scale-95 focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:outline-none"
        >
          <Icon name="check" className="size-7" weight={2.4} />
        </button>
      </div>
    </div>
  );
}
